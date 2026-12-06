import { api } from './client';
import type { AuthResponse, LoginRequest, UserResponse } from './types';

/** POST /api/auth/login (public) */
export async function login(body: LoginRequest): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', body);
  return data;
}

/** GET /api/users/me (Bearer token) */
export async function getCurrentUser(): Promise<UserResponse> {
  const { data } = await api.get<UserResponse>('/users/me');
  return data;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

/** POST /api/auth/register (public) */
export async function register(body: RegisterRequest): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/register', body);
  return data;
}
