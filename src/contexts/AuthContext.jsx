import { createContext, useContext, useState, useEffect } from "react";
import supabase from "../../utils/supabase";
import { validateUserRole, sanitizeUserData } from "../utils/security";
import { toast } from "react-toastify";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Check for persisted authentication on component mount
  useEffect(() => {
    const checkAuth = () => {
      try {
        const savedUser = localStorage.getItem("tabulation_user");
        if (savedUser) {
          const userData = JSON.parse(savedUser);

          // Validate and sanitize saved user data
          const sanitizedUserData = sanitizeUserData(userData);
          if (!sanitizedUserData) {
            console.error("Invalid user data in localStorage");
            localStorage.removeItem("tabulation_user");
            return;
          }

          setUser(sanitizedUserData);
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.error("Error loading saved user:", error);
        localStorage.removeItem("tabulation_user");
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (firstName, middleInitial, lastName, password) => {
    setIsLoading(true);
    try {
      // Query Supabase to find user by name and password
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("first_name", firstName)
        .eq("middle_initial", middleInitial)
        .eq("last_name", lastName)
        .eq("password", password)
        .single();

      if (error || !data) {
        setIsLoading(false);
        return { success: false, error: "Invalid credentials" };
      }

      // Validate role from database
      if (!validateUserRole(data.role)) {
        setIsLoading(false);
        return { success: false, error: "Invalid user role" };
      }

      // Transform and sanitize data
      const userData = {
        id: data.id,
        firstName: data.first_name,
        middleInitial: data.middle_initial,
        lastName: data.last_name,
        role: data.role,
        createdAt: data.created_at,
      };

      const sanitizedUserData = sanitizeUserData(userData);
      if (!sanitizedUserData) {
        setIsLoading(false);
        return { success: false, error: "Invalid user data" };
      }

      // Save to localStorage for persistence
      localStorage.setItem(
        "tabulation_user",
        JSON.stringify(sanitizedUserData)
      );

      setUser(sanitizedUserData);
      setIsAuthenticated(true);
      setIsLoading(false);
      return { success: true, user: sanitizedUserData };
    } catch (error) {
      setIsLoading(false);
      return { success: false, error: "Login failed. Please try again." };
    }
  };

  const signup = async (firstName, middleInitial, lastName, role, password) => {
    setIsLoading(true);
    try {
      // Check if user already exists
      const { data: existingUser } = await supabase
        .from("users")
        .select("*")
        .eq("first_name", firstName)
        .eq("middle_initial", middleInitial)
        .eq("last_name", lastName)
        .eq("role", role)
        .single();

      if (existingUser) {
        setIsLoading(false);
        return { success: false, error: "User already exists" };
      }

      // Insert new user into Supabase
      const { data, error } = await supabase
        .from("users")
        .insert([
          {
            first_name: firstName,
            middle_initial: middleInitial,
            last_name: lastName,
            role: role,
            password: password,
          },
        ])
        .select()
        .single();

      if (error) {
        setIsLoading(false);
        return {
          success: false,
          error: "Failed to create account. Please try again.",
        };
      }

      // Transform data to match our user object structure
      const userData = {
        id: data.id,
        firstName: data.first_name,
        middleInitial: data.middle_initial,
        lastName: data.last_name,
        role: data.role,
        createdAt: data.created_at,
      };

      // Save to localStorage for persistence
      localStorage.setItem("tabulation_user", JSON.stringify(userData));

      setUser(userData);
      setIsAuthenticated(true);
      setIsLoading(false);
      return { success: true, user: userData };
    } catch (error) {
      setIsLoading(false);
      return { success: false, error: "Signup failed. Please try again." };
    }
  };

  const logout = () => {
    const userName = user
      ? `${user.firstName} ${user.middleInitial}. ${user.lastName}`
      : "User";

    // Remove all localStorage data related to the tabulation system
    localStorage.removeItem("tabulation_user");

    // Clean up Judge-related localStorage data
    localStorage.removeItem("judge_active_section");
    localStorage.removeItem("mr_castecrim_scores_" + user?.id);
    localStorage.removeItem("ms_castecrim_scores_" + user?.id);
    localStorage.removeItem("battle_talents_a_scores_" + user?.id);
    localStorage.removeItem("battle_talents_b_scores_" + user?.id);
    localStorage.removeItem("drag_scores_" + user?.id);

    // Clean up Tabulator-related localStorage data
    localStorage.removeItem("tabulator_active_section");
    localStorage.removeItem("mr_castecrim_preliminary_scores_" + user?.id);
    localStorage.removeItem("ms_castecrim_preliminary_scores_" + user?.id);

    setUser(null);
    setIsAuthenticated(false);

    // Show logout success message
    toast.success(
      `Goodbye, ${userName}! You have been logged out successfully.`
    );
  };

  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
