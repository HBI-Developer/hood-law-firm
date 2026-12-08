import { BrevoClient } from "@getbrevo/brevo";
import { data } from "react-router";
import { z } from "zod";
import { fetchWithTimeout, withTimeout } from "./http.server";

type EmailMessage = Parameters<BrevoClient["transactionalEmails"]["sendTransacEmail"]>[0];

/** Hard cap on either form's request body (the resume alone may be 5 MB). */
export const MAX_SUBMISSION_BODY_BYTES = 6 * 1024 * 1024;

const RECAPTCHA_TIMEOUT_MS = 5_000,
  BREVO_TIMEOUT_MS = 10_000;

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

/** Reject based on Content-Length before the body is buffered in memory. */
export function isPayloadTooLarge(request: Request): boolean {
  const raw = request.headers?.get("content-length");
  // Stryker disable next-line ConditionalExpression: every falsy raw also fails the finite, over-limit check below
  if (!raw) return false;

  const length = Number(raw);
  return Number.isFinite(length) && length > MAX_SUBMISSION_BODY_BYTES;
}

export function payloadTooLargeResponse() {
  return data({ status: "payload_too_large", message: "Request body too large" }, { status: 413 });
}

export function rateLimitedResponse(retryAfterSeconds = 0) {
  return data(
    { status: "rate_limited", message: "Too many requests", retryAfterSeconds },
    {
      status: 429,
      headers: retryAfterSeconds > 0 ? { "Retry-After": String(retryAfterSeconds) } : {},
    },
  );
}

export type EmailFailureReason =
  | "not_configured"
  | "auth_failed"
  | "rate_limited"
  | "sender_rejected"
  | "timeout"
  | "unavailable"
  | "delivery_failed";

/** Map a classified email failure to an HTTP status and a stable client code. */
export function emailFailureResponse(reason: EmailFailureReason) {
  const failures: Record<EmailFailureReason, { status: number; code: string }> = {
    not_configured: { status: 503, code: "email_not_configured" },
    auth_failed: { status: 503, code: "email_auth_failed" },
    rate_limited: { status: 503, code: "email_rate_limited" },
    sender_rejected: { status: 502, code: "email_rejected" },
    timeout: { status: 503, code: "email_unavailable" },
    unavailable: { status: 503, code: "email_unavailable" },
    delivery_failed: { status: 502, code: "email_delivery_failed" },
  };
  const failure = failures[reason];

  return data(
    { status: "email_error", code: failure.code, message: "Email delivery failed" },
    { status: failure.status },
  );
}

export type RecaptchaFailureReason = "bot" | "unavailable" | "misconfigured";

/** Map a classified verification failure: bots get 403, outages/misconfig 503. */
export function recaptchaFailureResponse(reason: RecaptchaFailureReason) {
  if (reason === "bot") {
    return data(
      { status: "bot_detected", code: "security_check_failed", message: "Security check failed" },
      { status: 403 },
    );
  }

  return data(
    {
      status: "verification_unavailable",
      code: "security_check_unavailable",
      message: "Security check unavailable",
    },
    { status: 503 },
  );
}

export type RecaptchaVerification = { ok: true } | { ok: false; reason: RecaptchaFailureReason };

/**
 * Classified verification so the actions can tell a likely bot (403, tell the
 * user to retry) apart from a verifier outage or server misconfiguration
 * (503, generic "try again later" — the user cannot fix either). A missing
 * secret fail-opens outside production (with a loud warning, the historical
 * behaviour) and is a misconfiguration in production. Network/API failures
 * fail closed so a broken verifier cannot open the form. When
 * expectedAction is given, the token must have been minted for it.
 */
export async function verifyRecaptchaDetailed(
  token: FormDataEntryValue | null,
  expectedAction?: string,
): Promise<RecaptchaVerification> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    console.error("Critical: RECAPTCHA_SECRET_KEY is missing in .env");
    return process.env.NODE_ENV !== "production"
      ? { ok: true }
      : { ok: false, reason: "misconfigured" };
  }

  try {
    const response = await fetchWithTimeout("https://www.google.com/recaptcha/api/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ secret, response: token == null ? "" : String(token) }),
        timeoutMs: RECAPTCHA_TIMEOUT_MS,
        retries: 2,
      }),
      status = (response as { status?: unknown }).status;

    if (typeof status === "number" && (status < 200 || status >= 300)) {
      console.error("reCAPTCHA API Error:", new Error(`siteverify responded ${status}`));
      return { ok: false, reason: "unavailable" };
    }

    const result = await response.json(),
      human =
        Boolean(result.success) &&
        Number(result.score) >= 0.5 &&
        (!expectedAction || result.action === expectedAction);

    if (human) return { ok: true };

    const errorCodes = Array.isArray(result["error-codes"]) ? result["error-codes"] : [];
    if (
      errorCodes.includes("invalid-input-secret") ||
      errorCodes.includes("missing-input-secret")
    ) {
      console.error("Critical: RECAPTCHA_SECRET_KEY was rejected by Google");
      return { ok: false, reason: "misconfigured" };
    }

    return { ok: false, reason: "bot" };
  } catch (error) {
    console.error("reCAPTCHA API Error:", error);
    return { ok: false, reason: "unavailable" };
  }
}

/** Boolean view of {@link verifyRecaptchaDetailed} kept for existing callers/tests. */
export async function verifyRecaptcha(
  token: FormDataEntryValue | null,
  expectedAction?: string,
): Promise<boolean> {
  return (await verifyRecaptchaDetailed(token, expectedAction)).ok;
}

export type SendEmailResult = { ok: true } | { ok: false; reason: EmailFailureReason };

function brevoFailureReason(error: unknown): EmailFailureReason {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes("timed out")) return "timeout";

  const statusCode =
    error !== null && typeof error === "object"
      ? ((error as { statusCode?: unknown }).statusCode ??
        (error as { status?: unknown }).status ??
        (error as { status_code?: unknown }).status_code)
      : undefined;

  if (typeof statusCode === "number") {
    if (statusCode === 401 || statusCode === 403) return "auth_failed";
    if (statusCode === 429) return "rate_limited";
    if (statusCode === 400 || statusCode === 422) return "sender_rejected";
    return "delivery_failed";
  }

  if (
    error instanceof TypeError ||
    /network|fetch failed|ECONN|ENOTFOUND|EAI_AGAIN|socket/i.test(message)
  ) {
    return "unavailable";
  }

  return "delivery_failed";
}

/**
 * Send one transactional email with the failure classified, so actions can
 * answer 503+"try later" for outages/rate limits and a support-directed
 * generic error for configuration/auth/sender problems the user cannot fix.
 * The full vendor error is logged server-side only.
 */
export async function sendEmailDetailed(message: EmailMessage): Promise<SendEmailResult> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.error("Critical: BREVO_API_KEY is missing in .env");
    return { ok: false, reason: "not_configured" };
  }

  const brevo = new BrevoClient({ apiKey });
  try {
    // The SDK call cannot be aborted; the timeout only stops us waiting on
    // it forever, so the request fails instead of holding the socket open.
    await withTimeout(
      brevo.transactionalEmails.sendTransacEmail(message),
      BREVO_TIMEOUT_MS,
      "Brevo sendTransacEmail",
    );
    return { ok: true };
  } catch (error) {
    console.error("Brevo API Connection Error:", error);
    return { ok: false, reason: brevoFailureReason(error) };
  }
}

/** Boolean view of {@link sendEmailDetailed} kept for existing callers/tests. */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  return (await sendEmailDetailed(message)).ok;
}
