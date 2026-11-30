import { BrevoClient } from "@getbrevo/brevo";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  identityFromFormData,
  sendEmail,
  validationFailure,
  verifyRecaptcha,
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
      body: "secret=secret&response=token",
    });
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

  it("fails closed when the verifier cannot be reached", async () => {
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await verifyRecaptcha("token")).toBe(false);
    expect(consoleError).toHaveBeenCalledWith("reCAPTCHA API Error:", expect.any(Error));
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
});
