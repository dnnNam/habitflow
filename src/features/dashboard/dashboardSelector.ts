import type { RootState } from '../../state/store';

export const selectDashboardToday = (state: RootState) => state.dashboard.today;
export const selectDashboardTodayStatus = (state: RootState) => state.dashboard.todayStatus;
export const selectDashboardError = (state: RootState) => state.dashboard.error;
