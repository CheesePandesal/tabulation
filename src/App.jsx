import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Login from "./components/Login";
import Signup from "./components/Signup";
import TabulatorPage from "./pages/Tabulator/TabulatorPage";
import JudgePage from "./pages/Judge/JudgePage";
import { BarChart3, Users, ClipboardList, LogOut } from "lucide-react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Dashboard component for authenticated users
const Dashboard = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-primary-50">
      {/* Navigation */}
      <nav className="bg-white shadow-lg border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-14 sm:h-16">
            <div className="flex items-center">
              <div className="shrink-0 flex items-center">
                <div className="h-6 w-6 sm:h-8 sm:w-8 bg-linear-to-r from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center mr-2 sm:mr-3">
                  <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                </div>
                <h1 className="text-lg sm:text-xl font-bold text-gray-900">
                  Tabulation System
                </h1>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-gray-900">
                    {user.firstName} {user.middleInitial}. {user.lastName}
                  </p>
                  <p className="text-xs text-gray-500">{user.role}</p>
                </div>
                <div className="sm:hidden">
                  <p className="text-xs font-medium text-gray-900">
                    {user.firstName} {user.middleInitial}.
                  </p>
                </div>
                <div
                  className={`inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs font-medium ${
                    user.role === "Tabulator"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-green-100 text-green-800"
                  }`}
                >
                  <span className="hidden sm:inline">
                    {user.role === "Tabulator" ? "📊" : "⚖️"}{" "}
                  </span>
                  {user.role}
                </div>
              </div>
              <button
                onClick={logout}
                className="bg-linear-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 transform hover:scale-105 flex items-center gap-1"
              >
                <LogOut className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Logout</span>
                <span className="sm:hidden">Exit</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-4 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-8">
        <div className="px-0 sm:px-4 py-4 sm:py-6">
          {/* Welcome Card */}
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 lg:p-8 mb-6 sm:mb-8">
            <div className="text-center">
              <div className="mx-auto h-16 w-16 sm:h-20 sm:w-20 bg-linear-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center mb-4 sm:mb-6">
                <BarChart3 className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">
                Welcome to the Tabulation System
              </h2>
              <p className="text-base sm:text-lg text-gray-600 mb-4 sm:mb-6">
                You are logged in as a{" "}
                <span className="font-semibold text-primary-600">
                  {user.role}
                </span>
              </p>
              <div className="bg-linear-to-r from-primary-50 to-secondary-50 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-primary-100">
                <p className="text-sm sm:text-base text-gray-700">
                  This is where your tabulation features will be implemented.
                  The system is ready for you to start managing competitions and
                  scoring.
                </p>
              </div>
            </div>
          </div>

          {/* Feature Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <div className="bg-white rounded-lg sm:rounded-xl shadow-lg border border-gray-100 p-4 sm:p-6 hover:shadow-xl transition-shadow duration-200">
              <div className="flex items-center mb-3 sm:mb-4">
                <div className="h-8 w-8 sm:h-10 sm:w-10 bg-blue-100 rounded-lg flex items-center justify-center mr-2 sm:mr-3">
                  <Users className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                  Competitions
                </h3>
              </div>
              <p className="text-gray-600 text-xs sm:text-sm">
                Manage and organize competitions with ease.
              </p>
            </div>

            <div className="bg-white rounded-lg sm:rounded-xl shadow-lg border border-gray-100 p-4 sm:p-6 hover:shadow-xl transition-shadow duration-200">
              <div className="flex items-center mb-3 sm:mb-4">
                <div className="h-8 w-8 sm:h-10 sm:w-10 bg-green-100 rounded-lg flex items-center justify-center mr-2 sm:mr-3">
                  <ClipboardList className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                  Scoring
                </h3>
              </div>
              <p className="text-gray-600 text-xs sm:text-sm">
                Record and calculate scores efficiently.
              </p>
            </div>

            <div className="bg-white rounded-lg sm:rounded-xl shadow-lg border border-gray-100 p-4 sm:p-6 hover:shadow-xl transition-shadow duration-200 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center mb-3 sm:mb-4">
                <div className="h-8 w-8 sm:h-10 sm:w-10 bg-purple-100 rounded-lg flex items-center justify-center mr-2 sm:mr-3">
                  <BarChart3 className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                  Reports
                </h3>
              </div>
              <p className="text-gray-600 text-xs sm:text-sm">
                Generate detailed reports and analytics.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

// Main App component with routing
function App() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  // Show loading spinner while checking authentication
  // if (isLoading) {
  //   return (
  //     <div className="min-h-screen bg-linear-to-br from-gray-50 to-blue-50 flex items-center justify-center">
  //       <div className="text-center">
  //         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
  //         <p className="text-gray-600">Loading...</p>
  //       </div>
  //     </div>
  //   );
  // }

  const PrivateRoute = ({ element, allowedRoles }) => {
    if (!user) {
      return <Navigate to="/" state={{ from: location }} replace />;
    }

    // Check if user's role is allowed to access this route
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      // Redirect to appropriate page based on user's role
      if (user.role === "Tabulator") {
        return <Navigate to="/tabulator" replace />;
      } else if (user.role === "Judge") {
        return <Navigate to="/judge" replace />;
      }
    }

    return element;
  };

  const PublicRoute = ({ element }) => {
    return !user ? element : <Navigate to="/dashboard" replace />;
  };

  const RoleBasedRoute = ({ element }) => {
    if (!user) return <Navigate to="/" replace />;

    // Auto-redirect based on role
    if (user.role === "Tabulator") {
      return <Navigate to="/tabulator" replace />;
    } else if (user.role === "Judge") {
      return <Navigate to="/judge" replace />;
    }

    return element;
  };

  return (
    <div className="flex w-full h-full bg-white">
      <div className="flex-1 flex flex-col h-full w-full overflow-auto">
        <main className="flex-1 h-full w-full">
          <Routes>
            {/* Public Routes - only accessible when not logged in */}
            <Route path="/" element={<PublicRoute element={<Login />} />} />
            <Route
              path="/signup"
              element={<PublicRoute element={<Signup />} />}
            />

            {/* Private Routes - only accessible when logged in */}
            <Route
              path="/dashboard"
              element={<RoleBasedRoute element={<Dashboard />} />}
            />
            <Route
              path="/tabulator"
              element={
                <PrivateRoute
                  element={<TabulatorPage />}
                  allowedRoles={["Tabulator"]}
                />
              }
            />
            <Route
              path="/judge"
              element={
                <PrivateRoute
                  element={<JudgePage />}
                  allowedRoles={["Judge"]}
                />
              }
            />

            {/* Catch-all (404) */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
        />
      </div>
    </div>
  );
}

// App wrapper with providers
function AppWrapper() {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}

export default AppWrapper;
