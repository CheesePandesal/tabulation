import { useAuth } from "../contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { validateUserRole, getRedirectPath } from "../utils/security";

// Higher-order component for role-based access control
const withRoleProtection = (WrappedComponent, allowedRoles) => {
  return function RoleProtectedComponent(props) {
    const { user } = useAuth();

    // If no user, redirect to login
    if (!user) {
      return <Navigate to="/" replace />;
    }

    // Validate user role
    if (!validateUserRole(user.role)) {
      console.error("Invalid user role detected:", user.role);
      return <Navigate to="/" replace />;
    }

    // If user's role is not in allowed roles, redirect to their appropriate page
    if (!allowedRoles.includes(user.role)) {
      const redirectPath = getRedirectPath(user.role);
      return <Navigate to={redirectPath} replace />;
    }

    // If user has proper role, render the component
    return <WrappedComponent {...props} />;
  };
};

export default withRoleProtection;
