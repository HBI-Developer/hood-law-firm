import { BrevoClient } from "@getbrevo/brevo";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  emailFailureResponse,
  identityFromFormData,
  isPayloadTooLarge,
  MAX_SUBMISSION_BODY_BYTES,
  payloadTooLargeResponse,
  rateLimitedResponse,
  recaptchaFailureResponse,
  sendEmail,
  sendEmailDetailed,
  validationFailure,
  verifyRecaptcha,
  verifyRecaptchaDetailed,
} from "./submission.server";

const { sendTransacEmail } = vi.hoisted(() => ({ sendTransacEmail: vi.fn() }));

vi.mock("@getbrevo/brevo", () => ({
  BrevoClient: vi.fn(() => ({ transactionalEmails: { sendTransacEmail } })),
}));

function BrevoClientMock() {
  return { transactionalEmails: { sendTransacEmail } } as unknown as BrevoClient;
}

beforeEach(() => {
  vi.mocked(BrevoClient).mockImplementation(BrevoClientMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("identityFromFormData", () => {
  it("reads the shared identity fields", () => {
    const formData = new FormData();
    formData.set("firstName", "Ahmed");
    formData.set("lastName", "Hassan");
    formData.set("email", "ahmed@example.com");
    formData.set("phone", "+14155552671");

    expect(identityFromFormData(formData)).toEqual({
      firstName: "Ahmed",
      lastName: "Hassan",
      email: "ahmed@example.com",
      phone: "+14155552671",
    });
  });
});

describe("validationFailure", () => {
  it("exposes field errors keyed by field name, not the zod tree shape", () => {
    const result = z
      .object({ firstName: z.string().min(3, "too_short_name") })
      .safeParse({ firstName: "a" });

    expect(result.success).toBe(false);
    if (result.success) return;

    const response = validationFailure(result.error);

    expect(response.init?.status).toBe(400);
    expect(response.data).toMatchObject({
      status: "validation_failed",
      errors: { firstName: ["too_short_name"] },
    });
    expect(response.data).not.toHaveProperty("errors.properties");
  });
});

describe("verifyRecaptcha", () => {
  it("lets the submission through when the secret is missing", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await verifyRecaptcha("token")).toBe(true);
    expect(consoleError).toHaveBeenCalledWith("Critical: RECAPTCHA_SECRET_KEY is missing in .env");
  });

  it("accepts a successful, high-score verification", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ success: true, score: 0.9 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await verifyRecaptcha("token")).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: expect.any(URLSearchParams),
      signal: expect.any(AbortSignal),
    });
    const body = fetchMock.mock.calls[0]?.[1].body as URLSearchParams;
    expect(body.get("secret")).toBe("secret");
    expect(body.get("response")).toBe("token");
  });

  it("sends an empty response value for a null token", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ success: true, score: 0.9 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await verifyRecaptcha(null)).toBe(true);
    const body = fetchMock.mock.calls[0]?.[1].body as URLSearchParams;
    expect(body.get("response")).toBe("");
  });

  it("rejects low scores and unsuccessful responses", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    fetchMock.mockResolvedValueOnce({ json: async () => ({ success: true, score: 0.4 }) });
    expect(await verifyRecaptcha("low")).toBe(false);

    fetchMock.mockResolvedValueOnce({ json: async () => ({ success: true, score: 0.5 }) });
    expect(await verifyRecaptcha("boundary")).toBe(true);

    fetchMock.mockResolvedValueOnce({ json: async () => ({ success: false, score: 0.9 }) });
    expect(await verifyRecaptcha("bot")).toBe(false);
  });

  it("fails closed in production when the secret is missing", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "");
    vi.stubEnv("NODE_ENV", "production");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await verifyRecaptcha("token")).toBe(false);
    expect(consoleError).toHaveBeenCalledWith("Critical: RECAPTCHA_SECRET_KEY is missing in .env");
  });

  it("accepts tokens minted for the expected action", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ success: true, score: 0.9, action: "contact_form" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await verifyRecaptcha("token", "contact_form")).toBe(true);
  });

  it("rejects tokens minted for a different action and encodes special characters", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ success: true, score: 0.9, action: "other_action" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await verifyRecaptcha("tok&en=1", "contact_form")).toBe(false);
    const body = fetchMock.mock.calls[0]?.[1].body as URLSearchParams;
    expect(body.get("response")).toBe("tok&en=1");
  });

  it("fails closed when the verifier cannot be reached", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await verifyRecaptcha("token")).toBe(false);
    expect(consoleError).toHaveBeenCalledWith("reCAPTCHA API Error:", expect.any(Error));
  });
});

