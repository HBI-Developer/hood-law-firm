import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

export const recaptchaField = z.string().min(1, { message: "recaptcha_required" });

/** Shared field rules for both contact and job-application forms. */
export const nameField = z
  .string()
  .min(1, { message: "field_required" })
  .min(2, { message: "too_short_name" })
  .max(256, { message: "too_long_name" });

export const emailField = z
  .string()
  .min(1, { message: "field_required" })
  .and(z.email({ message: "invalid_email" }));

export const phoneField = z.preprocess(
  (val) => (val === undefined ? "" : val),
  z
    .string()
    .min(1, { message: "field_required" })
    .refine((val) => val && isValidPhoneNumber(val), {
      message: "invalid_phone",
    }),
);
