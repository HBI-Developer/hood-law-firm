import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

/**
 * Server-side strict phone rule (libphonenumber). Server actions use this in
 * place of the client format-only `phoneField` so invalid-but-well-formed
 * numbers are still rejected with the same `invalid_phone` field error.
 */
export const strictPhoneField = z.preprocess(
  (val) => (val === undefined ? "" : val),
  z
    .string()
    .min(1, { message: "field_required" })
    .refine((val) => val && isValidPhoneNumber(val), {
      message: "invalid_phone",
    }),
);
