import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import GlassCard from '../../components/GlassCard';
import Screen from '../../components/Screen';
import {
  clearSelectedAdminUser,
  fetchAdminLogs,
  fetchAdminStatistics,
  fetchAdminUserDetail,
  fetchAdminUsers,
  setAdminUserActive,
} from '../../features/admin/adminSlice';
import {
  selectAdminError,
  selectAdminLogs,
  selectAdminLogsLimit,
  selectAdminLogsPage,
  selectAdminLogsStatus,
  selectAdminLogsTotal,
  selectAdminStatistics,
  selectAdminStatisticsStatus,
  selectAdminStatusUpdateId,
  selectAdminUsers,
  selectAdminUsersLimit,
  selectAdminUsersPage,
  selectAdminUsersSearch,
  selectAdminUsersStatus,
  selectAdminUsersTotal,
  selectSelectedAdminUser,
  selectSelectedAdminUserStatus,
} from '../../features/admin/adminSelector';
import { fetchProfile } from '../../features/auth/authSlice';
import {
  selectAccessToken,
  selectCurrentUser,
  selectProfileStatus,
} from '../../features/auth/authSelector';
import type { MainStackParamList } from '../../navigation/MainNavigator';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import type { AdminLog, AdminStatistics, AdminUser } from '../../types/admin';
import { colors, fontSizes, fontWeights, radius, spacing } from '../../theme';
import { isAdminRole } from '../../utils/admin';

type AdminNavigationProp = NativeStackNavigationProp<MainStackParamList, 'AdminUsers'>;
type FilterKey = 'all' | 'active' | 'locked' | 'admin';
type AdminTab = 'users' | 'logs';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'locked', label: 'Locked' },
  { key: 'admin', label: 'Admins' },
];

const TABS: { key: AdminTab; label: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { key: 'users', label: 'Users', icon: 'people' },
  { key: 'logs', label: 'Logs', icon: 'receipt-long' },
];

