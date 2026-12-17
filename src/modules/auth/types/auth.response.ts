import type { AuthenticatedUser } from '../../../common/auth/authenticated-user.js';

/** What /auth/me returns, and the "user" part of the login response. */
export type AuthUserResponse = AuthenticatedUser;

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: AuthUserResponse;
}
