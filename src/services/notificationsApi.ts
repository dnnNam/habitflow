import { API_ENDPOINTS, apiDelete, apiPost, createBearerAuthHeader } from './api';
import type {
  NotificationMutationResult,
  RegisterDeviceTokenPayload,
  SendNotificationPayload,
  UnregisterDeviceTokenPayload,
} from '../types/notification';

export interface NotificationMutationResponse {
  success: boolean;
  data: NotificationMutationResult;
  timestamp: string;
}

export function registerDeviceToken(
  accessToken: string,
  payload: RegisterDeviceTokenPayload,
  tokenType = 'Bearer',
) {
  return apiPost<NotificationMutationResponse, RegisterDeviceTokenPayload>(
    API_ENDPOINTS.notifications.registerToken,
    payload,
    { headers: createBearerAuthHeader(accessToken, tokenType) },
  );
}

export function unregisterDeviceToken(
  accessToken: string,
  payload: UnregisterDeviceTokenPayload,
  tokenType = 'Bearer',
) {
  return apiDelete<NotificationMutationResponse>(
    API_ENDPOINTS.notifications.unregisterToken,
    {
      headers: createBearerAuthHeader(accessToken, tokenType),
      data: payload,
    },
  );
}

export function sendNotification(
  accessToken: string,
  payload: SendNotificationPayload,
  tokenType = 'Bearer',
) {
  return apiPost<NotificationMutationResponse, SendNotificationPayload>(
    API_ENDPOINTS.notifications.send,
    payload,
    { headers: createBearerAuthHeader(accessToken, tokenType) },
  );
}
