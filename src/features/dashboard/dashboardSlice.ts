import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getDashboardToday } from '../../services/dashboardApi';
import type { DashboardToday } from '../../types/dashboard';
import type { RootState } from '../../state/store';

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface DashboardState {
  today: DashboardToday | null;
  todayStatus: RequestStatus;
  error: string | null;
}

const initialState: DashboardState = {
  today: null,
  todayStatus: 'idle',
  error: null,
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export const fetchDashboardToday = createAsyncThunk<
  DashboardToday,
  { date?: string } | undefined,
  { state: RootState; rejectValue: string }
>('dashboard/fetchToday', async (params, { getState, rejectWithValue }) => {
  const { accessToken, tokenType } = getState().auth;
  if (!accessToken) return rejectWithValue('Not authenticated.');

  try {
    const response = await getDashboardToday(accessToken, params, tokenType ?? 'Bearer');
    return response.data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to load today dashboard.'));
  }
});

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    resetDashboard: () => initialState,
    clearDashboardError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardToday.pending, (state) => {
        state.todayStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchDashboardToday.fulfilled, (state, action) => {
        state.todayStatus = 'succeeded';
        state.today = action.payload;
      })
      .addCase(fetchDashboardToday.rejected, (state, action) => {
        state.todayStatus = 'failed';
        state.error = action.payload ?? 'Something went wrong.';
      });
  },
});

export const { clearDashboardError, resetDashboard } = dashboardSlice.actions;
export default dashboardSlice.reducer;
