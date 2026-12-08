import type { ActionFunctionArgs } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { submissionRateLimiter } from "~/services/rateLimit.server";
import { sendEmailDetailed, verifyRecaptchaDetailed } from "~/services/submission.server";
import { action } from "./sendApplication";

vi.mock("~/services/submission.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("~/services/submission.server")>()),
  verifyRecaptchaDetailed: vi.fn(),
  sendEmailDetailed: vi.fn(),
}));

const mockedVerifyRecaptcha = vi.mocked(verifyRecaptchaDetailed);
const mockedSendEmail = vi.mocked(sendEmailDetailed);

function args(overrides: Record<string, unknown> = {}) {
  const formData = new FormData();
  const values = {
    firstName: "Ahmed",
    lastName: "Hassan",
    email: "ahmed@example.com",
    phone: "+14155552671",
    job: "Lawyer",
    coverLetter: "First line\nSecond line",
    recaptchaToken: "token",
    ...overrides,
  };

  for (const [key, value] of Object.entries(values)) {
    if (typeof value === "string") formData.set(key, value);
    else if (typeof value === "object" && value !== null && (value as File) instanceof File)
      formData.set(key, value as File);
  }

  return {
    request: {
      formData: async () => formData,
      headers: new Headers({ "x-forwarded-for": "203.0.113.10" }),
    },
  } as unknown as ActionFunctionArgs;
}

function resultOf(result: unknown) {
  return result as {
    data: { status: string; errors?: Record<string, string[]> };
    init?: { status?: number };
  };
}

function sentMessage() {
  return mockedSendEmail.mock.calls[0]?.[0] as {
    subject: string;
    htmlContent: string;
    attachment?: Array<{ content: string; name: string }>;
    sender: { email: string };
    to: Array<{ email: string }>;
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  submissionRateLimiter.reset();
});

describe("careers application action", () => {
  it("rejects invalid applications before verification", async () => {
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });

    const result = resultOf(await action(args({ job: "" })));

    expect(result.data.status).toBe("validation_failed");
    expect(result.init?.status).toBe(400);
    expect(result.data.errors?.job).toContain("job_required");
    expect(mockedVerifyRecaptcha).not.toHaveBeenCalled();
  });

  it("rejects bots with 403", async () => {
    mockedVerifyRecaptcha.mockResolvedValue({ ok: false, reason: "bot" });

    const result = resultOf(await action(args()));

    expect(result.data).toMatchObject({
      status: "bot_detected",
      code: "security_check_failed",
      message: "Security check failed",
    });
    expect(result.init?.status).toBe(403);
    expect(mockedSendEmail).not.toHaveBeenCalled();
  });

  it("formats cover-letter lines and attaches a base64 resume", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    const resume = new File(["%PDF-"], "cv.pdf", { type: "application/pdf" });
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });
    mockedSendEmail.mockResolvedValue({ ok: true });

    const result = resultOf(await action(args({ resume })));
    const message = sentMessage();
    const encoded = Buffer.from(await resume.arrayBuffer()).toString("base64");

    expect(result.data).toEqual({ status: "success" });
    expect(message.subject).toBe("طلب توظيف جديد: Lawyer");
    expect(message.htmlContent).toContain(
      '<p style="text-align: justify; text-align-last: center; margin-bottom: 15px;">First line</p>',
    );
    expect(message.htmlContent).toContain(
      '<p style="text-align: justify; text-align-last: center; margin-bottom: 15px;">Second line</p>',
    );
    expect(message.htmlContent).not.toContain("Stryker was here!");
    expect(message.attachment).toEqual([{ content: encoded, name: "cv.pdf" }]);
    expect(message.sender).toEqual({
      name: "موقع هود بن عادل للمحاماة - طلب توظيف",
      email: "sender@example.com",
    });
    expect(message.to).toEqual([{ email: "office@example.com", name: "إدارة الموارد البشرية" }]);
  });

  it("uses the Arabic default when no cover letter is supplied", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });
    mockedSendEmail.mockResolvedValue({ ok: true });

    await action(args({ coverLetter: "" }));

    const message = sentMessage();
    expect(message.htmlContent).toContain("لم يتم تقديم خطاب توصية.");
    expect(message.attachment).toBeUndefined();
  });

  it("reports a classified email error when the email cannot be sent", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });
    mockedSendEmail.mockResolvedValue({ ok: false, reason: "unavailable" });

    const result = resultOf(await action(args()));

    expect(result.data).toEqual({
      status: "email_error",
      code: "email_unavailable",
      message: "Email delivery failed",
    });
    expect(result.init?.status).toBe(503);
  });

  it("rejects a resume whose bytes are not a PDF despite its MIME type", async () => {
    const resume = new File(["not-a-pdf"], "cv.pdf", { type: "application/pdf" });

    const result = resultOf(await action(args({ resume })));

    expect(result.data).toEqual({
      errors: { resume: ["invalid_file_type"] },
      status: "validation_failed",
    });
    expect(result.init?.status).toBe(400);
    expect(mockedSendEmail).not.toHaveBeenCalled();
  });

  it("escapes HTML in the cover letter and verifies with the job action", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });
    mockedSendEmail.mockResolvedValue({ ok: true });

    const result = resultOf(
      await action(args({ coverLetter: "<script>alert(1)</script>\nSecond line" })),
    );
    const message = sentMessage();

    expect(result.data).toEqual({ status: "success" });
    expect(mockedVerifyRecaptcha).toHaveBeenCalledWith("token", "job_application");
    expect(message.htmlContent).not.toContain("<script>alert(1)</script>");
    expect(message.htmlContent).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(message.htmlContent).toContain(">Second line</p>");
  });

  it("rate limits repeated submissions from one IP", async () => {
    for (let i = 0; i < 10; i++) {
      submissionRateLimiter.consume("careers:203.0.113.10", 10, 60_000);
    }

    const result = resultOf(await action(args()));

    expect(result.data).toMatchObject({ status: "rate_limited" });
    expect(result.init?.status).toBe(429);
    expect(mockedSendEmail).not.toHaveBeenCalled();
  });

  it("rejects oversized bodies before reading the form", async () => {
    const oversized = args();
    (oversized.request as unknown as { headers: Headers }).headers = new Headers({
      "content-length": String(6 * 1024 * 1024 + 1),
      "x-forwarded-for": "203.0.113.10",
    });

    const result = resultOf(await action(oversized));

    expect(result.data).toMatchObject({ status: "payload_too_large" });
    expect(result.init?.status).toBe(413);
    expect(mockedSendEmail).not.toHaveBeenCalled();
  });
});
