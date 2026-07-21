import type { Category } from './category';
import type { GoalType, RepeatConfig, RepeatType } from './habit';

export type TemplateDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface CelebrityHabitTemplateItem {
  id: string;
  templateId: string;
  name: string;
  description?: string | null;
  goalType: GoalType;
  goalValue?: number | null;
  goalUnit?: string | null;
  repeatType: RepeatType;
  repeatConfig?: RepeatConfig | null;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface CelebrityHabitTemplate {
  id: string;
  celebrityName: string;
  title: string;
  description?: string | null;
  categoryId?: string | null;
  difficulty: TemplateDifficulty;
  estimatedMinutes?: number | null;
  isPublic?: boolean;
  isFeatured?: boolean;
  createdBy?: string | null;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
  category?: Category | null;
  items?: CelebrityHabitTemplateItem[];
  _count?: {
    importedByUsers?: number;
  };
}

export interface ImportedTemplateHabit {
  id: string;
  name: string;
}

export interface ImportTemplateResult {
  templateId: string;
  importedCount: number;
  habits: ImportedTemplateHabit[];
}
