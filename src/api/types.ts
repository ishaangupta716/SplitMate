/**
 * Request and response shapes of the Spring Boot backend.
 * Source: Phase 1 analysis of the backend code. Add a type here only when a
 * feature uses the endpoint.
 */

export type Role = 'USER' | 'ADMIN';

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  role: Role;
  /** ISO-8601 instant */
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  tokenType: string;
  accessToken: string;
  /** Token lifetime in seconds (backend default: 86400). */
  expiresIn: number;
  user: UserResponse;
}

/**
 * Standard error body (ApiError). The 401 body produced by the security entry
 * point is shorter: it has status, error and message only.
 */
export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}
