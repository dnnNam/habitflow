import { API_ENDPOINTS, apiGet, createBearerAuthHeader } from './api';
import type { DashboardToday } from '../types/dashboard';

export interface DashboardTodayResponse {
  success: boolean;
  data: DashboardToday;
  timestamp: string;
}

export interface DashboardTodayParams {
  date?: string;
}

export function getDashboardToday(
  accessToken: string,
  params?: DashboardTodayParams,
  tokenType = 'Bearer',
) {
  return apiGet<DashboardTodayResponse>(API_ENDPOINTS.dashboard.today, {
    headers: createBearerAuthHeader(accessToken, tokenType),
    params,
  });
}
