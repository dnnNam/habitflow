export interface StreakHabitSummary {
  id: string;
  name: string;
  status?: string;
}

export interface Streak {
  id: string;
  habitId: string;
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
  habit?: StreakHabitSummary | null;
}
