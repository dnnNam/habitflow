import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  getAdminLogs,
  getAdminStatistics,
  getAdminUserDetail,
  getAdminUsers,
  updateAdminUserStatus,
} from '../../services/adminApi';
import type {
  AdminLog,
  AdminLogsPayload,
  AdminStatistics,
  AdminUser,
  AdminUsersPayload,
} from '../../types/admin';
import type { AdminListParams, AdminLogsParams } from '../../services/adminApi';
import type { RootState } from '../../state/store';
import { isAdminRole } from '../../utils/admin';

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface AdminState {
  users: AdminUser[];
  usersTotal: number;
  usersPage: number;
  usersLimit: number;
  usersSearch: string;
  statistics: AdminStatistics | null;
  logs: AdminLog[];
  logsTotal: number;
  logsPage: number;
  logsLimit: number;
  selectedUser: AdminUser | null;
  usersStatus: RequestStatus;
  statisticsStatus: RequestStatus;
  logsStatus: RequestStatus;
  selectedUserStatus: RequestStatus;
  statusUpdateId: string | null;
  error: string | null;
}

const DEFAULT_USERS_LIMIT = 10;
const DEFAULT_LOGS_LIMIT = 10;

const initialState: AdminState = {
  users: [],
  usersTotal: 0,
  usersPage: 1,
  usersLimit: DEFAULT_USERS_LIMIT,
  usersSearch: '',
  statistics: null,
  logs: [],
  logsTotal: 0,
  logsPage: 1,
  logsLimit: DEFAULT_LOGS_LIMIT,
  selectedUser: null,
  usersStatus: 'idle',
  statisticsStatus: 'idle',
  logsStatus: 'idle',
  selectedUserStatus: 'idle',
  statusUpdateId: null,
  error: null,
};

function getAdminCredentials(state: RootState) {
  const { accessToken, tokenType, user } = state.auth;

  if (!accessToken) {
    throw new Error('Not authenticated.');
  }

  if (!isAdminRole(user?.role)) {
    throw new Error('Admin access is required.');
  }

  return {
    accessToken,
    tokenType: tokenType ?? 'Bearer',
  };
}

function normalizeUsers(payload: AdminUser[] | AdminUsersPayload) {
  if (Array.isArray(payload)) {
    return {
      users: payload,
      total: payload.length,
    };
  }

  const users = payload.users ?? payload.items ?? [];

  return {
    users,
    total: payload.total ?? users.length,
    page: payload.page,
    limit: payload.limit,
  };
}

