import type { ActionFunctionArgs } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hooddb } from "~/constants.server";
import { submissionRateLimiter } from "~/services/rateLimit.server";
import { sendEmailDetailed, verifyRecaptchaDetailed } from "~/services/submission.server";
import { action } from "./sendEmail";

vi.mock("~/services/submission.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("~/services/submission.server")>()),
  verifyRecaptchaDetailed: vi.fn(),
  sendEmailDetailed: vi.fn(),
}));

vi.mock("~/constants.server", () => ({
  hooddb: { getService: vi.fn() },
}));

const mockedVerifyRecaptcha = vi.mocked(verifyRecaptchaDetailed);
const mockedSendEmail = vi.mocked(sendEmailDetailed);
const mockedGetService = vi.mocked(hooddb.getService);

function args(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  const values = {
    firstName: "Ahmed",
    lastName: "Hassan",
    email: "ahmed@example.com",
    phone: "+14155552671",
    subject: "Legal advice",
    message: "Please help with my case.",
    recaptchaToken: "token",
    ...overrides,
  };

  for (const [key, value] of Object.entries(values)) formData.set(key, value);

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

afterEach(() => {
  vi.unstubAllEnvs();
  submissionRateLimiter.reset();
});

describe("contact action", () => {
  it("rejects invalid submissions before verification", async () => {
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });

    const result = resultOf(await action(args({ email: "bad" })));

    expect(result.data.status).toBe("validation_failed");
    expect(result.init?.status).toBe(400);
    expect(result.data.errors).toHaveProperty("email");
    expect(mockedVerifyRecaptcha).not.toHaveBeenCalled();
  });

  it("requires a recaptcha token", async () => {
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });

    const result = resultOf(await action(args({ recaptchaToken: "" })));

    expect(result.data.status).toBe("validation_failed");
    expect(result.data.errors).toHaveProperty("recaptchaToken");
    expect(mockedVerifyRecaptcha).not.toHaveBeenCalled();
  });

  it("rejects bots with 403 and sends no email", async () => {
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

  it("builds an LTR consultation using the fallback service", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });
    mockedGetService.mockResolvedValue([undefined, false]);
    mockedSendEmail.mockResolvedValue({ ok: true });

    const result = resultOf(await action(args()));
    const message = mockedSendEmail.mock.calls[0]?.[0] as {
      subject: string;
      htmlContent: string;
      sender: { name: string; email: string };
      to: Array<{ email: string; name: string }>;
    };

    expect(result.data).toEqual({ status: "success" });
    expect(result.init?.status).toBeUndefined();
    expect(message.subject).toBe("New Consultation: General Legal Services");
    expect(message.htmlContent).toContain('dir="ltr"');
    expect(message.htmlContent).toContain("New Consultation Details");
    expect(message.htmlContent).toContain("text-align: left");
    for (const label of [
      "Client Name",
      "Email",
      "Phone",
      "Subject",
      "Sent from the Official Website",
    ]) {
      expect(message.htmlContent).toContain(label);
    }
    expect(message.htmlContent).not.toContain("Stryker was here!");
    expect(message.sender).toEqual({
      name: "Consultation from Ahmed Hassan",
      email: "sender@example.com",
    });
    expect(message.to).toEqual([{ email: "office@example.com", name: "Office" }]);
    expect(mockedGetService).toHaveBeenCalledWith("en", "Legal advice");
  });

  it("uses the database service label for Arabic messages", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });
    mockedGetService.mockResolvedValue([{ label: "خدمات قانونية" } as never, false]);
    mockedSendEmail.mockResolvedValue({ ok: true });

    const result = resultOf(await action(args({ message: "أحتاج إلى استشارة قانونية" })));
    const message = mockedSendEmail.mock.calls[0]?.[0] as {
      subject: string;
      htmlContent: string;
      sender: { name: string; email: string };
      to: Array<{ email: string; name: string }>;
    };

    expect(result.data).toEqual({ status: "success" });
    expect(mockedGetService).toHaveBeenCalledWith("ar", "Legal advice");
    expect(message.subject).toBe("استشارة جديدة: خدمات قانونية");
    expect(message.htmlContent).toContain('dir="rtl"');
    expect(message.htmlContent).toContain("text-align: right");
    for (const label of [
      "تفاصيل الاستشارة الواردة",
      "اسم العميل",
      "البريد الإلكتروني",
      "رقم الهاتف",
      "الموضوع",
      "تم الإرسال من الموقع الرسمي",
    ]) {
      expect(message.htmlContent).toContain(label);
    }
    expect(message.sender.name).toBe("استشارة من Ahmed Hassan");
    expect(message.to).toEqual([{ email: "office@example.com", name: "Office" }]);
  });

  it("falls back to the default RTL service when the lookup fails", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });
    mockedGetService.mockResolvedValue([undefined, true]);
    mockedSendEmail.mockResolvedValue({ ok: true });

    const result = resultOf(await action(args({ message: "أحتاج إلى استشارة قانونية عاجلة" })));

    expect(result.data).toEqual({ status: "success" });
    const message = mockedSendEmail.mock.calls[0]?.[0] as { subject: string };
    expect(message.subject).toBe("استشارة جديدة: قانون الخدمات العامة");
  });

  it("reports a classified email error when the email cannot be sent", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });
    mockedGetService.mockResolvedValue([undefined, false]);
    mockedSendEmail.mockResolvedValue({ ok: false, reason: "unavailable" });

    const result = resultOf(await action(args()));

    expect(result.data).toEqual({
      status: "email_error",
      code: "email_unavailable",
      message: "Email delivery failed",
    });
    expect(result.init?.status).toBe(503);
  });

  it("reports verification unavailability distinctly from bots", async () => {
    mockedVerifyRecaptcha.mockResolvedValue({ ok: false, reason: "unavailable" });

    const result = resultOf(await action(args()));

    expect(result.data).toMatchObject({
      status: "verification_unavailable",
      code: "security_check_unavailable",
    });
    expect(result.init?.status).toBe(503);
    expect(mockedSendEmail).not.toHaveBeenCalled();
  });

  it("escapes HTML in user-supplied email content", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue({ ok: true });
    mockedGetService.mockResolvedValue([undefined, false]);
    mockedSendEmail.mockResolvedValue({ ok: true });

    const result = resultOf(
      await action(
        args({
          firstName: "Ahmed <script>alert(1)</script>",
          message: "<img src=x onerror=alert(1)> Please help with my case.",
        }),
      ),
    );
    const message = mockedSendEmail.mock.calls[0]?.[0] as { htmlContent: string };

    expect(result.data).toEqual({ status: "success" });
    expect(mockedVerifyRecaptcha).toHaveBeenCalledWith("token", "contact_form");
    expect(message.htmlContent).not.toContain("<script>alert(1)</script>");
    expect(message.htmlContent).not.toContain("<img src=x onerror=alert(1)>");
    expect(message.htmlContent).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(message.htmlContent).toContain("&lt;img src=x onerror=alert(1)&gt;");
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
    expect(mockedVerifyRecaptcha).not.toHaveBeenCalled();
  });

  it("rate limits repeated submissions from one IP", async () => {
    for (let i = 0; i < 10; i++) {
      submissionRateLimiter.consume("contact:203.0.113.10", 10, 60_000);
    }

    const result = resultOf(await action(args()));

    expect(result.data).toMatchObject({ status: "rate_limited" });
    expect(result.init?.status).toBe(429);
    expect(mockedVerifyRecaptcha).not.toHaveBeenCalled();
  });
});
