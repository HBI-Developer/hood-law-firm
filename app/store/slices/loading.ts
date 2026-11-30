import { createSlice } from "@reduxjs/toolkit";

interface LoadingState {
  loading: boolean;
}

const initialState: LoadingState = { loading: true },
  LoadingSlice = createSlice({
    name: "loading",
    initialState,
    reducers: {
      isLoading: (state) => {
        state.loading = true;
      },
      isLoaded: (state) => {
        state.loading = false;
      },
    },
  });

export const { isLoading, isLoaded } = LoadingSlice.actions;
export default LoadingSlice.reducer;
