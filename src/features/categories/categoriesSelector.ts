import type { RootState } from '../../state/store';

export const selectCategories = (state: RootState) => state.categories.items;
export const selectCategoriesListStatus = (state: RootState) => state.categories.listStatus;
export const selectCategoriesMutationStatus = (state: RootState) => state.categories.mutationStatus;
export const selectMutatingCategoryId = (state: RootState) => state.categories.mutatingCategoryId;
export const selectCategoriesError = (state: RootState) => state.categories.error;
export const selectCategoriesMessage = (state: RootState) => state.categories.message;
