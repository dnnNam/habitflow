import { API_ENDPOINTS, apiGet, apiPatch, apiPost, createBearerAuthHeader } from './api';
import type { User } from '../types/user';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  fullName: string;
}

export interface AuthResponseData {
  user: User;
  accessToken: string;
  tokenType: string;
}

export interface AuthResponse {
  success: boolean;
  data: AuthResponseData;
  timestamp: string;
}

export interface ProfileResponse {
  success: boolean;
  data: User;
  timestamp: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  timezone?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  data: {
    message?: string;
  } | boolean | null;
  timestamp: string;
}

export function loginUser(payload: LoginPayload) {
  return apiPost<AuthResponse, LoginPayload>(API_ENDPOINTS.auth.login, payload);
}

export function registerUser(payload: RegisterPayload) {
  return apiPost<AuthResponse, RegisterPayload>(API_ENDPOINTS.auth.register, payload);
}

export function getProfile(accessToken: string, tokenType = 'Bearer') {
  return apiGet<ProfileResponse>(API_ENDPOINTS.auth.me, {
    headers: createBearerAuthHeader(accessToken, tokenType),
  });
}

export function updateProfile(
  accessToken: string,
  payload: UpdateProfilePayload,
  tokenType = 'Bearer',
) {
  return apiPatch<ProfileResponse, UpdateProfilePayload>(
    API_ENDPOINTS.auth.me,
    payload,
    { headers: createBearerAuthHeader(accessToken, tokenType) },
  );
}

export function changePassword(
  accessToken: string,
  payload: ChangePasswordPayload,
  tokenType = 'Bearer',
) {
  return apiPost<ChangePasswordResponse, ChangePasswordPayload>(
    API_ENDPOINTS.auth.changePassword,
    payload,
    { headers: createBearerAuthHeader(accessToken, tokenType) },
  );
}
