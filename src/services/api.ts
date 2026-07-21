import axios from 'axios';
import type { AxiosError, AxiosRequestConfig } from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export const API_TIMEOUT_MS = 30000;
const API_DEV_PORT = '3000';
const API_BASE_PATH = '/api/v1';
const DEFAULT_API_BASE_URL = `http://localhost:${API_DEV_PORT}${API_BASE_PATH}`;
const PUBLIC_API_BASE_URL = 'http://213.35.112.229:3000/api/v1';

export const API_BASE_URL = resolveApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL);
const API_FALLBACK_BASE_URLS = resolveApiFallbackBaseUrls(API_BASE_URL);

export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
    changePassword: '/auth/change-password',
  },
  categories: {
    list: '/categories',
    detail: (categoryId: string) => `/categories/${categoryId}`,
  },
  dashboard: {
    today: '/dashboard/today',
  },
  habits: {
    list: '/habits',
    detail: (id: string) => `/habits/${id}`,
    status: (id: string) => `/habits/${id}/status`,
    schedule: (id: string) => `/habits/${id}/schedule`,
  },
  habitLogs: {
    list: '/habit-logs',
    checkIn: '/habit-logs/check-in',
    skip: (habitId: string) => `/habit-logs/${habitId}/skip`,
    update: (logId: string) => `/habit-logs/${logId}`,
    processMissed: '/habit-logs/process-missed',
  },
  statistics: {
    overview: '/statistics/overview',
    period: '/statistics/period',
    habit: (habitId: string) => `/statistics/habits/${habitId}`,
  },
  admin: {
    users: '/admin/users',
    userDetail: (userId: string) => `/admin/users/${userId}`,
    userStatus: (userId: string) => `/admin/users/${userId}/status`,
    statistics: '/admin/statistics',
    logs: '/admin/logs',
  },
  templates: {
    list: '/templates',
    detail: (templateId: string) => `/templates/${templateId}`,
    import: (templateId: string) => `/templates/${templateId}/import`,
  },
  streaks: {
    list: '/streaks',
    habit: (habitId: string) => `/streaks/habits/${habitId}`,
  },
  notifications: {
    registerToken: '/notifications/register-token',
    unregisterToken: '/notifications/unregister-token',
    send: '/notifications/send',
  },
} as const;

export interface ApiRequestOptions extends AxiosRequestConfig {
  timeoutMs?: number;
}

interface ApiErrorResponse {
  message?: string | string[];
  error?: string | {
    code?: string;
    message?: string | string[];
  };
  ruleCode?: string;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function apiRequest<TResponse>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<TResponse> {
  const { timeoutMs = API_TIMEOUT_MS, ...requestOptions } = options;

  try {
    const response = await apiClient.request<TResponse>({
      url: endpoint,
      timeout: timeoutMs,
      ...requestOptions,
    });
    return response.data;
  } catch (error) {
    if (shouldRetryWithFallbackBaseUrl(error)) {
      for (const baseURL of API_FALLBACK_BASE_URLS) {
        if (baseURL === API_BASE_URL) continue;

        try {
          const response = await apiClient.request<TResponse>({
            url: endpoint,
            timeout: timeoutMs,
            ...requestOptions,
            baseURL,
          });
          return response.data;
        } catch (fallbackError) {
          if (!shouldRetryWithFallbackBaseUrl(fallbackError)) {
            throw new Error(getErrorMessage(fallbackError));
          }
        }
      }
    }

    throw new Error(getErrorMessage(error));
  }
}

export function apiGet<TResponse>(
  endpoint: string,
  options?: ApiRequestOptions,
) {
  return apiRequest<TResponse>(endpoint, { ...options, method: 'GET' });
}

export function apiPost<TResponse, TPayload>(
  endpoint: string,
  payload: TPayload,
  options?: ApiRequestOptions,
) {
  return apiRequest<TResponse>(endpoint, {
    ...options,
    method: 'POST',
    data: payload,
  });
}

export function apiPatch<TResponse, TPayload>(
  endpoint: string,
  payload: TPayload,
  options?: ApiRequestOptions,
) {
  return apiRequest<TResponse>(endpoint, {
    ...options,
    method: 'PATCH',
    data: payload,
  });
}

export function apiPut<TResponse, TPayload>(
  endpoint: string,
  payload: TPayload,
  options?: ApiRequestOptions,
) {
  return apiRequest<TResponse>(endpoint, {
    ...options,
    method: 'PUT',
    data: payload,
  });
}

export function apiDelete<TResponse>(
  endpoint: string,
  options?: ApiRequestOptions,
) {
  return apiRequest<TResponse>(endpoint, { ...options, method: 'DELETE' });
}

export function createBearerAuthHeader(accessToken: string, tokenType = 'Bearer') {
  return {
    Authorization: `${tokenType} ${accessToken}`,
  };
}

function resolveApiBaseUrl(value?: string) {
  const trimmed = value?.trim();
  return trimmed || DEFAULT_API_BASE_URL;
}

function resolveApiFallbackBaseUrls(primaryBaseUrl: string) {
  const urls = [
    primaryBaseUrl,
    getExpoHostApiBaseUrl(),
    Platform.OS === 'android' ? `http://10.0.2.2:${API_DEV_PORT}${API_BASE_PATH}` : undefined,
    PUBLIC_API_BASE_URL,
    DEFAULT_API_BASE_URL,
    `http://127.0.0.1:${API_DEV_PORT}${API_BASE_PATH}`,
  ].filter(Boolean) as string[];

  return Array.from(new Set(urls));
}

function getExpoHostApiBaseUrl() {
  const hostUri = getExpoHostUri();
  if (!hostUri) return undefined;

  const host = hostUri.split(':')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1') return undefined;

  return `http://${host}:${API_DEV_PORT}${API_BASE_PATH}`;
}

function getExpoHostUri() {
  const constants = Constants as unknown as {
    expoConfig?: { hostUri?: string } | null;
    manifest?: { hostUri?: string; debuggerHost?: string } | null;
  };

  return constants.expoConfig?.hostUri
    ?? constants.manifest?.hostUri
    ?? constants.manifest?.debuggerHost;
}

function shouldRetryWithFallbackBaseUrl(error: unknown) {
  if (!axios.isAxiosError(error)) return false;
  return !error.response && (
    error.message === 'Network Error'
    || error.code === 'ERR_NETWORK'
    || error.code === 'ECONNABORTED'
  );
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorResponse>;
    const data = axiosError.response?.data;

    if (data?.message) {
      // NestJS class-validator trả message: string[]
      if (Array.isArray(data.message)) return data.message.join(', ');
      if (typeof data.message === 'string') return data.message;
    }

    if (data?.error) {
      if (typeof data.error === 'string') {
        return data.error;
      }

      if (Array.isArray(data.error.message)) {
        return data.error.message.join(', ');
      }

      if (typeof data.error.message === 'string') {
        return data.error.message;
      }

      if (typeof data.error.code === 'string') {
        return data.error.code;
      }
    }

    if (data?.ruleCode && typeof data.ruleCode === 'string') {
      return data.ruleCode;
    }

    if (axiosError.response?.status) {
      return `Request failed with status ${axiosError.response.status}`;
    }

    return axiosError.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Request failed. Please try again.';
}
