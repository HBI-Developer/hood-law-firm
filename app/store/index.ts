import { configureStore } from "@reduxjs/toolkit";
import languageSlice from "./slices/language";
import loadingSlice from "./slices/loading";

/** Fresh store per render/request so SSR never shares state across visitors. */
export function makeStore() {
  // Stryker disable next-line ObjectLiteral: configureStore throws at runtime without reducer options
  return configureStore({
    reducer: {
      language: languageSlice,
      loading: loadingSlice,
    },
  });
}

export const store = makeStore();

export type RootState = ReturnType<typeof store.getState>;
export type AppStore = ReturnType<typeof makeStore>;
