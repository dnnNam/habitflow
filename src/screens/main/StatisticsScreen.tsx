import { useEffect, useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import BottomNavBar from '../../components/BottomNavBar';
import GlassCard from '../../components/GlassCard';
import Screen from '../../components/Screen';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import {
  fetchPeriodStatistics,
  fetchStatisticsOverview,
} from '../../features/statistics/statisticsSlice';
import {
  selectPeriodStatistics,
  selectStatisticsError,
  selectStatisticsOverview,
  selectStatisticsOverviewStatus,
  selectStatisticsPeriodStatus,
} from '../../features/statistics/statisticsSelector';
import { colors, fontSizes, fontWeights, radius, spacing } from '../../theme';
import type { MainStackParamList } from '../../navigation/MainNavigator';
import type { DailyStatistic, StatisticsBucket, StatisticsStreakSummary } from '../../types/statistics';
import { fetchStreaks } from '../../features/streaks/streaksSlice';
import {
  selectStreaks,
  selectStreaksListStatus,
} from '../../features/streaks/streaksSelector';
import type { Streak } from '../../types/streak';

type StatisticsNavigationProp = NativeStackNavigationProp<MainStackParamList, 'Statistics'>;

const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getMonthRange(date = new Date()) {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);

  return {
    from: first.toISOString().slice(0, 10),
    to: last.toISOString().slice(0, 10),
  };
}

function normalizeRate(value?: unknown) {
  if (typeof value !== 'number') return 0;
  return Math.max(0, Math.min(value <= 1 ? value : value / 100, 1));
}

function formatPercent(value?: unknown) {
  return `${Math.round(normalizeRate(value) * 100)}%`;
}

function formatNumber(value?: unknown) {
  return String(toMetricNumber(value));
}

function toMetricNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (!value || typeof value !== 'object') return 0;

  const metric = value as Record<string, unknown>;
  const keys = [
    'longestStreak',
    'currentStreak',
    'bestStreak',
    'topStreak',
    'value',
    'count',
    'days',
    'total',
  ];

  for (const key of keys) {
    const normalized = toMetricNumber(metric[key]);
    if (normalized > 0) return normalized;
  }

  return 0;
}

function dailyValue(day?: DailyStatistic) {
  return normalizeRate(day?.completionRate ?? day?.efficiency);
}

function getCompletedCount(stats?: StatisticsBucket | null) {
  return toMetricNumber(stats?.completed ?? stats?.completedCount);
}

function getMissedCount(stats?: StatisticsBucket | null) {
  return toMetricNumber(stats?.missed ?? stats?.missedCount);
}

function getScheduledCount(stats?: StatisticsBucket | null) {
  return toMetricNumber(stats?.scheduled ?? stats?.totalLogs);
}

function getPartialCount(stats?: StatisticsBucket | null) {
  return toMetricNumber(stats?.partial ?? stats?.partialCount);
}

function getSkippedCount(stats?: StatisticsBucket | null) {
  return toMetricNumber(stats?.skipped ?? stats?.skippedCount);
}

function getPendingCount(stats?: StatisticsBucket | null) {
  return toMetricNumber(stats?.pending);
}

function getCompletionRate(stats?: StatisticsBucket | null) {
  return stats?.completionRate;
}

function buildWeekData(week?: DailyStatistic[], thisWeek?: StatisticsBucket, today?: StatisticsBucket) {
  if (week?.length) return week;

  const aggregateRate = getCompletionRate(thisWeek) ?? getCompletionRate(today);
  const todayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;

  return WEEK_LABELS.map((_, index) => ({
    date: '',
    completionRate: index <= todayIndex ? aggregateRate : 0,
  }));
}

function toStreak(summary: StatisticsStreakSummary): Streak {
  return {
    id: summary.habitId,
    habitId: summary.habitId,
    userId: '',
    currentStreak: summary.currentStreak,
    longestStreak: summary.longestStreak,
    lastCompletedDate: summary.lastCompletedDate,
    habit: {
      id: summary.habitId,
      name: summary.habitName,
      status: 'active',
    },
  };
}

