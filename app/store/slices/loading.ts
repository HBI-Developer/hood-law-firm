import { createSlice } from "@reduxjs/toolkit";

interface LoadingState {
  loading: boolean;
  /** Bumped on every isLoading() so a loading cycle can restart while already loading. */
  generation: number;
  /**
   * True between a NavLink/language-switch click and React Router confirming
   * the navigation (loading state or pathname change). While pending, the
   * hide timer in ImagesLoadMonitor must not fire: NavLink waits out the
   * fade-in before calling navigate(), so without this flag the timer armed
   * at click time would hide the overlay mid-transition and the router's own
   * isLoading() would immediately show it again (visible flicker).
   */
  pendingNavigation: boolean;
}

const initialState: LoadingState = { loading: true, generation: 0, pendingNavigation: false },
  // Stryker disable next-line ObjectLiteral: createSlice throws at import when the options object is empty
  LoadingSlice = createSlice({
    // Stryker disable next-line StringLiteral: createSlice requires a non-empty name
    name: "loading",
    initialState,
    reducers: {
      isLoading: (state) => {
        state.loading = true;
        state.generation += 1;
        // A router-confirmed load supersedes any click-pending navigation.
        state.pendingNavigation = false;
      },
      isLoaded: (state) => {
        state.loading = false;
        state.pendingNavigation = false;
      },
      markPendingNavigation: (state) => {
        state.loading = true;
        state.pendingNavigation = true;
        state.generation += 1;
      },
      clearPendingNavigation: (state) => {
        state.pendingNavigation = false;
      },
    },
  });

export const { clearPendingNavigation, isLoaded, isLoading, markPendingNavigation } =
  LoadingSlice.actions;
export default LoadingSlice.reducer;
