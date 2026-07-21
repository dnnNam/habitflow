import type { User } from './user';

export interface AdminUser extends User {
  habitCount?: number;
}

export interface AdminStatistics {
  totalUsers?: number;
  activeUsers?: number;
  lockedUsers?: number;
  adminUsers?: number;
  totalHabits?: number;
  activeHabits?: number;
}

export interface AdminUsersPayload {
  users?: AdminUser[];
  items?: AdminUser[];
  total?: number;
  page?: number;
  limit?: number;
}

export interface AdminLog {
  id: string;
  adminId?: string;
  adminEmail?: string;
  action: string;
  targetUserId?: string;
  targetEmail?: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
}

export interface AdminLogsPayload {
  logs?: AdminLog[];
  items?: AdminLog[];
  total?: number;
  page?: number;
  limit?: number;
}
