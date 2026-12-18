// Status codes used by the APIs.
export const STATUS_CODE = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  SERVER_ERROR: 500,
  BAD_GATEWAY: 502, // another service we call (like the Lead Parser) failed
};

// Messages used in more than one place.
export const MESSAGES = {
  SERVER_ERROR: "Something went wrong. Please try again.",
  LOGIN_REQUIRED: "Please sign in to continue",
  SESSION_EXPIRED: "Your session has expired. Please sign in again.",
  ACCOUNT_INACTIVE: "Your account is no longer active. Please sign in again.",
  ACCOUNT_PENDING: "Your account is waiting for approval",
  NO_PERMISSION: "You do not have permission to do this",
};

// The roles in the database (app_role).
export type Role =
  "admin" | "senior_consultant" | "hr_consultant" | "member" | "super_admin";

// Highest role first. super_admin is left out on purpose: the old app treats it as member.
export const ROLE_PRIORITY: Role[] = [
  "admin",
  "senior_consultant",
  "hr_consultant",
  "member",
];

// Profile status that may use the app.
export const APPROVED_STATUS = "approved";

// Password hashing strength (same as the old app).
export const BCRYPT_COST = 10;
