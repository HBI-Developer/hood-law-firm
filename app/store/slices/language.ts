import { createSlice } from "@reduxjs/toolkit";
import { DEFAULT_LANGUAGE } from "~/constants";

interface LanguageState {
  locale: Locale;
}

const initialState: LanguageState = { locale: DEFAULT_LANGUAGE },
  // Stryker disable next-line ObjectLiteral: createSlice throws at import when the options object is empty
  languageSlice = createSlice({
    // Stryker disable next-line StringLiteral: createSlice requires a non-empty name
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
