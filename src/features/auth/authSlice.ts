// src/features/auth/authSlice.ts
// Thêm dispatch(resetHabits()) khi logout để clear habits khỏi store

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { changePassword, getProfile, loginUser, registerUser, updateProfile } from '../../services/authApi';
import type {
  AuthResponseData,
  ChangePasswordPayload,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from '../../services/authApi';
import type { User } from '../../types/user';

interface AuthState {
  isLoggedIn: boolean;
  hasSeenOnboarding: boolean;
  isLoading: boolean;
  error: string | null;
  user: User | null;
  accessToken: string | null;
  tokenType: string | null;
  profileStatus: 'idle' | 'loading' | 'failed';
  updateProfileStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  changePasswordStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  settingsError: string | null;
  settingsMessage: string | null;
}

const initialState: AuthState = {
  isLoggedIn: false,
  hasSeenOnboarding: false,
  isLoading: false,
  error: null,
  user: null,
  accessToken: null,
  tokenType: null,
  profileStatus: 'idle',
  updateProfileStatus: 'idle',
  changePasswordStatus: 'idle',
  settingsError: null,
  settingsMessage: null,
};

export const login = createAsyncThunk<AuthResponseData, LoginPayload, { rejectValue: string }>(
  'auth/login',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await loginUser(payload);
      return response.data;
    } catch (error) {
      return rejectWithValue(getAuthErrorMessage(error));
    }
  },
);

export const register = createAsyncThunk<AuthResponseData, RegisterPayload, { rejectValue: string }>(
  'auth/register',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await registerUser(payload);
      return response.data;
    } catch (error) {
      return rejectWithValue(getAuthErrorMessage(error));
    }
  },
);

export const fetchProfile = createAsyncThunk<
  User,
  void,
  { state: { auth: AuthState }; rejectValue: string }
>(
  'auth/me',
  async (_, { getState, rejectWithValue }) => {
    const { accessToken, tokenType } = getState().auth;

    if (!accessToken) {
      return rejectWithValue('Missing access token.');
    }

    try {
      const response = await getProfile(accessToken, tokenType ?? 'Bearer');
      return response.data;
    } catch (error) {
      return rejectWithValue(getAuthErrorMessage(error));
    }
  },
);

export const saveProfile = createAsyncThunk<
  User,
  UpdateProfilePayload,
  { state: { auth: AuthState }; rejectValue: string }
>(
  'auth/updateMe',
  async (payload, { getState, rejectWithValue }) => {
    const { accessToken, tokenType } = getState().auth;
    if (!accessToken) return rejectWithValue('Missing access token.');

    try {
      const response = await updateProfile(accessToken, payload, tokenType ?? 'Bearer');
      return response.data;
    } catch (error) {
      return rejectWithValue(getAuthErrorMessage(error));
    }
  },
);

export const submitChangePassword = createAsyncThunk<
  string,
  ChangePasswordPayload,
  { state: { auth: AuthState }; rejectValue: string }
>(
  'auth/changePassword',
  async (payload, { getState, rejectWithValue }) => {
    const { accessToken, tokenType } = getState().auth;
    if (!accessToken) return rejectWithValue('Missing access token.');

    try {
      const response = await changePassword(accessToken, payload, tokenType ?? 'Bearer');
      const data = response.data;
      if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') {
        return data.message;
      }
      return 'Password changed successfully.';
    } catch (error) {
      return rejectWithValue(getAuthErrorMessage(error));
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.isLoggedIn = false;
      state.user = null;
      state.accessToken = null;
      state.tokenType = null;
      state.error = null;
      state.profileStatus = 'idle';
      state.updateProfileStatus = 'idle';
      state.changePasswordStatus = 'idle';
      state.settingsError = null;
      state.settingsMessage = null;
      // NOTE: habits sẽ được reset riêng bằng resetHabits action
      // Gọi cả hai action ở nơi dispatch logout:
      //   dispatch(logout());
      //   dispatch(resetHabits());
    },

    completeOnboarding: (state) => {
      state.hasSeenOnboarding = true;
    },

    clearAuthError: (state) => {
      state.error = null;
      state.settingsError = null;
      state.settingsMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, setAuthPending)
      .addCase(register.pending, setAuthPending)
      .addCase(login.fulfilled, (state, action) => {
        setAuthenticatedState(state, action.payload);
      })
      .addCase(register.fulfilled, (state, action) => {
        setAuthenticatedState(state, action.payload);
      })
      .addCase(fetchProfile.pending, (state) => {
        state.profileStatus = 'loading';
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.profileStatus = 'idle';
        state.user = action.payload;
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.profileStatus = 'failed';
        state.error = action.payload ?? 'Could not load profile.';
      })
      .addCase(saveProfile.pending, (state) => {
        state.updateProfileStatus = 'loading';
        state.settingsError = null;
        state.settingsMessage = null;
      })
      .addCase(saveProfile.fulfilled, (state, action) => {
        state.updateProfileStatus = 'succeeded';
        state.user = action.payload;
        state.settingsMessage = 'Profile updated.';
      })
      .addCase(saveProfile.rejected, (state, action) => {
        state.updateProfileStatus = 'failed';
        state.settingsError = action.payload ?? 'Could not update profile.';
      })
      .addCase(submitChangePassword.pending, (state) => {
        state.changePasswordStatus = 'loading';
        state.settingsError = null;
        state.settingsMessage = null;
      })
      .addCase(submitChangePassword.fulfilled, (state, action) => {
        state.changePasswordStatus = 'succeeded';
        state.settingsMessage = action.payload;
      })
      .addCase(submitChangePassword.rejected, (state, action) => {
        state.changePasswordStatus = 'failed';
        state.settingsError = action.payload ?? 'Could not change password.';
      })
      .addCase(login.rejected, (state, action) => {
        setAuthRejected(state, action.payload);
      })
      .addCase(register.rejected, (state, action) => {
        setAuthRejected(state, action.payload);
      });
  },
});

function setAuthPending(state: AuthState) {
  state.isLoading = true;
  state.error = null;
}

function setAuthenticatedState(state: AuthState, data: AuthResponseData) {
  state.isLoading = false;
  state.error = null;
  state.isLoggedIn = true;
  state.user = data.user;
  state.accessToken = data.accessToken;
  state.tokenType = data.tokenType;
  state.profileStatus = 'idle';
}

function setAuthRejected(state: AuthState, message?: string) {
  state.isLoading = false;
  state.error = message ?? 'Authentication failed. Please try again.';
}

function getAuthErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }
  return 'Authentication failed. Please try again.';
}

export const { logout, completeOnboarding, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