function normalizeLogs(payload: AdminLog[] | AdminLogsPayload) {
  if (Array.isArray(payload)) {
    return {
      logs: payload,
      total: payload.length,
    };
  }

  const logs = payload.logs ?? payload.items ?? [];

  return {
    logs,
    total: payload.total ?? logs.length,
    page: payload.page,
    limit: payload.limit,
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export const fetchAdminUsers = createAsyncThunk<
  { users: AdminUser[]; total: number; page: number; limit: number; search: string },
  AdminListParams | undefined,
  { state: RootState; rejectValue: string }
>('admin/fetchUsers', async (params, { getState, rejectWithValue }) => {
  const state = getState();
  const page = params?.page ?? state.admin.usersPage;
  const limit = params?.limit ?? state.admin.usersLimit;
  const search = params?.search ?? state.admin.usersSearch;

  try {
    const { accessToken, tokenType } = getAdminCredentials(state);
    const response = await getAdminUsers(
      accessToken,
      { page, limit, search: search || undefined },
      tokenType,
    );
    const payload = normalizeUsers(response.data);
    return {
      users: payload.users,
      total: payload.total,
      page: payload.page ?? page,
      limit: payload.limit ?? limit,
      search,
    };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to load users.'));
  }
});

export const fetchAdminStatistics = createAsyncThunk<
  AdminStatistics,
  void,
  { state: RootState; rejectValue: string }
>('admin/fetchStatistics', async (_, { getState, rejectWithValue }) => {
  try {
    const { accessToken, tokenType } = getAdminCredentials(getState());
    const response = await getAdminStatistics(accessToken, tokenType);
    return response.data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to load admin statistics.'));
  }
});

export const fetchAdminUserDetail = createAsyncThunk<
  AdminUser,
  string,
  { state: RootState; rejectValue: string }
>('admin/fetchUserDetail', async (userId, { getState, rejectWithValue }) => {
  try {
    const { accessToken, tokenType } = getAdminCredentials(getState());
    const response = await getAdminUserDetail(accessToken, userId, tokenType);
    return response.data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to load user detail.'));
  }
});

export const fetchAdminLogs = createAsyncThunk<
  { logs: AdminLog[]; total: number; page: number; limit: number },
  AdminLogsParams | undefined,
  { state: RootState; rejectValue: string }
>('admin/fetchLogs', async (params, { getState, rejectWithValue }) => {
  const state = getState();
  const page = params?.page ?? state.admin.logsPage;
  const limit = params?.limit ?? state.admin.logsLimit;

  try {
    const { accessToken, tokenType } = getAdminCredentials(state);
    const response = await getAdminLogs(accessToken, { page, limit }, tokenType);
    const payload = normalizeLogs(response.data);
    return {
      logs: payload.logs,
      total: payload.total,
      page: payload.page ?? page,
      limit: payload.limit ?? limit,
    };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to load admin logs.'));
  }
});

export const setAdminUserActive = createAsyncThunk<
  AdminUser,
  { userId: string; isActive: boolean },
  { state: RootState; rejectValue: string }
>('admin/setUserActive', async ({ userId, isActive }, { getState, rejectWithValue }) => {
  const state = getState();

  if (state.auth.user?.id === userId) {
    return rejectWithValue('ADM_BR06: Admins cannot lock their own account.');
  }

  try {
    const { accessToken, tokenType } = getAdminCredentials(state);
    const response = await updateAdminUserStatus(accessToken, userId, { isActive }, tokenType);
    return response.data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Failed to update user status.'));
  }
});

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    resetAdmin: () => initialState,
    clearAdminError(state) {
      state.error = null;
    },
    clearSelectedAdminUser(state) {
      state.selectedUser = null;
      state.selectedUserStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminUsers.pending, (state) => {
        state.usersStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchAdminUsers.fulfilled, (state, action) => {
        state.usersStatus = 'succeeded';
        state.users = action.payload.users;
        state.usersTotal = action.payload.total;
        state.usersPage = action.payload.page;
        state.usersLimit = action.payload.limit;
        state.usersSearch = action.payload.search;
      })
      .addCase(fetchAdminUsers.rejected, (state, action) => {
        state.usersStatus = 'failed';
        state.error = action.payload ?? 'Something went wrong.';
      })
      .addCase(fetchAdminStatistics.pending, (state) => {
        state.statisticsStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchAdminStatistics.fulfilled, (state, action) => {
        state.statisticsStatus = 'succeeded';
        state.statistics = action.payload;
      })
      .addCase(fetchAdminStatistics.rejected, (state, action) => {
        state.statisticsStatus = 'failed';
        state.error = action.payload ?? 'Something went wrong.';
      })
      .addCase(fetchAdminUserDetail.pending, (state) => {
        state.selectedUserStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchAdminUserDetail.fulfilled, (state, action) => {
        state.selectedUserStatus = 'succeeded';
        state.selectedUser = action.payload;
      })
      .addCase(fetchAdminUserDetail.rejected, (state, action) => {
        state.selectedUserStatus = 'failed';
        state.error = action.payload ?? 'Something went wrong.';
      })
      .addCase(fetchAdminLogs.pending, (state) => {
        state.logsStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchAdminLogs.fulfilled, (state, action) => {
        state.logsStatus = 'succeeded';
        state.logs = action.payload.logs;
        state.logsTotal = action.payload.total;
        state.logsPage = action.payload.page;
        state.logsLimit = action.payload.limit;
      })
      .addCase(fetchAdminLogs.rejected, (state, action) => {
        state.logsStatus = 'failed';
        state.error = action.payload ?? 'Something went wrong.';
      })
      .addCase(setAdminUserActive.pending, (state, action) => {
        state.statusUpdateId = action.meta.arg.userId;
        state.error = null;
      })
      .addCase(setAdminUserActive.fulfilled, (state, action) => {
        state.statusUpdateId = null;
        state.users = state.users.map((user) => (
          user.id === action.payload.id ? action.payload : user
        ));
        if (state.selectedUser?.id === action.payload.id) {
          state.selectedUser = action.payload;
        }
      })
      .addCase(setAdminUserActive.rejected, (state, action) => {
        state.statusUpdateId = null;
        state.error = action.payload ?? 'Something went wrong.';
      });
  },
});

export const { clearAdminError, clearSelectedAdminUser, resetAdmin } = adminSlice.actions;
export default adminSlice.reducer;
