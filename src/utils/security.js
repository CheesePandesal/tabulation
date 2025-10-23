// Security utilities for role-based access control

export const VALID_ROLES = ["Tabulator", "Judge"];

export const validateUserRole = (role) => {
  return VALID_ROLES.includes(role);
};

export const checkRoleAccess = (userRole, allowedRoles) => {
  if (!userRole || !allowedRoles) return false;
  return allowedRoles.includes(userRole);
};

export const sanitizeUserData = (userData) => {
  if (!userData) return null;
  
  // Only allow specific fields
  const sanitized = {
    id: userData.id,
    firstName: userData.firstName,
    middleInitial: userData.middleInitial,
    lastName: userData.lastName,
    role: userData.role,
    createdAt: userData.createdAt,
  };
  
  // Validate role
  if (!validateUserRole(sanitized.role)) {
    return null;
  }
  
  return sanitized;
};

export const getRedirectPath = (userRole) => {
  switch (userRole) {
    case "Tabulator":
      return "/tabulator";
    case "Judge":
      return "/judge";
    default:
      return "/";
  }
};
