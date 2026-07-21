import type { RootState } from '../../state/store';

export const selectAdminUsers = (state: RootState) => state.admin.users;
export const selectAdminUsersTotal = (state: RootState) => state.admin.usersTotal;
export const selectAdminUsersPage = (state: RootState) => state.admin.usersPage;
export const selectAdminUsersLimit = (state: RootState) => state.admin.usersLimit;
export const selectAdminUsersSearch = (state: RootState) => state.admin.usersSearch;
export const selectAdminStatistics = (state: RootState) => state.admin.statistics;
export const selectAdminLogs = (state: RootState) => state.admin.logs;
export const selectAdminLogsTotal = (state: RootState) => state.admin.logsTotal;
export const selectAdminLogsPage = (state: RootState) => state.admin.logsPage;
export const selectAdminLogsLimit = (state: RootState) => state.admin.logsLimit;
export const selectSelectedAdminUser = (state: RootState) => state.admin.selectedUser;
export const selectAdminUsersStatus = (state: RootState) => state.admin.usersStatus;
export const selectAdminStatisticsStatus = (state: RootState) => state.admin.statisticsStatus;
export const selectAdminLogsStatus = (state: RootState) => state.admin.logsStatus;
export const selectSelectedAdminUserStatus = (state: RootState) => state.admin.selectedUserStatus;
export const selectAdminStatusUpdateId = (state: RootState) => state.admin.statusUpdateId;
export const selectAdminError = (state: RootState) => state.admin.error;