describe("verifyRecaptchaDetailed", () => {
  it("classifies low scores as bot, not outage", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ json: async () => ({ success: true, score: 0.1 }) }),
    );

    expect(await verifyRecaptchaDetailed("token")).toEqual({ ok: false, reason: "bot" });
  });

  it("classifies network failure as unavailable", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await verifyRecaptchaDetailed("token")).toEqual({ ok: false, reason: "unavailable" });
  });

  it("classifies a rejected secret as misconfigured", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "bad-secret");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: async () => ({ success: false, "error-codes": ["invalid-input-secret"] }),
      }),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await verifyRecaptchaDetailed("token")).toEqual({
      ok: false,
      reason: "misconfigured",
    });
  });

  it.each([500, 199])("classifies siteverify HTTP %i as unavailable", async (status) => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ status, json: async () => ({ success: true, score: 0.9 }) }),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await verifyRecaptchaDetailed("token")).toEqual({ ok: false, reason: "unavailable" });
  });

  it("proceeds when the verifier response carries no HTTP status", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ json: async () => ({ success: true, score: 0.9 }) }),
    );

    expect(await verifyRecaptchaDetailed("token")).toEqual({ ok: true });
  });

  it("classifies a missing secret in production as misconfigured", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "");
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await verifyRecaptchaDetailed("token")).toEqual({
      ok: false,
      reason: "misconfigured",
    });
  });

  it("builds bot vs unavailable responses", () => {
    const bot = recaptchaFailureResponse("bot");
    expect(bot.init?.status).toBe(403);
    expect(bot.data).toMatchObject({ status: "bot_detected", code: "security_check_failed" });

    const unavailable = recaptchaFailureResponse("unavailable");
    expect(unavailable.init?.status).toBe(503);
    expect(unavailable.data).toMatchObject({
      status: "verification_unavailable",
      code: "security_check_unavailable",
    });
  });
});

describe("sendEmailDetailed", () => {
  function brevoError(statusCode: number) {
    return Object.assign(new Error(`Brevo ${statusCode}`), { statusCode });
  }

  it("classifies a missing key as not_configured without calling Brevo", async () => {
    vi.stubEnv("BREVO_API_KEY", "");
    vi.mocked(BrevoClient).mockClear();
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await sendEmailDetailed({ subject: "test" })).toEqual({
      ok: false,
      reason: "not_configured",
    });
    expect(BrevoClient).not.toHaveBeenCalledWith({ apiKey: "api-key" });
  });

  it.each([
    [brevoError(401), "auth_failed"],
    [brevoError(403), "auth_failed"],
    [brevoError(429), "rate_limited"],
    [brevoError(400), "sender_rejected"],
    [brevoError(422), "sender_rejected"],
    [brevoError(500), "delivery_failed"],
    [new Error("Brevo sendTransacEmail timed out after 10000ms"), "timeout"],
    [new TypeError("fetch failed"), "unavailable"],
    [new Error("boom"), "delivery_failed"],
    ["network failure", "unavailable"],
    [null, "delivery_failed"],
  ] as const)("classifies Brevo failure %s as %s", async (error, reason) => {
    vi.stubEnv("BREVO_API_KEY", "api-key");
    sendTransacEmail.mockRejectedValue(error);
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await sendEmailDetailed({ subject: "test" })).toEqual({ ok: false, reason });
  });

  it("maps reasons to status and stable client codes", () => {
    expect(emailFailureResponse("auth_failed").init?.status).toBe(503);
    expect(emailFailureResponse("auth_failed").data).toMatchObject({
      status: "email_error",
      code: "email_auth_failed",
    });
    expect(emailFailureResponse("timeout").data).toMatchObject({ code: "email_unavailable" });
    expect(emailFailureResponse("sender_rejected").init?.status).toBe(502);
    expect(emailFailureResponse("sender_rejected").data).toMatchObject({
      code: "email_rejected",
    });
  });
});

