import type { ActionFunctionArgs } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hooddb } from "~/constants.server";
import { sendEmail, verifyRecaptcha } from "~/services/submission.server";
import { action } from "./sendEmail";

vi.mock("~/services/submission.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("~/services/submission.server")>()),
  verifyRecaptcha: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock("~/constants.server", () => ({
  hooddb: { getService: vi.fn() },
}));

const mockedVerifyRecaptcha = vi.mocked(verifyRecaptcha);
const mockedSendEmail = vi.mocked(sendEmail);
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

  return { request: { formData: async () => formData } } as unknown as ActionFunctionArgs;
}

function resultOf(result: unknown) {
  return result as {
    data: { status: string; errors?: Record<string, string[]> };
    init?: { status?: number };
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("contact action", () => {
  it("rejects invalid submissions before verification", async () => {
    mockedVerifyRecaptcha.mockResolvedValue(true);

    const result = resultOf(await action(args({ email: "bad" })));

    expect(result.data.status).toBe("validation_failed");
    expect(result.init?.status).toBe(400);
    expect(result.data.errors).toHaveProperty("email");
    expect(mockedVerifyRecaptcha).not.toHaveBeenCalled();
  });

  it("requires a recaptcha token", async () => {
    mockedVerifyRecaptcha.mockResolvedValue(true);

    const result = resultOf(await action(args({ recaptchaToken: "" })));

    expect(result.data.status).toBe("validation_failed");
    expect(result.data.errors).toHaveProperty("recaptchaToken");
    expect(mockedVerifyRecaptcha).not.toHaveBeenCalled();
  });

  it("rejects bots with 403 and sends no email", async () => {
    mockedVerifyRecaptcha.mockResolvedValue(false);

    const result = resultOf(await action(args()));

    expect(result.data).toMatchObject({ status: "bot_detected", message: "Security check failed" });
    expect(result.init?.status).toBe(403);
    expect(mockedSendEmail).not.toHaveBeenCalled();
  });

  it("builds an LTR consultation using the fallback service", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue(true);
    mockedGetService.mockResolvedValue([undefined, false]);
    mockedSendEmail.mockResolvedValue(true);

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
    mockedVerifyRecaptcha.mockResolvedValue(true);
    mockedGetService.mockResolvedValue([{ label: "خدمات قانونية" } as never, false]);
    mockedSendEmail.mockResolvedValue(true);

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
    mockedVerifyRecaptcha.mockResolvedValue(true);
    mockedGetService.mockResolvedValue([undefined, true]);
    mockedSendEmail.mockResolvedValue(true);

    const result = resultOf(await action(args({ message: "أحتاج إلى استشارة قانونية عاجلة" })));

    expect(result.data).toEqual({ status: "success" });
    const message = mockedSendEmail.mock.calls[0]?.[0] as { subject: string };
    expect(message.subject).toBe("استشارة جديدة: قانون الخدمات العامة");
  });

  it("reports a server error when the email cannot be sent", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue(true);
    mockedGetService.mockResolvedValue([undefined, false]);
    mockedSendEmail.mockResolvedValue(false);

    const result = resultOf(await action(args()));

    expect(result.data).toEqual({ status: "server_error" });
    expect(result.init?.status).toBe(500);
  });
});
