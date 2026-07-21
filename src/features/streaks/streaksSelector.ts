import type { RootState } from '../../state/store';

export const selectStreaks = (state: RootState) => state.streaks.items;
export const selectStreakByHabitId = (habitId: string) => (
  state: RootState,
) => state.streaks.byHabitId[habitId] ?? null;
export const selectStreaksListStatus = (state: RootState) => state.streaks.listStatus;
export const selectStreakDetailStatus = (state: RootState) => state.streaks.detailStatus;
export const selectStreaksError = (state: RootState) => state.streaks.error;
