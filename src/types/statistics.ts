export type StatisticsPeriod = 'week' | 'month' | 'year';

export interface DailyStatistic {
  date: string;
  scheduled?: number;
  completed?: number;
  partial?: number;
  missed?: number;
  skipped?: number;
  pending?: number;
  completedCount?: number;
  partialCount?: number;
  missedCount?: number;
  skippedCount?: number;
  completionRate?: number;
  efficiency?: number;
}

export type NumericMetric =
  | number
  | string
  | {
      currentStreak?: number | string;
      longestStreak?: number | string;
      bestStreak?: number | string;
      topStreak?: number | string;
      value?: number | string;
      count?: number | string;
      days?: number | string;
      total?: number | string;
    };

export interface StatisticsBucket {
  from: string;
  to: string;
  scheduled?: number;
  completed?: number;
  partial?: number;
  missed?: number;
  skipped?: number;
  pending?: number;
  completionRate?: number;
  completedCount?: number;
  partialCount?: number;
  missedCount?: number;
  skippedCount?: number;
  totalLogs?: number;
  days?: DailyStatistic[];
}

export interface StatisticsStreakSummary {
  habitId: string;
  habitName: string;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate?: string | null;
}

export interface StatisticsOverview {
  activeHabits?: number;
  today?: StatisticsBucket;
  thisWeek?: StatisticsBucket;
  overallEfficiency?: number;
  totalCompletions?: number;
  topStreak?: NumericMetric;
  bestStreak?: NumericMetric;
  currentStreak?: NumericMetric;
  streaks?: StatisticsStreakSummary[];
  weekCompletionRate?: number;
  week?: DailyStatistic[];
}

export type PeriodStatistics = StatisticsBucket;

export interface HabitStatistics {
  habit?: {
    id: string;
    name: string;
  };
  streak?: NumericMetric | null;
  period?: PeriodStatistics;
  habitId?: string;
  completionRate?: number;
  completedCount?: number;
  partialCount?: number;
  missedCount?: number;
  skippedCount?: number;
  currentStreak?: number;
  averageProgress?: number;
  days?: DailyStatistic[];
}