export default function AdminUserManagementScreen() {
  const navigation = useNavigation<AdminNavigationProp>();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectCurrentUser);
  const accessToken = useAppSelector(selectAccessToken);
  const profileStatus = useAppSelector(selectProfileStatus);
  const users = useAppSelector(selectAdminUsers);
  const usersTotal = useAppSelector(selectAdminUsersTotal);
  const usersPage = useAppSelector(selectAdminUsersPage);
  const usersLimit = useAppSelector(selectAdminUsersLimit);
  const usersSearch = useAppSelector(selectAdminUsersSearch);
  const statistics = useAppSelector(selectAdminStatistics);
  const logs = useAppSelector(selectAdminLogs);
  const logsTotal = useAppSelector(selectAdminLogsTotal);
  const logsPage = useAppSelector(selectAdminLogsPage);
  const logsLimit = useAppSelector(selectAdminLogsLimit);
  const selectedUser = useAppSelector(selectSelectedAdminUser);
  const usersStatus = useAppSelector(selectAdminUsersStatus);
  const statisticsStatus = useAppSelector(selectAdminStatisticsStatus);
  const logsStatus = useAppSelector(selectAdminLogsStatus);
  const selectedUserStatus = useAppSelector(selectSelectedAdminUserStatus);
  const statusUpdateId = useAppSelector(selectAdminStatusUpdateId);
  const error = useAppSelector(selectAdminError);
  const [query, setQuery] = useState(usersSearch);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [activeTab, setActiveTab] = useState<AdminTab>('users');

  const canAccessAdmin = isAdminRole(currentUser?.role);
  const isLoading =
    usersStatus === 'loading'
    || statisticsStatus === 'loading'
    || logsStatus === 'loading';
  const usersTotalPages = Math.max(1, Math.ceil(usersTotal / usersLimit));
  const logsTotalPages = Math.max(1, Math.ceil(logsTotal / logsLimit));

  useEffect(() => {
    if (accessToken && !currentUser && profileStatus === 'idle') {
      dispatch(fetchProfile());
    }
  }, [accessToken, currentUser, dispatch, profileStatus]);

  useEffect(() => {
    if (!canAccessAdmin) return;

    dispatch(fetchAdminStatistics());
    dispatch(fetchAdminLogs({ page: 1, limit: logsLimit }));
  }, [canAccessAdmin, dispatch, logsLimit]);

  useEffect(() => {
    if (!canAccessAdmin) return undefined;

    const timeoutId = setTimeout(() => {
      dispatch(fetchAdminUsers({
        page: 1,
        limit: usersLimit,
        search: query.trim(),
      }));
    }, 350);

    return () => clearTimeout(timeoutId);
  }, [canAccessAdmin, dispatch, query, usersLimit]);

  const filteredUsers = useMemo(() => users.filter((user) => (
    filter === 'all'
    || (filter === 'active' && user.isActive !== false)
    || (filter === 'locked' && user.isActive === false)
    || (filter === 'admin' && isAdminRole(user.role))
  )), [filter, users]);

  const stats = getDashboardStats(users, statistics);
  const activeRate = stats.totalUsers > 0 ? Math.round((stats.activeUsers / stats.totalUsers) * 100) : 0;

  const refreshAdminData = () => {
    dispatch(fetchAdminStatistics());
    dispatch(fetchAdminUsers({ page: usersPage, limit: usersLimit, search: query.trim() }));
    dispatch(fetchAdminLogs({ page: logsPage, limit: logsLimit }));
  };

  const handleUsersPageChange = (page: number) => {
    dispatch(fetchAdminUsers({ page, limit: usersLimit, search: query.trim() }));
  };

  const handleLogsPageChange = (page: number) => {
    dispatch(fetchAdminLogs({ page, limit: logsLimit }));
  };

  const handleDetailPress = (userId: string) => {
    dispatch(fetchAdminUserDetail(userId));
  };

  const handleStatusToggle = (user: AdminUser) => {
    const nextIsActive = user.isActive === false;

    if (user.id === currentUser?.id) {
      Alert.alert('Action blocked', 'ADM_BR06: Admins cannot lock their own account.');
      return;
    }

    Alert.alert(
      nextIsActive ? 'Unlock user?' : 'Lock user?',
      nextIsActive
        ? `${getUserDisplayName(user)} will be able to sign in again.`
        : `${getUserDisplayName(user)} will no longer be able to sign in.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextIsActive ? 'Unlock' : 'Lock',
          style: nextIsActive ? 'default' : 'destructive',
          onPress: () => {
            dispatch(setAdminUserActive({ userId: user.id, isActive: nextIsActive }))
              .unwrap()
              .then(() => {
                dispatch(fetchAdminStatistics());
                dispatch(fetchAdminUsers({ page: usersPage, limit: usersLimit, search: query.trim() }));
                dispatch(fetchAdminLogs({ page: 1, limit: logsLimit }));
              })
              .catch(() => undefined);
          },
        },
      ],
    );
  };

  if (!canAccessAdmin) {
    return (
      <Screen centered scroll={false}>
        <GlassCard style={styles.accessCard}>
          <View style={styles.accessIcon}>
            <MaterialIcons name="admin-panel-settings" size={34} color={colors.error} />
          </View>
          <Text style={styles.accessTitle}>Admin access required</Text>
          <Text selectable style={styles.accessMessage}>
            This area is only available to accounts with the Admin role.
          </Text>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.primaryButton}
            onPress={() => navigation.navigate('Dashboard')}
          >
            <MaterialIcons name="arrow-back" size={18} color={colors.white} />
            <Text style={styles.primaryButtonText}>Back to dashboard</Text>
          </TouchableOpacity>
        </GlassCard>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.iconButton}
          onPress={() => navigation.navigate('Dashboard')}
        >
          <MaterialIcons name="arrow-back" size={21} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.brand}>Admin</Text>
        <TouchableOpacity activeOpacity={0.75} style={styles.iconButton} onPress={refreshAdminData}>
          {isLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <MaterialIcons name="refresh" size={21} color={colors.primary} />
          )}
        </TouchableOpacity>
      </View>

      <GlassCard style={styles.heroCard}>
        <View style={styles.heroGlow} />
        <View style={styles.heroTop}>
          <LinearGradient colors={[colors.primaryContainer, colors.secondaryContainer]} style={styles.heroIcon}>
            <MaterialIcons name="admin-panel-settings" size={28} color={colors.white} />
          </LinearGradient>
          <View style={styles.heroCopy}>
            <Text style={styles.eyebrow}>Admin Console</Text>
            <Text style={styles.title}>User Control Center</Text>
            <Text style={styles.subtitle}>
              Manage account access, inspect safe user metadata, and review admin activity.
            </Text>
          </View>
          <View style={styles.heroStatPill}>
            <Text style={styles.heroStatValue}>{activeRate}%</Text>
            <Text style={styles.heroStatLabel}>Active</Text>
          </View>
        </View>

        <View style={styles.heroPillRow}>
          <HeroPill icon="verified-user" label="Role guarded" />
          <HeroPill icon="privacy-tip" label="Safe metadata" />
          <HeroPill icon="receipt-long" label="Audit ready" />
        </View>
      </GlassCard>

      <View style={styles.metricGrid}>
        <MetricCard icon="people" label="Users" value={stats.totalUsers} color={colors.primary} caption="Total accounts" />
        <MetricCard icon="verified-user" label="Active" value={stats.activeUsers} color={colors.tertiary} caption="Can sign in" />
        <MetricCard icon="lock" label="Locked" value={stats.lockedUsers} color={colors.error} caption="Disabled access" />
        <MetricCard icon="track-changes" label="Habits" value={stats.totalHabits} color={colors.secondary} caption="System habits" />
      </View>

      <GlassCard style={styles.ruleCard}>
        <View style={styles.ruleHeader}>
          <MaterialIcons name="privacy-tip" size={20} color={colors.primary} />
          <Text style={styles.ruleTitle}>Privacy boundary</Text>
        </View>
        <Text style={styles.ruleBody}>
          Admins can view names, emails, roles, account dates, status, and last login. Personal notes, emotion logs, and sensitive habit content stay out of this view.
        </Text>
      </GlassCard>

      <View style={styles.tabs}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;

          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.78}
              style={[styles.tabButton, active && styles.tabButtonActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <MaterialIcons
                name={tab.icon}
                size={18}
                color={active ? colors.primary : colors.onSurfaceVariant}
              />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {error ? (
        <GlassCard style={styles.errorCard}>
          <MaterialIcons name="error-outline" size={28} color={colors.error} />
          <View style={styles.errorBody}>
            <Text style={styles.errorTitle}>Admin request failed</Text>
            <Text selectable style={styles.errorMessage}>{error}</Text>
          </View>
        </GlassCard>
      ) : null}

      {activeTab === 'users' ? (
        <>
          <GlassCard style={styles.searchCard}>
            <View style={styles.searchBox}>
              <MaterialIcons name="search" size={20} color={colors.onSurfaceVariant} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search name, email, or role"
                placeholderTextColor="rgba(203,195,215,0.55)"
                style={styles.searchInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {query ? (
                <TouchableOpacity activeOpacity={0.75} onPress={() => setQuery('')}>
                  <MaterialIcons name="close" size={18} color={colors.onSurfaceVariant} />
                </TouchableOpacity>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {FILTERS.map((item) => {
                const active = filter === item.key;

                return (
                  <TouchableOpacity
                    key={item.key}
                    activeOpacity={0.78}
                    style={[styles.filterButton, active && styles.filterButtonActive]}
                    onPress={() => setFilter(item.key)}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </GlassCard>

          <SelectedUserPanel
            user={selectedUser}
            status={selectedUserStatus}
            onClose={() => dispatch(clearSelectedAdminUser())}
          />

          {usersStatus === 'loading' && users.length === 0 ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Loading users...</Text>
            </View>
          ) : null}

          <View style={styles.listHeader}>
            <Text style={styles.sectionLabel}>Users</Text>
            <Text style={styles.sectionCount}>
              {filteredUsers.length} of {usersTotal}
            </Text>
          </View>

          <View style={styles.userList}>
            {filteredUsers.map((user) => (
              <AdminUserCard
                key={user.id}
                user={user}
                isSelf={user.id === currentUser?.id}
                isUpdating={statusUpdateId === user.id}
                onDetailPress={() => handleDetailPress(user.id)}
                onStatusToggle={() => handleStatusToggle(user)}
              />
            ))}
          </View>

          {!isLoading && filteredUsers.length === 0 ? (
            <GlassCard style={styles.emptyCard}>
              <MaterialIcons name="person-search" size={34} color={colors.onSurfaceVariant} />
              <Text style={styles.emptyTitle}>No users found</Text>
              <Text style={styles.emptyMessage}>Try a different search or filter.</Text>
            </GlassCard>
          ) : null}

          <PaginationControls
            page={usersPage}
            totalPages={usersTotalPages}
            total={usersTotal}
            disabled={usersStatus === 'loading'}
            onPrevious={() => handleUsersPageChange(Math.max(1, usersPage - 1))}
            onNext={() => handleUsersPageChange(Math.min(usersTotalPages, usersPage + 1))}
          />
        </>
      ) : (
        <>
          {logsStatus === 'loading' && logs.length === 0 ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Loading admin logs...</Text>
            </View>
          ) : null}

          <View style={styles.listHeader}>
            <Text style={styles.sectionLabel}>Admin Logs</Text>
            <Text style={styles.sectionCount}>{logsTotal}</Text>
          </View>

          <View style={styles.userList}>
            {logs.map((log) => (
              <AdminLogCard key={log.id} log={log} />
            ))}
          </View>

          {!isLoading && logs.length === 0 ? (
            <GlassCard style={styles.emptyCard}>
              <MaterialIcons name="receipt-long" size={34} color={colors.onSurfaceVariant} />
              <Text style={styles.emptyTitle}>No logs yet</Text>
              <Text style={styles.emptyMessage}>Admin actions will appear here when the API returns them.</Text>
            </GlassCard>
          ) : null}

          <PaginationControls
            page={logsPage}
            totalPages={logsTotalPages}
            total={logsTotal}
            disabled={logsStatus === 'loading'}
            onPrevious={() => handleLogsPageChange(Math.max(1, logsPage - 1))}
            onNext={() => handleLogsPageChange(Math.min(logsTotalPages, logsPage + 1))}
          />
        </>
      )}
    </Screen>
  );
}

function MetricCard({
  icon,
  label,
  value,
  color,
  caption,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  value: number;
  color: string;
  caption: string;
}) {
  return (
    <GlassCard style={styles.metricCard}>
      <View style={styles.metricTopRow}>
        <View style={[styles.metricIcon, { backgroundColor: `${color}22` }]}>
          <MaterialIcons name={icon} size={20} color={color} />
        </View>
        <Text style={[styles.metricAccent, { color }]}>{label}</Text>
      </View>
      <Text style={styles.metricValue}>{formatCompactNumber(value)}</Text>
      <Text style={styles.metricLabel}>{caption}</Text>
    </GlassCard>
  );
}

function HeroPill({
  icon,
  label,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
}) {
  return (
    <View style={styles.heroPill}>
      <MaterialIcons name={icon} size={14} color={colors.primary} />
      <Text style={styles.heroPillText}>{label}</Text>
    </View>
  );
}

function SelectedUserPanel({
  user,
  status,
  onClose,
}: {
  user: AdminUser | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  onClose: () => void;
}) {
  if (status === 'idle' && !user) return null;

  return (
    <GlassCard style={styles.detailCard}>
      <View style={styles.detailHeader}>
        <View style={styles.detailTitleRow}>
          <MaterialIcons name="account-circle" size={22} color={colors.primary} />
          <Text style={styles.detailTitle}>Basic User Detail</Text>
        </View>
        <TouchableOpacity activeOpacity={0.75} onPress={onClose}>
          <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
        </TouchableOpacity>
      </View>

      {status === 'loading' ? (
        <View style={styles.inlineLoading}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading detail...</Text>
        </View>
      ) : user ? (
        <View style={styles.infoGrid}>
          <InfoItem icon="person" label="Name" value={getUserDisplayName(user)} />
          <InfoItem icon="mail" label="Email" value={user.email} />
          <InfoItem icon="badge" label="Role" value={user.role ?? 'User'} />
          <InfoItem icon="track-changes" label="Habits" value={String(user.habitCount ?? '-')} />
        </View>
      ) : (
        <Text style={styles.emptyMessage}>No detail loaded.</Text>
      )}
    </GlassCard>
  );
}

function AdminUserCard({
  user,
  isSelf,
  isUpdating,
  onDetailPress,
  onStatusToggle,
}: {
  user: AdminUser;
  isSelf: boolean;
  isUpdating: boolean;
  onDetailPress: () => void;
  onStatusToggle: () => void;
}) {
  const active = user.isActive !== false;
  const displayName = getUserDisplayName(user);
  const statusColor = active ? colors.tertiary : colors.error;

  return (
    <GlassCard style={styles.userCard}>
      <View style={styles.userTopRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
        </View>
        <View style={styles.userTitleWrap}>
          <Text selectable style={styles.userName} numberOfLines={1}>{displayName}</Text>
          <Text selectable style={styles.userEmail} numberOfLines={1}>{user.email}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${statusColor}18` }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {active ? 'Active' : 'Locked'}
          </Text>
        </View>
      </View>

      <View style={styles.infoGrid}>
        <InfoItem icon="badge" label="Role" value={user.role ?? 'User'} />
        <InfoItem icon="event" label="Created" value={formatDate(user.createdAt)} />
        <InfoItem icon="login" label="Last login" value={formatDate(user.lastLoginAt)} />
        <InfoItem icon="track-changes" label="Habits" value={String(user.habitCount ?? '-')} />
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity
          activeOpacity={0.78}
          style={styles.detailButton}
          onPress={onDetailPress}
        >
          <MaterialIcons name="visibility" size={18} color={colors.primary} />
          <Text style={styles.detailButtonText}>Details</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={isSelf ? 1 : 0.78}
          disabled={isSelf || isUpdating}
          style={[
            styles.statusButton,
            active ? styles.lockButton : styles.unlockButton,
            isSelf && styles.statusButtonDisabled,
          ]}
          onPress={onStatusToggle}
        >
          {isUpdating ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <>
              <MaterialIcons
                name={active ? 'lock' : 'lock-open'}
                size={18}
                color={isSelf ? colors.outline : colors.white}
              />
              <Text style={[styles.statusButtonText, isSelf && styles.statusButtonTextDisabled]}>
                {isSelf ? 'Current admin' : active ? 'Lock' : 'Unlock'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </GlassCard>
  );
}

function AdminLogCard({ log }: { log: AdminLog }) {
  return (
    <GlassCard style={styles.logCard}>
      <View style={styles.logTopRow}>
        <View style={styles.logIcon}>
          <MaterialIcons name="history" size={18} color={colors.secondary} />
        </View>
        <View style={styles.userTitleWrap}>
          <Text selectable style={styles.userName} numberOfLines={1}>{formatAction(log.action)}</Text>
          <Text selectable style={styles.userEmail} numberOfLines={1}>
            {log.adminEmail ?? log.adminId ?? 'Unknown admin'}
          </Text>
        </View>
        <Text style={styles.logDate}>{formatDate(log.createdAt)}</Text>
      </View>

      <View style={styles.infoGrid}>
        <InfoItem icon="person-search" label="Target" value={log.targetEmail ?? log.targetUserId ?? '-'} />
        <InfoItem icon="fingerprint" label="Log ID" value={log.id} />
      </View>
    </GlassCard>
  );
}

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoItem}>
      <MaterialIcons name={icon} size={14} color={colors.onSurfaceVariant} />
      <View style={styles.infoCopy}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text selectable style={styles.infoValue} numberOfLines={1}>{value}</Text>
      </View>
    </View>
  );
}

