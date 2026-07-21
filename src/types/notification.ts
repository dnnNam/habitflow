export type DeviceType = 'android' | 'ios' | 'mobile';
export type NotificationType = 'reminder' | 'end_of_day' | 'streak_milestone' | 'general';

export interface RegisterDeviceTokenPayload {
  fcmToken: string;
  deviceType?: DeviceType;
}

export interface UnregisterDeviceTokenPayload {
  fcmToken: string;
}

export interface SendNotificationPayload {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface NotificationMutationResult {
  success?: boolean;
  message?: string;
  [key: string]: unknown;
}