export default function StatisticsScreen() {
  const navigation = useNavigation<StatisticsNavigationProp>();
  const dispatch = useAppDispatch();
  const overview = useAppSelector(selectStatisticsOverview);
  const period = useAppSelector(selectPeriodStatistics);
  const overviewStatus = useAppSelector(selectStatisticsOverviewStatus);
  const periodStatus = useAppSelector(selectStatisticsPeriodStatus);
  const error = useAppSelector(selectStatisticsError);
  const streaks = useAppSelector(selectStreaks);
  const streaksStatus = useAppSelector(selectStreaksListStatus);

  const isLoading = overviewStatus === 'loading' || periodStatus === 'loading';
  const hasFailed = overviewStatus === 'failed' || periodStatus === 'failed';
  const range = useMemo(() => getMonthRange(), []);

  useEffect(() => {
    dispatch(fetchStatisticsOverview());
    dispatch(fetchPeriodStatistics(range));
    dispatch(fetchStreaks());
  }, [dispatch, range]);

  const weekData = buildWeekData(overview?.week, overview?.thisWeek, overview?.today);
  const completionRate = getCompletionRate(period) ?? getCompletionRate(overview?.thisWeek) ?? getCompletionRate(overview?.today) ?? overview?.overallEfficiency;
  const completed = getCompletedCount(period) || getCompletedCount(overview?.thisWeek) || getCompletedCount(overview?.today) || toMetricNumber(overview?.totalCompletions);
  const missed = getMissedCount(period) || getMissedCount(overview?.thisWeek) || getMissedCount(overview?.today);
  const scheduled = getScheduledCount(period) || getScheduledCount(overview?.thisWeek) || getScheduledCount(overview?.today);
  const pending = getPendingCount(period) || getPendingCount(overview?.thisWeek) || getPendingCount(overview?.today);
  const partial = getPartialCount(period) || getPartialCount(overview?.thisWeek) || getPartialCount(overview?.today);
  const skipped = getSkippedCount(period) || getSkippedCount(overview?.thisWeek) || getSkippedCount(overview?.today);
  const topStreaks = (streaks.length ? streaks : (overview?.streaks ?? []).map(toStreak)).slice(0, 3);
  const bestStreakFromApi = streaks.reduce(
    (max, streak) => Math.max(max, toMetricNumber(streak.longestStreak), toMetricNumber(streak.currentStreak)),
    0,
  );
  const bestStreak = bestStreakFromApi || toMetricNumber(overview?.bestStreak) || toMetricNumber(overview?.topStreak);
  const currentStreak = toMetricNumber(overview?.currentStreak);
  const activeHabits = toMetricNumber(overview?.activeHabits);

  const handleRetry = () => {
    dispatch(fetchStatisticsOverview());
    dispatch(fetchPeriodStatistics(range));
    dispatch(fetchStreaks());
  };

  return (
    <Screen
      bottomOverlay={(
        <BottomNavBar
          activeTab="Stats"
          onTodayPress={() => navigation.navigate('Dashboard')}
          onStatsPress={handleRetry}
          onExplorePress={() => navigation.navigate('Templates')}
          onProfilePress={() => navigation.navigate('Profile')}
        />
      )}
    >
      <View style={styles.topBar}>
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.iconButton}
          onPress={() => navigation.navigate('Dashboard')}
        >
          <MaterialIcons name="arrow-back" size={21} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.brand}>HabitFlow</Text>
        <TouchableOpacity activeOpacity={0.75} style={styles.iconButton} onPress={handleRetry}>
          <MaterialIcons name="refresh" size={21} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {isLoading && !overview && !period ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading statistics...</Text>
        </View>
      ) : null}

      {hasFailed ? (
        <GlassCard style={styles.errorCard}>
          <MaterialIcons name="query-stats" size={34} color={colors.error} />
          <Text style={styles.errorTitle}>Could not load statistics</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity activeOpacity={0.8} style={styles.retryButton} onPress={handleRetry}>
            <MaterialIcons name="refresh" size={18} color={colors.white} />
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </GlassCard>
      ) : null}

      {!isLoading || overview || period ? (
        <StatsOverview
          activeHabits={activeHabits}
          bestStreak={bestStreak}
          completed={completed}
          completionRate={completionRate}
          currentStreak={currentStreak}
          missed={missed}
          partial={partial}
          pending={pending}
          period={period}
          scheduled={scheduled}
          skipped={skipped}
          streaks={topStreaks}
          streaksLoading={streaksStatus === 'loading'}
          today={overview?.today}
          thisWeek={overview?.thisWeek}
          weekData={weekData}
        />
      ) : null}

      <View style={styles.bottomSpace} />
    </Screen>
  );
}