describe("payload guards", () => {
  function requestWithLength(length?: string) {
    const headers = new Headers();
    if (length !== undefined) headers.set("content-length", length);
    return { headers } as Request;
  }

  it("detects oversized bodies from Content-Length", () => {
    expect(MAX_SUBMISSION_BODY_BYTES).toBe(6_291_456);
    expect(isPayloadTooLarge(requestWithLength())).toBe(false);
    expect(isPayloadTooLarge(requestWithLength("not-a-number"))).toBe(false);
    expect(isPayloadTooLarge(requestWithLength(String(MAX_SUBMISSION_BODY_BYTES - 1)))).toBe(false);
    expect(isPayloadTooLarge(requestWithLength(String(MAX_SUBMISSION_BODY_BYTES)))).toBe(false);
    expect(isPayloadTooLarge(requestWithLength(String(MAX_SUBMISSION_BODY_BYTES + 1)))).toBe(true);
    expect(isPayloadTooLarge({} as Request)).toBe(false);
  });

  it("builds 413 and 429 responses", () => {
    const tooLarge = payloadTooLargeResponse();
    expect(tooLarge.init?.status).toBe(413);
    expect(tooLarge.data).toEqual({
      status: "payload_too_large",
      message: "Request body too large",
    });

    const limited = rateLimitedResponse(30);
    expect(limited.init?.status).toBe(429);
    expect(limited.data).toEqual({
      status: "rate_limited",
      message: "Too many requests",
      retryAfterSeconds: 30,
    });
    expect(limited.init?.headers).toMatchObject({ "Retry-After": "30" });

    const limitedNoRetry = rateLimitedResponse();
    expect(limitedNoRetry.init?.headers).toEqual({});
  });
});

describe("sendEmail", () => {
  it("returns false without an API key", async () => {
    vi.stubEnv("BREVO_API_KEY", "");

    expect(await sendEmail({ subject: "test" })).toBe(false);
    expect(BrevoClient).not.toHaveBeenCalled();
  });

  it("sends the message and returns true", async () => {
    vi.stubEnv("BREVO_API_KEY", "api-key");
    sendTransacEmail.mockResolvedValue({});

    const message = { subject: "test" };
    expect(await sendEmail(message)).toBe(true);
    expect(BrevoClient).toHaveBeenCalledWith({ apiKey: "api-key" });
    expect(sendTransacEmail).toHaveBeenCalledWith(message);
  });

  it("returns false when Brevo throws", async () => {
    vi.stubEnv("BREVO_API_KEY", "api-key");
    sendTransacEmail.mockRejectedValue(new Error("boom"));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await sendEmail({ subject: "test" })).toBe(false);
    expect(consoleError).toHaveBeenCalledWith("Brevo API Connection Error:", expect.any(Error));
  });

  it("times out a hung Brevo call instead of waiting forever", async () => {
    vi.useFakeTimers();
    vi.stubEnv("BREVO_API_KEY", "api-key");
    sendTransacEmail.mockImplementation(() => new Promise(() => {}));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    const pending = sendEmail({ subject: "test" });
    await vi.advanceTimersByTimeAsync(10_000);

    await expect(pending).resolves.toBe(false);
    expect(consoleError).toHaveBeenCalledWith(
      "Brevo API Connection Error:",
      new Error("Brevo sendTransacEmail timed out after 10000ms"),
    );
    vi.useRealTimers();
  });
});
