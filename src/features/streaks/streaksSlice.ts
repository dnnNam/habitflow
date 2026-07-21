import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getHabitStreak, getStreaks } from '../../services/streaksApi';
import type { Streak } from '../../types/streak';
import type { RootState } from '../../state/store';

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface StreaksState {
  items: Streak[];
  byHabitId: Record<string, Streak | null>;
  listStatus: RequestStatus;
  detailStatus: RequestStatus;
  error: string | null;
}

const initialState: StreaksState = {
  items: [],
  byHabitId: {},
  listStatus: 'idle',
  detailStatus: 'idle',
  error: null,
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export const fetchStreaks = createAsyncThunk<
  Streak[],
  void,
  { state: RootState; rejectValue: string }
>('streaks/fetchAll', async (_, { getState, rejectWithValue }) => {
  const { accessToken, tokenType } = getState().auth;
  if (!accessToken) return rejectWithValue('Not authenticated.');

  try {
    const response = await getStreaks(accessToken, tokenType ?? 'Bearer');
    return response.data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to load streaks.'));
  }
});

export const fetchHabitStreak = createAsyncThunk<
  { habitId: string; streak: Streak | null },
  string,
  { state: RootState; rejectValue: string }
>('streaks/fetchHabit', async (habitId, { getState, rejectWithValue }) => {
  const { accessToken, tokenType } = getState().auth;
  if (!accessToken) return rejectWithValue('Not authenticated.');

  try {
    const response = await getHabitStreak(accessToken, habitId, tokenType ?? 'Bearer');
    return { habitId, streak: response.data };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to load habit streak.'));
  }
});

const streaksSlice = createSlice({
  name: 'streaks',
  initialState,
  reducers: {
    resetStreaks: () => initialState,
    clearStreaksError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStreaks.pending, (state) => {
        state.listStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchStreaks.fulfilled, (state, action) => {
        state.listStatus = 'succeeded';
        state.items = action.payload;
        for (const streak of action.payload) {
          state.byHabitId[streak.habitId] = streak;
        }
      })
      .addCase(fetchStreaks.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.error = action.payload ?? 'Something went wrong.';
      })
      .addCase(fetchHabitStreak.pending, (state) => {
        state.detailStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchHabitStreak.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded';
        state.byHabitId[action.payload.habitId] = action.payload.streak;
      })
      .addCase(fetchHabitStreak.rejected, (state, action) => {
        state.detailStatus = 'failed';
        state.error = action.payload ?? 'Something went wrong.';
      });
  },
});

export const { clearStreaksError, resetStreaks } = streaksSlice.actions;
export default streaksSlice.reducer;
