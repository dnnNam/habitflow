import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  getTemplateDetail,
  getTemplates,
  importTemplate,
} from '../../services/templatesApi';
import type { TemplateListParams } from '../../services/templatesApi';
import type {
  CelebrityHabitTemplate,
  ImportTemplateResult,
  TemplateDifficulty,
} from '../../types/template';
import type { RootState } from '../../state/store';

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface TemplatesState {
  items: CelebrityHabitTemplate[];
  selectedTemplate: CelebrityHabitTemplate | null;
  filters: {
    difficulty?: TemplateDifficulty;
    featured?: boolean;
  };
  listStatus: RequestStatus;
  detailStatus: RequestStatus;
  importStatus: RequestStatus;
  importingTemplateId: string | null;
  importedResult: ImportTemplateResult | null;
  error: string | null;
  importError: string | null;
}

const initialState: TemplatesState = {
  items: [],
  selectedTemplate: null,
  filters: {},
  listStatus: 'idle',
  detailStatus: 'idle',
  importStatus: 'idle',
  importingTemplateId: null,
  importedResult: null,
  error: null,
  importError: null,
};

function getCredentials(state: RootState) {
  const { accessToken, tokenType } = state.auth;

  if (!accessToken) {
    throw new Error('Not authenticated.');
  }

  return {
    accessToken,
    tokenType: tokenType ?? 'Bearer',
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export const fetchTemplates = createAsyncThunk<
  { templates: CelebrityHabitTemplate[]; filters: TemplateListParams },
  TemplateListParams | undefined,
  { state: RootState; rejectValue: string }
>('templates/fetchAll', async (params, { getState, rejectWithValue }) => {
  const filters = params ?? getState().templates.filters;

  try {
    const { accessToken, tokenType } = getCredentials(getState());
    const response = await getTemplates(accessToken, filters, tokenType);
    return {
      templates: response.data,
      filters,
    };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to load templates.'));
  }
});

export const fetchTemplateDetail = createAsyncThunk<
  CelebrityHabitTemplate,
  string,
  { state: RootState; rejectValue: string }
>('templates/fetchDetail', async (templateId, { getState, rejectWithValue }) => {
  try {
    const { accessToken, tokenType } = getCredentials(getState());
    const response = await getTemplateDetail(accessToken, templateId, tokenType);
    return response.data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to load template detail.'));
  }
});

export const importTemplateById = createAsyncThunk<
  ImportTemplateResult,
  string,
  { state: RootState; rejectValue: string }
>('templates/import', async (templateId, { getState, rejectWithValue }) => {
  try {
    const { accessToken, tokenType } = getCredentials(getState());
    const response = await importTemplate(accessToken, templateId, tokenType);
    return response.data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to import template.'));
  }
});

const templatesSlice = createSlice({
  name: 'templates',
  initialState,
  reducers: {
    resetTemplates: () => initialState,
    clearTemplateError(state) {
      state.error = null;
      state.importError = null;
    },
    clearSelectedTemplate(state) {
      state.selectedTemplate = null;
      state.detailStatus = 'idle';
    },
    clearImportedResult(state) {
      state.importedResult = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTemplates.pending, (state) => {
        state.listStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchTemplates.fulfilled, (state, action) => {
        state.listStatus = 'succeeded';
        state.items = action.payload.templates;
        state.filters = action.payload.filters;
      })
      .addCase(fetchTemplates.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.error = action.payload ?? 'Something went wrong.';
      })
      .addCase(fetchTemplateDetail.pending, (state) => {
        state.detailStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchTemplateDetail.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded';
        state.selectedTemplate = action.payload;
      })
      .addCase(fetchTemplateDetail.rejected, (state, action) => {
        state.detailStatus = 'failed';
        state.error = action.payload ?? 'Something went wrong.';
      })
      .addCase(importTemplateById.pending, (state, action) => {
        state.importStatus = 'loading';
        state.importingTemplateId = action.meta.arg;
        state.importError = null;
        state.importedResult = null;
      })
      .addCase(importTemplateById.fulfilled, (state, action) => {
        state.importStatus = 'succeeded';
        state.importingTemplateId = null;
        state.importedResult = action.payload;
      })
      .addCase(importTemplateById.rejected, (state, action) => {
        state.importStatus = 'failed';
        state.importingTemplateId = null;
        state.importError = action.payload ?? 'Something went wrong.';
      });
  },
});

export const {
  clearImportedResult,
  clearSelectedTemplate,
  clearTemplateError,
  resetTemplates,
} = templatesSlice.actions;
export default templatesSlice.reducer;
