export const API_RESPONSES = {
  // Authentication
  OTP_SENT: "OTP sent successfully",
  OTP_VERIFIED: "OTP verified successfully",
  REGISTRATION_COMPLETE: "Registration completed successfully",
  LOGIN_SUCCESS: "Login successful",
  PASSWORD_CHANGED: "Password changed successfully",

  // Users
  PROFILE_UPDATED: "Profile updated successfully",
  USER_STATUS_UPDATED: "User status updated successfully",

  // Orders
  ORDER_CREATED: "Order created successfully",
  ORDER_UPDATED: "Order updated successfully",

  // Delivery
  ORDER_ACCEPTED: "Order accepted successfully",
  DELIVERY_STATUS_UPDATED: "Delivery status updated successfully",

  // Vehicles
  VEHICLE_REGISTERED: "Vehicle registered successfully",
  VEHICLE_UPDATED: "Vehicle updated successfully",
  VEHICLE_APPROVED: "Vehicle approved successfully",
  VEHICLE_REJECTED: "Vehicle rejected successfully",

  // General
  SUCCESS: "Operation completed successfully",
  NOT_FOUND: "Resource not found",
  UNAUTHORIZED: "Unauthorized access",
  FORBIDDEN: "Access forbidden",
  VALIDATION_ERROR: "Validation error",
  INTERNAL_ERROR: "Internal server error",
} as const