function PaginationControls({
  page,
  totalPages,
  total,
  disabled,
  onPrevious,
  onNext,
}: {
  page: number;
  totalPages: number;
  total: number;
  disabled: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <View style={styles.pagination}>
      <TouchableOpacity
        activeOpacity={0.78}
        disabled={disabled || page <= 1}
        style={[styles.pageButton, (disabled || page <= 1) && styles.pageButtonDisabled]}
        onPress={onPrevious}
      >
        <MaterialIcons name="chevron-left" size={20} color={page <= 1 ? colors.outline : colors.primary} />
      </TouchableOpacity>
      <Text style={styles.pageText}>
        Page {page} of {totalPages} · {total} total
      </Text>
      <TouchableOpacity
        activeOpacity={0.78}
        disabled={disabled || page >= totalPages}
        style={[styles.pageButton, (disabled || page >= totalPages) && styles.pageButtonDisabled]}
        onPress={onNext}
      >
        <MaterialIcons name="chevron-right" size={20} color={page >= totalPages ? colors.outline : colors.primary} />
      </TouchableOpacity>
    </View>
  );
}

function getDashboardStats(users: AdminUser[], statistics: AdminStatistics | null) {
  return {
    totalUsers: statistics?.totalUsers ?? users.length,
    activeUsers: statistics?.activeUsers ?? users.filter((user) => user.isActive !== false).length,
    lockedUsers: statistics?.lockedUsers ?? users.filter((user) => user.isActive === false).length,
    totalHabits: statistics?.totalHabits ?? users.reduce((sum, user) => sum + (user.habitCount ?? 0), 0),
  };
}

