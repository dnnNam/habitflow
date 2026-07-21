import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import BottomNavBar from '../../components/BottomNavBar';
import GlassCard from '../../components/GlassCard';
import GradientButton from '../../components/GradientButton';
import Screen from '../../components/Screen';
import { fetchProfile } from '../../features/auth/authSlice';
import { selectAccessToken, selectCurrentUser, selectProfileStatus } from '../../features/auth/authSelector';
import { fetchHabits } from '../../features/habits/habitsSlice';
import {
  clearImportedResult,
  clearSelectedTemplate,
  clearTemplateError,
  fetchTemplateDetail,
  fetchTemplates,
  importTemplateById,
} from '../../features/templates/templatesSlice';
import {
  selectImportedTemplateResult,
  selectImportingTemplateId,
  selectSelectedTemplate,
  selectTemplateDetailStatus,
  selectTemplateImportError,
  selectTemplates,
  selectTemplatesError,
  selectTemplatesListStatus,
} from '../../features/templates/templatesSelector';
import type { MainStackParamList } from '../../navigation/MainNavigator';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { colors, fontSizes, fontWeights, radius, spacing } from '../../theme';
import type {
  CelebrityHabitTemplate,
  CelebrityHabitTemplateItem,
  TemplateDifficulty,
} from '../../types/template';
import { isAdminRole } from '../../utils/admin';

type TemplatesNavigationProp = NativeStackNavigationProp<MainStackParamList, 'Templates'>;
type DifficultyFilter = 'all' | TemplateDifficulty;
type FeaturedFilter = 'all' | 'featured';

const DIFFICULTY_FILTERS: { key: DifficultyFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'beginner', label: 'Beginner' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'advanced', label: 'Advanced' },
];

const FEATURED_FILTERS: { key: FeaturedFilter; label: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { key: 'all', label: 'Public', icon: 'public' },
  { key: 'featured', label: 'Featured', icon: 'auto-awesome' },
];

const DIFFICULTY_META: Record<TemplateDifficulty, { label: string; color: string; icon: keyof typeof MaterialIcons.glyphMap }> = {
  beginner: { label: 'Beginner', color: colors.tertiary, icon: 'eco' },
  intermediate: { label: 'Intermediate', color: colors.secondary, icon: 'local-fire-department' },
  advanced: { label: 'Advanced', color: colors.primary, icon: 'workspace-premium' },
};

