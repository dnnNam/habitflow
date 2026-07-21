import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import AppTextField from '../../components/AppTextField';
import GlassCard from '../../components/GlassCard';
import GradientButton from '../../components/GradientButton';
import Screen from '../../components/Screen';
import {
  clearCategoriesFeedback,
  editCategory,
  fetchCategories,
  removeCategory,
} from '../../features/categories/categoriesSlice';
import {
  selectCategories,
  selectCategoriesError,
  selectCategoriesListStatus,
  selectCategoriesMessage,
  selectCategoriesMutationStatus,
  selectMutatingCategoryId,
} from '../../features/categories/categoriesSelector';
import type { MainStackParamList } from '../../navigation/MainNavigator';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { colors, fontSizes, fontWeights, radius, spacing } from '../../theme';
import type { Category } from '../../types/category';

type CategoriesNavigationProp = NativeStackNavigationProp<MainStackParamList, 'CategoriesManager'>;

export default function CategoriesManagerScreen() {
  const navigation = useNavigation<CategoriesNavigationProp>();
  const dispatch = useAppDispatch();
  const categories = useAppSelector(selectCategories);
  const listStatus = useAppSelector(selectCategoriesListStatus);
  const mutationStatus = useAppSelector(selectCategoriesMutationStatus);
  const mutatingCategoryId = useAppSelector(selectMutatingCategoryId);
  const error = useAppSelector(selectCategoriesError);
  const message = useAppSelector(selectCategoriesMessage);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  const startEdit = (category: Category) => {
    setEditingId(category.id);
    setDraftName(category.name);
    dispatch(clearCategoriesFeedback());
  };

  const saveEdit = (category: Category) => {
    dispatch(editCategory({
      categoryId: category.id,
      payload: { name: draftName.trim() || category.name },
    }))
      .unwrap()
      .then(() => {
        setEditingId(null);
        setDraftName('');
      })
      .catch(() => undefined);
  };

  const deleteItem = (category: Category) => {
    dispatch(clearCategoriesFeedback());
    dispatch(removeCategory(category.id));
  };

  const customCategories = categories.filter((category) => !category.isDefault);
  const defaultCategories = categories.filter((category) => category.isDefault);

  return (
    <Screen>
      <View style={styles.topBar}>
        <TouchableOpacity activeOpacity={0.75} style={styles.iconButton} onPress={() => navigation.navigate('Profile')}>
          <MaterialIcons name="arrow-back" size={21} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.brand}>Categories</Text>
        <TouchableOpacity activeOpacity={0.75} style={styles.iconButton} onPress={() => dispatch(fetchCategories())}>
          <MaterialIcons name="refresh" size={21} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <GlassCard style={styles.heroCard}>
        <MaterialIcons name="category" size={30} color={colors.primary} />
        <View style={styles.heroCopy}>
          <Text style={styles.title}>Category Manager</Text>
          <Text style={styles.subtitle}>Rename or delete your custom habit categories.</Text>
        </View>
      </GlassCard>

      {error || message ? (
        <GlassCard style={[styles.feedbackCard, error ? styles.errorBorder : styles.successBorder]}>
          <MaterialIcons name={error ? 'error-outline' : 'task-alt'} size={24} color={error ? colors.error : colors.tertiary} />
          <Text selectable style={[styles.feedbackText, { color: error ? colors.error : colors.tertiary }]}>
            {error ?? message}
          </Text>
        </GlassCard>
      ) : null}

      {listStatus === 'loading' && categories.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading categories...</Text>
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>Custom Categories</Text>
        <Text style={styles.sectionCount}>{customCategories.length}</Text>
      </View>

      <View style={styles.list}>
        {customCategories.map((category) => {
          const isEditing = editingId === category.id;
          const isMutating = mutatingCategoryId === category.id && mutationStatus === 'loading';

          return (
            <GlassCard key={category.id} style={styles.categoryCard}>
              <View style={[styles.categoryIcon, { backgroundColor: `${category.color}22` }]}>
                <MaterialIcons name={toIconName(category.icon)} size={20} color={category.color} />
              </View>
              <View style={styles.categoryBody}>
                {isEditing ? (
                  <AppTextField
                    icon="edit"
                    value={draftName}
                    onChangeText={setDraftName}
                    autoCapitalize="words"
                  />
                ) : (
                  <>
                    <Text style={styles.categoryName}>{category.name}</Text>
                    <Text style={styles.categoryMeta}>{category.color} · {category.icon}</Text>
                  </>
                )}
              </View>
              {isEditing ? (
                <View style={styles.actionRow}>
                  <TouchableOpacity activeOpacity={0.75} style={styles.smallButton} onPress={() => setEditingId(null)}>
                    <MaterialIcons name="close" size={18} color={colors.onSurfaceVariant} />
                  </TouchableOpacity>
                  <TouchableOpacity activeOpacity={0.75} style={styles.smallButton} onPress={() => saveEdit(category)} disabled={isMutating}>
                    {isMutating ? <ActivityIndicator size="small" color={colors.primary} /> : <MaterialIcons name="check" size={18} color={colors.tertiary} />}
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.actionRow}>
                  <TouchableOpacity activeOpacity={0.75} style={styles.smallButton} onPress={() => startEdit(category)}>
                    <MaterialIcons name="edit" size={18} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity activeOpacity={0.75} style={styles.smallButton} onPress={() => deleteItem(category)} disabled={isMutating}>
                    {isMutating ? <ActivityIndicator size="small" color={colors.error} /> : <MaterialIcons name="delete-outline" size={18} color={colors.error} />}
                  </TouchableOpacity>
                </View>
              )}
            </GlassCard>
          );
        })}
      </View>

      {customCategories.length === 0 && listStatus !== 'loading' ? (
        <GlassCard style={styles.emptyCard}>
          <MaterialIcons name="label-off" size={32} color={colors.onSurfaceVariant} />
          <Text style={styles.emptyTitle}>No custom categories yet</Text>
          <Text style={styles.emptyMessage}>Create one while adding a new habit, then manage it here.</Text>
        </GlassCard>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>System Categories</Text>
        <Text style={styles.sectionCount}>{defaultCategories.length}</Text>
      </View>

      <View style={styles.defaultGrid}>
        {defaultCategories.map((category) => (
          <View key={category.id} style={styles.defaultChip}>
            <View style={[styles.defaultDot, { backgroundColor: category.color }]} />
            <Text style={styles.defaultText}>{category.name}</Text>
          </View>
        ))}
      </View>

      <GradientButton
        title="Create Habit"
        icon="add"
        onPress={() => navigation.navigate('CreateHabit')}
        style={styles.createButton}
      />
    </Screen>
  );
}

function toIconName(icon?: string): keyof typeof MaterialIcons.glyphMap {
  const fallback = 'label';
  if (!icon) return fallback;
  const aliases: Record<string, keyof typeof MaterialIcons.glyphMap> = {
    heart: 'favorite',
    fitness: 'fitness-center',
    mind: 'self-improvement',
    water: 'water-drop',
    sleep: 'bedtime',
    book: 'menu-book',
    laptop: 'laptop-mac',
    clean: 'cleaning-services',
    food: 'restaurant',
  };
  return aliases[icon] ?? (icon as keyof typeof MaterialIcons.glyphMap);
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
    minHeight: 96,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    marginBottom: spacing.section,
  },
  heroCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    color: colors.onSurface,
    fontSize: fontSizes.title,
    fontWeight: fontWeights.bold,
  },
  subtitle: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.body,
    lineHeight: 22,
  },
  feedbackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.section,
  },
  errorBorder: {
    borderColor: 'rgba(255,180,171,0.28)',
  },
  successBorder: {
    borderColor: 'rgba(78,222,163,0.3)',
  },
  feedbackText: {
    flex: 1,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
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
  sectionHeader: {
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
  list: {
    gap: spacing.md,
    marginBottom: spacing.section,
  },
  categoryCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  categoryIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryBody: {
    flex: 1,
    gap: spacing.xs,
  },
  categoryName: {
    color: colors.onSurface,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
  },
  categoryMeta: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.semibold,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  smallButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerHigh,
  },
  emptyCard: {
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.section,
  },
  emptyTitle: {
    color: colors.onSurface,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
  },
  emptyMessage: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    lineHeight: 19,
    textAlign: 'center',
  },
  defaultGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.section,
  },
  defaultChip: {
    minHeight: 32,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceContainerHigh,
  },
  defaultDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  defaultText: {
    color: colors.onSurfaceVariant,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.bold,
  },
  createButton: {
    marginBottom: spacing.section,
  },
});
