import { BrevoClient } from "@getbrevo/brevo";
import { data } from "react-router";
import { z } from "zod";

type EmailMessage = Parameters<BrevoClient["transactionalEmails"]["sendTransacEmail"]>[0];

/** Fields collected by both forms. */
export function identityFromFormData(formData: FormData) {
  return {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
  };
}

/** Shared 400 response with per-field error codes for both form actions. */
export function validationFailure(error: z.ZodError) {
  return data(
    { errors: z.flattenError(error).fieldErrors, status: "validation_failed" },
    { status: 400 },
  );
}

/**
 * Returns false for bots or verification failures. A missing secret keeps the
 * original behaviour: log the misconfiguration and let the submission through.
 * Network/API failures fail closed so a broken verifier cannot open the form.
 */
export async function verifyRecaptcha(token: FormDataEntryValue | null): Promise<boolean> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    console.error("Critical: RECAPTCHA_SECRET_KEY is missing in .env");
    return true;
  }

  try {
    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `secret=${secret}&response=${token}`,
    });
    const result = await response.json();
    return Boolean(result.success) && Number(result.score) >= 0.5;
  } catch (error) {
    console.error("reCAPTCHA API Error:", error);
    return false;
  }
}

/** Send one transactional email; returns false on missing key or API failure. */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return false;

  const brevo = new BrevoClient({ apiKey });
  try {
    await brevo.transactionalEmails.sendTransacEmail(message);
    return true;
  } catch (error) {
    console.error("Brevo API Connection Error:", error);
    return false;
  }
}