export default function TemplatesScreen() {
  const navigation = useNavigation<TemplatesNavigationProp>();
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector(selectAccessToken);
  const currentUser = useAppSelector(selectCurrentUser);
  const profileStatus = useAppSelector(selectProfileStatus);
  const templates = useAppSelector(selectTemplates);
  const selectedTemplate = useAppSelector(selectSelectedTemplate);
  const listStatus = useAppSelector(selectTemplatesListStatus);
  const detailStatus = useAppSelector(selectTemplateDetailStatus);
  const importingTemplateId = useAppSelector(selectImportingTemplateId);
  const importedResult = useAppSelector(selectImportedTemplateResult);
  const error = useAppSelector(selectTemplatesError);
  const importError = useAppSelector(selectTemplateImportError);

  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [featured, setFeatured] = useState<FeaturedFilter>('all');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  const canUseTemplates = !!currentUser && !isAdminRole(currentUser.role);
  const apiFilters = useMemo(() => ({
    difficulty: difficulty === 'all' ? undefined : difficulty,
    featured: featured === 'featured' ? true : undefined,
  }), [difficulty, featured]);
  const featuredCount = templates.filter((template) => template.isFeatured).length;
  const totalItems = templates.reduce((count, template) => count + (template.items?.length ?? 0), 0);

  useEffect(() => {
    if (accessToken && !currentUser && profileStatus === 'idle') {
      dispatch(fetchProfile());
    }
  }, [accessToken, currentUser, dispatch, profileStatus]);

  useEffect(() => {
    if (accessToken && canUseTemplates) {
      dispatch(fetchTemplates(apiFilters));
    }
  }, [accessToken, apiFilters, canUseTemplates, dispatch]);

  const handleRefresh = () => {
    dispatch(clearTemplateError());
    dispatch(fetchTemplates(apiFilters));
    if (selectedTemplate) {
      dispatch(fetchTemplateDetail(selectedTemplate.id));
    }
  };

  const handleSelectTemplate = (template: CelebrityHabitTemplate) => {
    if (selectedTemplateId === template.id && selectedTemplate?.id === template.id) {
      setSelectedTemplateId(null);
      dispatch(clearSelectedTemplate());
      return;
    }

    setSelectedTemplateId(template.id);
    dispatch(clearImportedResult());
    dispatch(fetchTemplateDetail(template.id));
  };

  const handleImport = (templateId: string) => {
    dispatch(clearTemplateError());
    dispatch(importTemplateById(templateId))
      .unwrap()
      .then(() => {
        if (accessToken) {
          dispatch(fetchHabits({ accessToken }));
        }
      })
      .catch(() => undefined);
  };

  if (!accessToken) {
    return (
      <Screen centered scroll={false}>
        <AccessState
          icon="lock-outline"
          title="Login required"
          message="Sign in with a user account to explore celebrity habit templates."
          onBack={() => navigation.navigate('Dashboard')}
        />
      </Screen>
    );
  }

  if (currentUser && !canUseTemplates) {
    return (
      <Screen centered scroll={false}>
        <AccessState
          icon="person"
          title="User role required"
          message="Templates are a user feature for importing public habit routines."
          onBack={() => navigation.navigate('Dashboard')}
        />
      </Screen>
    );
  }

  return (
    <Screen
      bottomOverlay={(
        <BottomNavBar
          activeTab="Explore"
          onTodayPress={() => navigation.navigate('Dashboard')}
          onStatsPress={() => navigation.navigate('Statistics')}
          onExplorePress={handleRefresh}
          onProfilePress={() => navigation.navigate('Profile')}
        />
      )}
    >
      <View style={styles.topBar}>
        <TouchableOpacity activeOpacity={0.75} style={styles.iconButton} onPress={() => navigation.navigate('Dashboard')}>
          <MaterialIcons name="arrow-back" size={21} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.brand}>HabitFlow</Text>
        <TouchableOpacity activeOpacity={0.75} style={styles.iconButton} onPress={handleRefresh}>
          <MaterialIcons name="refresh" size={21} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <GlassCard style={styles.heroCard}>
        <View style={styles.heroIcon}>
          <MaterialIcons name="auto-awesome" size={28} color={colors.primary} />
        </View>
        <View style={styles.heroCopy}>
          <Text style={styles.eyebrow}>Explore</Text>
          <Text style={styles.title}>Celebrity Habit Templates</Text>
          <Text style={styles.subtitle}>
            Import public routines into your own habits without exposing personal notes or logs.
          </Text>
        </View>
      </GlassCard>

      <View style={styles.summaryGrid}>
        <SummaryTile icon="view-carousel" label="Templates" value={String(templates.length)} color={colors.primary} />
        <SummaryTile icon="auto-awesome" label="Featured" value={String(featuredCount)} color={colors.secondary} />
        <SummaryTile icon="playlist-add-check" label="Habit Items" value={String(totalItems)} color={colors.tertiary} />
      </View>

      <GlassCard style={styles.filterCard}>
        <View style={styles.filterHeader}>
          <Text style={styles.sectionLabel}>Filters</Text>
          <Text style={styles.sectionCount}>{listStatus === 'loading' ? 'Syncing' : 'Live API'}</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {DIFFICULTY_FILTERS.map((item) => (
            <FilterButton
              key={item.key}
              label={item.label}
              active={difficulty === item.key}
              onPress={() => setDifficulty(item.key)}
            />
          ))}
        </ScrollView>

        <View style={styles.featuredRow}>
          {FEATURED_FILTERS.map((item) => (
            <TouchableOpacity
              key={item.key}
              activeOpacity={0.78}
              style={[styles.featuredButton, featured === item.key && styles.featuredButtonActive]}
              onPress={() => setFeatured(item.key)}
            >
              <MaterialIcons
                name={item.icon}
                size={16}
                color={featured === item.key ? colors.primary : colors.onSurfaceVariant}
              />
              <Text style={[styles.featuredText, featured === item.key && styles.featuredTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </GlassCard>

      {error || importError ? (
        <GlassCard style={styles.errorCard}>
          <MaterialIcons name="error-outline" size={28} color={colors.error} />
          <Text selectable style={styles.errorText}>{importError ?? error}</Text>
        </GlassCard>
      ) : null}

      {importedResult ? (
        <GlassCard style={styles.successCard}>
          <MaterialIcons name="task-alt" size={28} color={colors.tertiary} />
          <View style={styles.successBody}>
            <Text style={styles.successTitle}>Imported {importedResult.importedCount} habits</Text>
            <Text style={styles.successText} numberOfLines={2}>
              {importedResult.habits.map((habit) => habit.name).join(', ')}
            </Text>
          </View>
          <TouchableOpacity activeOpacity={0.75} onPress={() => dispatch(clearImportedResult())}>
            <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
        </GlassCard>
      ) : null}

      {listStatus === 'loading' && templates.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading templates...</Text>
        </View>
      ) : null}

      <View style={styles.listHeader}>
        <Text style={styles.sectionLabel}>Public Templates</Text>
        <Text style={styles.sectionCount}>{templates.length}</Text>
      </View>

      <View style={styles.templateList}>
        {templates.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            selected={selectedTemplateId === template.id}
            importing={importingTemplateId === template.id}
            detailLoading={detailStatus === 'loading' && selectedTemplateId === template.id}
            detail={selectedTemplate?.id === template.id ? selectedTemplate : null}
            onPress={() => handleSelectTemplate(template)}
            onImport={() => handleImport(template.id)}
          />
        ))}
      </View>

      {listStatus !== 'loading' && templates.length === 0 ? (
        <GlassCard style={styles.emptyCard}>
          <MaterialIcons name="view-carousel" size={34} color={colors.onSurfaceVariant} />
          <Text style={styles.emptyTitle}>No templates found</Text>
          <Text style={styles.emptyMessage}>Try another difficulty or turn off featured-only filtering.</Text>
        </GlassCard>
      ) : null}

      <View style={styles.bottomSpace} />
    </Screen>
  );
}

function TemplateCard({
  template,
  selected,
  importing,
  detailLoading,
  detail,
  onPress,
  onImport,
}: {
  template: CelebrityHabitTemplate;
  selected: boolean;
  importing: boolean;
  detailLoading: boolean;
  detail: CelebrityHabitTemplate | null;
  onPress: () => void;
  onImport: () => void;
}) {
  const difficultyMeta = DIFFICULTY_META[template.difficulty] ?? DIFFICULTY_META.beginner;
  const items = detail?.items ?? template.items ?? [];
  const imports = template._count?.importedByUsers ?? 0;

  return (
    <TouchableOpacity activeOpacity={0.86} onPress={onPress}>
      <GlassCard style={[styles.templateCard, selected && styles.templateCardActive]}>
        <View style={styles.templateTopRow}>
          <View style={[styles.templateAvatar, { backgroundColor: `${difficultyMeta.color}22` }]}>
            <MaterialIcons name={difficultyMeta.icon} size={22} color={difficultyMeta.color} />
          </View>
          <View style={styles.templateTitleWrap}>
            <Text style={styles.celebrityName} numberOfLines={1}>{template.celebrityName}</Text>
            <Text style={styles.templateTitle} numberOfLines={2}>{template.title}</Text>
          </View>
          {template.isFeatured ? (
            <View style={styles.featuredBadge}>
              <MaterialIcons name="star" size={13} color={colors.primary} />
            </View>
          ) : null}
        </View>

        {template.description ? (
          <Text style={styles.templateDescription} numberOfLines={selected ? 4 : 2}>
            {template.description}
          </Text>
        ) : null}

        <View style={styles.metaRow}>
          <MetaChip icon="speed" label={difficultyMeta.label} color={difficultyMeta.color} />
          <MetaChip icon="timer" label={formatMinutes(template.estimatedMinutes)} color={colors.secondary} />
          <MetaChip icon="playlist-add-check" label={`${items.length} items`} color={colors.tertiary} />
          <MetaChip icon="download-done" label={`${imports} imports`} color={colors.primary} />
        </View>

        {selected ? (
          <View style={styles.detailPanel}>
            <View style={styles.detailHeader}>
              <Text style={styles.sectionLabel}>Template Items</Text>
              {detailLoading ? <ActivityIndicator size="small" color={colors.primary} /> : null}
            </View>
            {items.length > 0 ? (
              <View style={styles.itemList}>
                {items.map((item, index) => (
                  <TemplateItemRow key={item.id} item={item} index={index + 1} />
                ))}
              </View>
            ) : (
              <Text style={styles.emptyInline}>Detail API has not returned items yet.</Text>
            )}
            <GradientButton
              title={importing ? 'Importing' : 'Import Template'}
              icon="playlist-add"
              loading={importing}
              disabled={importing}
              onPress={onImport}
            />
          </View>
        ) : null}
      </GlassCard>
    </TouchableOpacity>
  );
}

function TemplateItemRow({ item, index }: { item: CelebrityHabitTemplateItem; index: number }) {
  return (
    <View style={styles.itemRow}>
      <View style={styles.itemIndex}>
        <Text style={styles.itemIndexText}>{index}</Text>
      </View>
      <View style={styles.itemBody}>
        <Text style={styles.itemName}>{item.name}</Text>
        {item.description ? (
          <Text style={styles.itemDescription} numberOfLines={2}>{item.description}</Text>
        ) : null}
        <View style={styles.itemMetaRow}>
          <Text style={styles.itemMeta}>{formatGoal(item)}</Text>
          <Text style={styles.itemMeta}>{formatRepeat(item)}</Text>
        </View>
      </View>
    </View>
  );
}

function SummaryTile({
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
    <GlassCard style={styles.summaryTile}>
      <MaterialIcons name={icon} size={20} color={color} />
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </GlassCard>
  );
}

function FilterButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.78}
      style={[styles.filterButton, active && styles.filterButtonActive]}
      onPress={onPress}
    >
      <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function MetaChip({
  icon,
  label,
  color,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  color: string;
}) {
  return (
    <View style={styles.metaChip}>
      <MaterialIcons name={icon} size={14} color={color} />
      <Text style={styles.metaText}>{label}</Text>
    </View>
  );
}

