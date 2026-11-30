import { createSlice } from "@reduxjs/toolkit";
import { DEFAULT_LANGUAGE } from "~/constants";

interface LanguageState {
  locale: Locale;
}

const initialState: LanguageState = { locale: DEFAULT_LANGUAGE },
  languageSlice = createSlice({
    name: "language",
    initialState,
    reducers: {
      setLanguage: (state, { payload }: { payload: Locale }) => {
        state.locale = payload;
      },
    },
  });

export const { setLanguage } = languageSlice.actions;
export default languageSlice.reducer;
