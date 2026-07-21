import { API_ENDPOINTS, apiGet, createBearerAuthHeader } from './api';
import type { Streak } from '../types/streak';

export interface StreaksResponse {
  success: boolean;
  data: Streak[];
  timestamp: string;
}

export interface StreakResponse {
  success: boolean;
  data: Streak | null;
  timestamp: string;
}

export function getStreaks(accessToken: string, tokenType = 'Bearer') {
  return apiGet<StreaksResponse>(API_ENDPOINTS.streaks.list, {
    headers: createBearerAuthHeader(accessToken, tokenType),
  });
}

export function getHabitStreak(
  accessToken: string,
  habitId: string,
  tokenType = 'Bearer',
) {
  return apiGet<StreakResponse>(API_ENDPOINTS.streaks.habit(habitId), {
    headers: createBearerAuthHeader(accessToken, tokenType),
  });
}
