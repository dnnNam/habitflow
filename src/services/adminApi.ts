import {
  API_ENDPOINTS,
  apiGet,
  apiPatch,
  createBearerAuthHeader,
} from './api';
import type {
  AdminLog,
  AdminLogsPayload,
  AdminStatistics,
  AdminUser,
  AdminUsersPayload,
} from '../types/admin';

export interface AdminListParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface AdminLogsParams {
  page?: number;
  limit?: number;
}

export interface AdminUsersResponse {
  success: boolean;
  data: AdminUser[] | AdminUsersPayload;
  timestamp: string;
}

export interface AdminStatisticsResponse {
  success: boolean;
  data: AdminStatistics;
  timestamp: string;
}

export interface AdminUserResponse {
  success: boolean;
  data: AdminUser;
  timestamp: string;
}

export interface AdminLogsResponse {
  success: boolean;
  data: AdminLog[] | AdminLogsPayload;
  timestamp: string;
}

export interface UpdateAdminUserStatusPayload {
  isActive: boolean;
}

export function getAdminUsers(
  accessToken: string,
  params: AdminListParams = {},
  tokenType = 'Bearer',
) {
  return apiGet<AdminUsersResponse>(API_ENDPOINTS.admin.users, {
    headers: createBearerAuthHeader(accessToken, tokenType),
    params,
  });
}

export function getAdminUserDetail(accessToken: string, userId: string, tokenType = 'Bearer') {
  return apiGet<AdminUserResponse>(API_ENDPOINTS.admin.userDetail(userId), {
    headers: createBearerAuthHeader(accessToken, tokenType),
  });
}

export function getAdminStatistics(accessToken: string, tokenType = 'Bearer') {
  return apiGet<AdminStatisticsResponse>(API_ENDPOINTS.admin.statistics, {
    headers: createBearerAuthHeader(accessToken, tokenType),
  });
}

export function getAdminLogs(
  accessToken: string,
  params: AdminLogsParams = {},
  tokenType = 'Bearer',
) {
  return apiGet<AdminLogsResponse>(API_ENDPOINTS.admin.logs, {
    headers: createBearerAuthHeader(accessToken, tokenType),
    params,
  });
}

export function updateAdminUserStatus(
  accessToken: string,
  userId: string,
  payload: UpdateAdminUserStatusPayload,
  tokenType = 'Bearer',
) {
  return apiPatch<AdminUserResponse, UpdateAdminUserStatusPayload>(
    API_ENDPOINTS.admin.userStatus(userId),
    payload,
    {
      headers: createBearerAuthHeader(accessToken, tokenType),
    },
  );
}
