import { createSlice } from "@reduxjs/toolkit";

interface LoadingState {
  loading: boolean;
  /** Bumped on every isLoading() so a loading cycle can restart while already loading. */
  generation: number;
}

const initialState: LoadingState = { loading: true, generation: 0 },
  LoadingSlice = createSlice({
    name: "loading",
    initialState,
    reducers: {
      isLoading: (state) => {
        state.loading = true;
        state.generation += 1;
      },
      isLoaded: (state) => {
        state.loading = false;
      },
    },
  });

export const { isLoading, isLoaded } = LoadingSlice.actions;
export default LoadingSlice.reducer;
