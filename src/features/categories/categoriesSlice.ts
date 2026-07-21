import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  deleteCategory,
  getCategories,
  updateCategory,
} from '../../services/categoriesApi';
import type { UpdateCategoryPayload } from '../../services/categoriesApi';
import type { Category } from '../../types/category';
import type { RootState } from '../../state/store';

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface CategoriesState {
  items: Category[];
  listStatus: RequestStatus;
  mutationStatus: RequestStatus;
  mutatingCategoryId: string | null;
  error: string | null;
  message: string | null;
}

const initialState: CategoriesState = {
  items: [],
  listStatus: 'idle',
  mutationStatus: 'idle',
  mutatingCategoryId: null,
  error: null,
  message: null,
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export const fetchCategories = createAsyncThunk<
  Category[],
  void,
  { state: RootState; rejectValue: string }
>('categories/fetchAll', async (_, { getState, rejectWithValue }) => {
  const { accessToken, tokenType } = getState().auth;
  if (!accessToken) return rejectWithValue('Not authenticated.');

  try {
    const response = await getCategories(accessToken, tokenType ?? 'Bearer');
    return response.data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to load categories.'));
  }
});

export const editCategory = createAsyncThunk<
  Category,
  { categoryId: string; payload: UpdateCategoryPayload },
  { state: RootState; rejectValue: string }
>('categories/edit', async ({ categoryId, payload }, { getState, rejectWithValue }) => {
  const { accessToken, tokenType } = getState().auth;
  if (!accessToken) return rejectWithValue('Not authenticated.');

  try {
    const response = await updateCategory(accessToken, categoryId, payload, tokenType ?? 'Bearer');
    return response.data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to update category.'));
  }
});

export const removeCategory = createAsyncThunk<
  Category,
  string,
  { state: RootState; rejectValue: string }
>('categories/remove', async (categoryId, { getState, rejectWithValue }) => {
  const { accessToken, tokenType } = getState().auth;
  if (!accessToken) return rejectWithValue('Not authenticated.');

  try {
    const response = await deleteCategory(accessToken, categoryId, tokenType ?? 'Bearer');
    return response.data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to delete category.'));
  }
});

const categoriesSlice = createSlice({
  name: 'categories',
  initialState,
  reducers: {
    resetCategories: () => initialState,
    clearCategoriesFeedback(state) {
      state.error = null;
      state.message = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.pending, (state) => {
        state.listStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.listStatus = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.error = action.payload ?? 'Something went wrong.';
      })
      .addCase(editCategory.pending, (state, action) => {
        state.mutationStatus = 'loading';
        state.mutatingCategoryId = action.meta.arg.categoryId;
        state.error = null;
        state.message = null;
      })
      .addCase(editCategory.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        state.mutatingCategoryId = null;
        state.items = state.items.map((item) => (
          item.id === action.payload.id ? action.payload : item
        ));
        state.message = 'Category updated.';
      })
      .addCase(editCategory.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.mutatingCategoryId = null;
        state.error = action.payload ?? 'Something went wrong.';
      })
      .addCase(removeCategory.pending, (state, action) => {
        state.mutationStatus = 'loading';
        state.mutatingCategoryId = action.meta.arg;
        state.error = null;
        state.message = null;
      })
      .addCase(removeCategory.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        state.mutatingCategoryId = null;
        state.items = state.items.filter((item) => item.id !== action.payload.id);
        state.message = 'Category deleted.';
      })
      .addCase(removeCategory.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.mutatingCategoryId = null;
        state.error = action.payload ?? 'Something went wrong.';
      });
  },
});

export const { clearCategoriesFeedback, resetCategories } = categoriesSlice.actions;
export default categoriesSlice.reducer;
