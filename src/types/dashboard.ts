import type { Category } from './category';
import type { GoalType } from './habit';
import type { HabitLogStatus } from './habitLog';
import type { Reminder } from './reminder';

export interface DashboardTodaySummary {
  total: number;
  completed: number;
  pending: number;
  partial: number;
  skipped: number;
}

export interface DashboardTodayHabit {
  id: string;
  name: string;
  description?: string | null;
  goalType: GoalType;
  goalValue?: number | null;
  goalUnit?: string | null;
  category?: Category | null;
  streak?: {
    currentStreak?: number;
    longestStreak?: number;
    lastCompletedDate?: string | null;
  } | null;
  reminders?: Reminder[];
}

export interface DashboardTodayLog {
  id: string;
  habitId?: string;
  status: HabitLogStatus;
  progressValue?: number | null;
  note?: string | null;
  checkedInAt?: string | null;
  logDate: string;
}

export interface DashboardTodayItem {
  habit: DashboardTodayHabit;
  log: DashboardTodayLog;
}

export interface DashboardToday {
  date: string;
  summary: DashboardTodaySummary;
  habits: DashboardTodayItem[];
}