function getUserDisplayName(user: AdminUser) {
  return user.fullName ?? user.name ?? user.email;
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';
}

function formatDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';

  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatAction(action: string) {
  return action
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatCompactNumber(value: number) {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return String(value);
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
  heroCard: {
    gap: spacing.lg,
    marginBottom: spacing.section,
    backgroundColor: 'rgba(19,27,46,0.9)',
    borderColor: 'rgba(208,188,255,0.22)',
  },
  heroGlow: {
    position: 'absolute',
    right: -36,
    top: -42,
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: colors.primaryContainer,
    opacity: 0.14,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  heroCopy: {
    flex: 1,
    gap: spacing.xs,
    minWidth: 0,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.onSurface,
    fontSize: 25,
    fontWeight: fontWeights.extrabold,
  },
  subtitle: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    lineHeight: 18,
    fontWeight: fontWeights.semibold,
  },
  heroStatPill: {
    minWidth: 62,
    minHeight: 54,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(78,222,163,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(78,222,163,0.24)',
  },
  heroStatValue: {
    color: colors.tertiary,
    fontSize: 18,
    fontWeight: fontWeights.extrabold,
    fontVariant: ['tabular-nums'],
  },
  heroStatLabel: {
    color: colors.onSurfaceVariant,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
  heroPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  heroPill: {
    minHeight: 30,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  heroPillText: {
    color: colors.onSurfaceVariant,
    fontSize: 11,
    fontWeight: fontWeights.bold,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.section,
  },
  metricCard: {
    width: '48%',
    minHeight: 124,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(45,52,73,0.72)',
  },
  metricTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  metricIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricAccent: {
    flex: 1,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textAlign: 'right',
    textTransform: 'uppercase',
  },
  metricValue: {
    color: colors.onSurface,
    fontSize: 24,
    fontWeight: fontWeights.extrabold,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
  ruleCard: {
    gap: spacing.sm,
    marginBottom: spacing.section,
    backgroundColor: 'rgba(5,102,217,0.12)',
    borderColor: 'rgba(173,198,255,0.22)',
  },
  ruleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ruleTitle: {
    color: colors.onSurface,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
  },
  ruleBody: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    lineHeight: 19,
  },
  tabs: {
    minHeight: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    flexDirection: 'row',
    padding: 4,
    gap: spacing.sm,
    marginBottom: spacing.section,
  },
  tabButton: {
    flex: 1,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tabButtonActive: {
    backgroundColor: 'rgba(208,188,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(208,188,255,0.32)',
  },
  tabText: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
  },
  tabTextActive: {
    color: colors.primary,
  },
  searchCard: {
    gap: spacing.md,
    marginBottom: spacing.section,
  },
  searchBox: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: colors.onSurface,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
    paddingVertical: spacing.sm,
  },
  filterRow: {
    gap: spacing.sm,
  },
  filterButton: {
    minHeight: 34,
    minWidth: 76,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  filterButtonActive: {
    backgroundColor: 'rgba(208,188,255,0.16)',
    borderColor: 'rgba(208,188,255,0.34)',
  },
  filterText: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
  },
  filterTextActive: {
    color: colors.primary,
  },
  errorCard: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.section,
    backgroundColor: 'rgba(147,0,10,0.14)',
    borderColor: 'rgba(255,180,171,0.28)',
  },
  errorBody: {
    flex: 1,
    gap: spacing.xs,
  },
  errorTitle: {
    color: colors.error,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
  },
  errorMessage: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    lineHeight: 18,
  },
  loadingBox: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.section,
  },
  inlineLoading: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingText: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.body,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sectionCount: {
    color: colors.primary,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
  },
  userList: {
    gap: spacing.md,
  },
  userCard: {
    gap: spacing.lg,
    backgroundColor: 'rgba(45,52,73,0.72)',
  },
  userTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerHighest,
    borderWidth: 1,
    borderColor: 'rgba(208,188,255,0.24)',
  },
  avatarText: {
    color: colors.primary,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.extrabold,
  },
  userTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    color: colors.onSurface,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
  },
  userEmail: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    marginTop: 2,
  },
  statusBadge: {
    minHeight: 28,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  infoItem: {
    width: '48%',
    minHeight: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceContainerHigh,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoCopy: {
    flex: 1,
    minWidth: 0,
  },
  infoLabel: {
    color: colors.onSurfaceVariant,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
  infoValue: {
    color: colors.onSurface,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.semibold,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  detailButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(208,188,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(208,188,255,0.24)',
  },
  detailButtonText: {
    color: colors.primary,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
  statusButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  lockButton: {
    backgroundColor: colors.errorContainer,
  },
  unlockButton: {
    backgroundColor: colors.tertiaryContainer,
  },
  statusButtonDisabled: {
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  statusButtonText: {
    color: colors.white,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
  statusButtonTextDisabled: {
    color: colors.outline,
  },
  detailCard: {
    gap: spacing.md,
    marginBottom: spacing.section,
    backgroundColor: 'rgba(45,52,73,0.72)',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailTitle: {
    color: colors.onSurface,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
  },
  logCard: {
    gap: spacing.md,
    backgroundColor: 'rgba(45,52,73,0.72)',
  },
  logTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  logIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(173,198,255,0.12)',
  },
  logDate: {
    color: colors.onSurfaceVariant,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
  emptyCard: {
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  emptyTitle: {
    color: colors.onSurface,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
  },
  emptyMessage: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
  },
  pagination: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.section,
    marginBottom: 90,
  },
  pageButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  pageButtonDisabled: {
    opacity: 0.5,
  },
  pageText: {
    flex: 1,
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    textAlign: 'center',
  },
  accessCard: {
    alignItems: 'center',
    gap: spacing.md,
  },
  accessIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,180,171,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,180,171,0.26)',
  },
  accessTitle: {
    color: colors.onSurface,
    fontSize: fontSizes.title,
    fontWeight: fontWeights.extrabold,
    textAlign: 'center',
  },
  accessMessage: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.body,
    lineHeight: 23,
    textAlign: 'center',
  },
  primaryButton: {
    minHeight: 46,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: spacing.xxl,
    marginTop: spacing.sm,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
});