function StatsOverview({
  activeHabits,
  completionRate,
  weekData,
  bestStreak,
  currentStreak,
  completed,
  missed,
  partial,
  pending,
  period,
  scheduled,
  skipped,
  streaks,
  streaksLoading,
  today,
  thisWeek,
}: {
  activeHabits: number;
  completionRate?: number;
  weekData: DailyStatistic[];
  bestStreak: number;
  currentStreak: number;
  completed: number;
  missed: number;
  partial: number;
  pending: number;
  period: StatisticsBucket | null;
  scheduled: number;
  skipped: number;
  streaks: Streak[];
  streaksLoading: boolean;
  today?: StatisticsBucket;
  thisWeek?: StatisticsBucket;
}) {
  return (
    <>
      <GlassCard style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View>
            <Text style={styles.sectionLabel}>Monthly Stats</Text>
            <Text style={styles.rangeText}>{period?.from ?? rangeLabelFallback()} - {period?.to ?? rangeLabelFallback()}</Text>
          </View>
          <View style={styles.statusBadge}>
            <MaterialIcons name="verified" size={15} color={colors.tertiary} />
            <Text style={styles.statusBadgeText}>Live API</Text>
          </View>
        </View>

        <View style={styles.heroRow}>
          <ProgressRing progress={normalizeRate(completionRate)} size={138} strokeWidth={9} />
          <View style={styles.heroStats}>
            <InfoLine label="Scheduled" value={formatNumber(scheduled)} />
            <InfoLine label="Completed" value={formatNumber(completed)} color={colors.tertiary} />
            <InfoLine label="Active habits" value={formatNumber(activeHabits)} />
          </View>
        </View>
      </GlassCard>

      <GlassCard style={styles.consistencyCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionLabel}>Week Consistency</Text>
          <MaterialIcons name="show-chart" size={20} color={colors.primary} />
        </View>
        <View style={styles.chart}>
          {WEEK_LABELS.map((label, index) => {
            const value = dailyValue(weekData[index]);
            return (
              <View key={`${label}-${index}`} style={styles.barColumn}>
                <View style={styles.barShell}>
                  <View
                    style={[
                      styles.barFill,
                      { height: `${Math.max(value * 100, 8)}%` },
                      index === WEEK_LABELS.length - 1 && styles.activeBar,
                    ]}
                  />
                </View>
                <Text style={[styles.dayLabel, index === WEEK_LABELS.length - 1 && styles.activeDay]}>
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </GlassCard>

      <View style={styles.metricGrid}>
        <MetricTile
          icon="local-fire-department"
          label="Best Streak"
          value={formatNumber(bestStreak || currentStreak)}
          color={colors.tertiary}
        />
        <MetricTile
          icon="radio-button-checked"
          label="Pending"
          value={formatNumber(pending)}
          color={colors.secondary}
        />
      </View>

      <GlassCard style={styles.breakdownCard}>
        <Text style={styles.sectionLabel}>Status Breakdown</Text>
        <StatusBar label="Completed" value={completed} total={scheduled} color={colors.tertiary} />
        <StatusBar label="Partial" value={partial} total={scheduled} color={colors.primary} />
        <StatusBar label="Missed" value={missed} total={scheduled} color={colors.error} />
        <StatusBar label="Skipped" value={skipped} total={scheduled} color={colors.outline} />
      </GlassCard>

      <View style={styles.periodGrid}>
        <PeriodMiniCard title="Today" stats={today} icon="today" />
        <PeriodMiniCard title="This Week" stats={thisWeek} icon="date-range" />
      </View>

      <GlassCard style={styles.streakCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionLabel}>Streaks</Text>
          {streaksLoading ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        </View>
        {streaks.length > 0 ? (
          <View style={styles.streakList}>
            {streaks.map((streak) => (
              <View key={streak.id} style={styles.streakRow}>
                <View style={styles.streakIcon}>
                  <MaterialIcons name="local-fire-department" size={18} color={colors.tertiary} />
                </View>
                <View style={styles.streakBody}>
                  <Text style={styles.streakName} numberOfLines={1}>{streak.habit?.name ?? 'Habit'}</Text>
                  <Text style={styles.streakMeta}>Best {formatNumber(streak.longestStreak)}d</Text>
                </View>
                <Text style={styles.streakValue}>{formatNumber(streak.currentStreak)}d</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.streakEmpty}>Complete habits to build streaks.</Text>
        )}
      </GlassCard>
    </>
  );
}

function rangeLabelFallback() {
  return '--';
}

function InfoLine({ label, value, color = colors.onSurface }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.infoLine}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, { color }]}>{value}</Text>
    </View>
  );
}

function StatusBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const progress = total > 0 ? Math.min(value / total, 1) : 0;

  return (
    <View style={styles.statusRow}>
      <View style={styles.statusTopLine}>
        <Text style={styles.statusLabel}>{label}</Text>
        <Text style={styles.statusValue}>{formatNumber(value)}</Text>
      </View>
      <View style={styles.statusTrack}>
        <View style={[styles.statusFill, { width: `${Math.max(progress * 100, value > 0 ? 5 : 0)}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

function PeriodMiniCard({
  title,
  stats,
  icon,
}: {
  title: string;
  stats?: StatisticsBucket;
  icon: keyof typeof MaterialIcons.glyphMap;
}) {
  return (
    <GlassCard style={styles.periodMiniCard}>
      <View style={styles.periodIcon}>
        <MaterialIcons name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={styles.periodTitle}>{title}</Text>
      <Text style={styles.periodPercent}>{formatPercent(stats?.completionRate)}</Text>
      <Text style={styles.periodMeta}>
        {formatNumber(getCompletedCount(stats))}/{formatNumber(getScheduledCount(stats))} done
      </Text>
    </GlassCard>
  );
}

function MetricTile({
  icon,
  label,
  value,
  color,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <GlassCard style={styles.metricTile}>
      <MaterialIcons name={icon} size={24} color={color} />
      <View style={styles.metricBottom}>
        <Text style={styles.metricValue}>{value}</Text>
        <Text style={styles.metricLabel}>{label}</Text>
      </View>
    </GlassCard>
  );
}

function ProgressRing({ progress, size, strokeWidth }: { progress: number; size: number; strokeWidth: number }) {
  const radiusValue = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radiusValue;
  const dashOffset = circumference * (1 - progress);

  return (
    <View style={[styles.progressWrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgGradient id="statsProgress" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.primary} />
            <Stop offset="1" stopColor={colors.secondary} />
          </SvgGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radiusValue}
          fill="transparent"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={strokeWidth}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radiusValue}
          fill="transparent"
          stroke="url(#statsProgress)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.progressCenter}>
        <Text style={styles.progressValue}>{formatPercent(progress)}</Text>
        <Text style={styles.progressTrend}>Completion</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerHigh,
  },
  brand: {
    color: colors.primary,
    fontSize: fontSizes.title,
    fontWeight: fontWeights.extrabold,
  },
  loadingBox: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.section,
  },
  loadingText: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.body,
  },
  errorCard: {
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.section,
  },
  errorTitle: {
    color: colors.onSurface,
    fontSize: fontSizes.title,
    fontWeight: fontWeights.bold,
    textAlign: 'center',
  },
  errorMessage: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.body,
    textAlign: 'center',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  retryText: {
    color: colors.white,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
  sectionLabel: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  summaryCard: {
    gap: spacing.lg,
    marginBottom: spacing.md,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rangeText: {
    color: colors.onSurface,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.semibold,
    marginTop: spacing.xs,
    fontVariant: ['tabular-nums'],
  },
  statusBadge: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    backgroundColor: 'rgba(78,222,163,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(78,222,163,0.18)',
  },
  statusBadgeText: {
    color: colors.tertiary,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  heroStats: {
    flex: 1,
    gap: spacing.sm,
  },
  infoLine: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  infoLabel: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.semibold,
  },
  infoValue: {
    fontSize: fontSizes.body,
    fontWeight: fontWeights.extrabold,
    fontVariant: ['tabular-nums'],
  },
  progressWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressValue: {
    color: colors.onSurface,
    fontSize: fontSizes.display,
    fontWeight: fontWeights.extrabold,
    fontVariant: ['tabular-nums'],
  },
  progressTrend: {
    color: colors.tertiary,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    marginTop: spacing.xs,
  },
  consistencyCard: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chart: {
    height: 104,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  barColumn: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  barShell: {
    width: 26,
    height: 74,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceContainerHigh,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    backgroundColor: 'rgba(208,188,255,0.48)',
  },
  activeBar: {
    backgroundColor: colors.primary,
  },
  dayLabel: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.semibold,
  },
  activeDay: {
    color: colors.primary,
  },
  metricGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  metricTile: {
    flex: 1,
    minHeight: 108,
    justifyContent: 'space-between',
  },
  metricBottom: {
    gap: spacing.xs,
  },
  metricValue: {
    color: colors.onSurface,
    fontSize: 22,
    fontWeight: fontWeights.extrabold,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.semibold,
  },
  breakdownCard: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  statusRow: {
    gap: spacing.xs,
  },
  statusTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusLabel: {
    color: colors.onSurface,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.semibold,
  },
  statusValue: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    fontVariant: ['tabular-nums'],
  },
  statusTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: colors.surfaceContainerHigh,
  },
  statusFill: {
    height: '100%',
    borderRadius: 4,
  },
  periodGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  periodMiniCard: {
    flex: 1,
    minHeight: 118,
    gap: spacing.xs,
  },
  periodIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(208,188,255,0.12)',
  },
  periodTitle: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    marginTop: spacing.xs,
  },
  periodPercent: {
    color: colors.onSurface,
    fontSize: 22,
    fontWeight: fontWeights.extrabold,
    fontVariant: ['tabular-nums'],
  },
  periodMeta: {
    color: colors.outline,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
    fontVariant: ['tabular-nums'],
  },
  streakCard: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  streakList: {
    gap: spacing.md,
  },
  streakRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  streakIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(78,222,163,0.12)',
  },
  streakBody: {
    flex: 1,
    gap: spacing.xs,
  },
  streakName: {
    color: colors.onSurface,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
  },
  streakMeta: {
    color: colors.onSurfaceVariant,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
  },
  streakValue: {
    color: colors.tertiary,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.extrabold,
    fontVariant: ['tabular-nums'],
  },
  streakEmpty: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    lineHeight: 19,
  },
  bottomSpace: {
    height: 110,
  },
});