function AccessState({
  icon,
  title,
  message,
  onBack,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  message: string;
  onBack: () => void;
}) {
  return (
    <View style={styles.accessState}>
      <View style={styles.accessIcon}>
        <MaterialIcons name={icon} size={34} color={colors.primary} />
      </View>
      <Text style={styles.accessTitle}>{title}</Text>
      <Text style={styles.accessMessage}>{message}</Text>
      <TouchableOpacity activeOpacity={0.8} style={styles.backButton} onPress={onBack}>
        <MaterialIcons name="arrow-back" size={18} color={colors.white} />
        <Text style={styles.backText}>Back to Dashboard</Text>
      </TouchableOpacity>
    </View>
  );
}

function formatMinutes(value?: number | null) {
  if (!value) return 'Flexible';
  return `${value} min`;
}

function formatGoal(item: CelebrityHabitTemplateItem) {
  if (!item.goalValue) return item.goalType;
  return `${item.goalValue} ${item.goalUnit ?? item.goalType}`;
}

function formatRepeat(item: CelebrityHabitTemplateItem) {
  if (item.repeatType === 'daily') return 'Daily';
  if (item.repeatType === 'weekly') {
    const days = item.repeatConfig?.daysOfWeek ?? [];
    return days.length ? `Weekly ${days.join(', ')}` : 'Weekly';
  }
  if (item.repeatType === 'monthly') return 'Monthly';
  if (item.repeatType === 'custom') {
    const interval = item.repeatConfig?.intervalDays;
    return interval ? `Every ${interval} days` : 'Custom';
  }
  return item.repeatType;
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
    minHeight: 164,
    gap: spacing.lg,
    marginBottom: spacing.section,
  },
  heroIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(208,188,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(208,188,255,0.24)',
  },
  heroCopy: {
    gap: spacing.xs,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.onSurface,
    fontSize: fontSizes.headline,
    fontWeight: fontWeights.extrabold,
    lineHeight: 34,
  },
  subtitle: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.body,
    lineHeight: 23,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.section,
  },
  summaryTile: {
    flex: 1,
    minHeight: 112,
    gap: spacing.sm,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(45,52,73,0.72)',
  },
  summaryValue: {
    color: colors.onSurface,
    fontSize: 22,
    fontWeight: fontWeights.extrabold,
    fontVariant: ['tabular-nums'],
  },
  summaryLabel: {
    color: colors.onSurfaceVariant,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  filterCard: {
    gap: spacing.md,
    marginBottom: spacing.section,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    fontVariant: ['tabular-nums'],
  },
  filterRow: {
    gap: spacing.sm,
  },
  filterButton: {
    minHeight: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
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
  featuredRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  featuredButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  featuredButtonActive: {
    backgroundColor: 'rgba(208,188,255,0.14)',
    borderColor: 'rgba(208,188,255,0.32)',
  },
  featuredText: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
  },
  featuredTextActive: {
    color: colors.primary,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.section,
    borderColor: 'rgba(255,180,171,0.28)',
  },
  errorText: {
    flex: 1,
    color: colors.error,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.semibold,
    lineHeight: 19,
  },
  successCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.section,
    borderColor: 'rgba(78,222,163,0.3)',
    backgroundColor: 'rgba(0,165,114,0.1)',
  },
  successBody: {
    flex: 1,
    gap: spacing.xs,
  },
  successTitle: {
    color: colors.tertiary,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
  },
  successText: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    lineHeight: 18,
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
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  templateList: {
    gap: spacing.md,
  },
  templateCard: {
    gap: spacing.md,
    backgroundColor: 'rgba(45,52,73,0.72)',
  },
  templateCardActive: {
    borderColor: 'rgba(208,188,255,0.46)',
  },
  templateTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  templateAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateTitleWrap: {
    flex: 1,
    gap: 2,
  },
  celebrityName: {
    color: colors.primary,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
  },
  templateTitle: {
    color: colors.onSurface,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
    lineHeight: 21,
  },
  featuredBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(208,188,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(208,188,255,0.24)',
  },
  templateDescription: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metaChip: {
    minHeight: 26,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  metaText: {
    color: colors.onSurfaceVariant,
    fontSize: 11,
    fontWeight: fontWeights.bold,
  },
  detailPanel: {
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  detailHeader: {
    minHeight: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemList: {
    gap: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  itemIndex: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(208,188,255,0.14)',
  },
  itemIndexText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: fontWeights.bold,
    fontVariant: ['tabular-nums'],
  },
  itemBody: {
    flex: 1,
    gap: spacing.xs,
  },
  itemName: {
    color: colors.onSurface,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
  },
  itemDescription: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    lineHeight: 18,
  },
  itemMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  itemMeta: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
  },
  emptyInline: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    lineHeight: 19,
  },
  emptyCard: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyTitle: {
    color: colors.onSurface,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
    textAlign: 'center',
  },
  emptyMessage: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    textAlign: 'center',
    lineHeight: 19,
  },
  accessState: {
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  accessIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: 'rgba(208,188,255,0.24)',
  },
  accessTitle: {
    color: colors.onSurface,
    fontSize: fontSizes.title,
    fontWeight: fontWeights.bold,
    textAlign: 'center',
  },
  accessMessage: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.body,
    lineHeight: 23,
    textAlign: 'center',
  },
  backButton: {
    marginTop: spacing.sm,
    minHeight: 44,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.primaryContainer,
  },
  backText: {
    color: colors.white,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
  },
  bottomSpace: {
    height: 110,
  },
});
