import type { ActionFunctionArgs } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sendEmail, verifyRecaptcha } from "~/services/submission.server";
import { action } from "./sendApplication";

vi.mock("~/services/submission.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("~/services/submission.server")>()),
  verifyRecaptcha: vi.fn(),
  sendEmail: vi.fn(),
}));

const mockedVerifyRecaptcha = vi.mocked(verifyRecaptcha);
const mockedSendEmail = vi.mocked(sendEmail);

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

  return { request: { formData: async () => formData } } as unknown as ActionFunctionArgs;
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
});

describe("careers application action", () => {
  it("rejects invalid applications before verification", async () => {
    mockedVerifyRecaptcha.mockResolvedValue(true);

    const result = resultOf(await action(args({ job: "" })));

    expect(result.data.status).toBe("validation_failed");
    expect(result.init?.status).toBe(400);
    expect(result.data.errors?.job).toContain("job_required");
    expect(mockedVerifyRecaptcha).not.toHaveBeenCalled();
  });

  it("rejects bots with 403", async () => {
    mockedVerifyRecaptcha.mockResolvedValue(false);

    const result = resultOf(await action(args()));

    expect(result.data).toMatchObject({ status: "bot_detected", message: "Security check failed" });
    expect(result.init?.status).toBe(403);
    expect(mockedSendEmail).not.toHaveBeenCalled();
  });

  it("formats cover-letter lines and attaches a base64 resume", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    const resume = new File(["%PDF-"], "cv.pdf", { type: "application/pdf" });
    mockedVerifyRecaptcha.mockResolvedValue(true);
    mockedSendEmail.mockResolvedValue(true);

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
    mockedVerifyRecaptcha.mockResolvedValue(true);
    mockedSendEmail.mockResolvedValue(true);

    await action(args({ coverLetter: "" }));

    const message = sentMessage();
    expect(message.htmlContent).toContain("لم يتم تقديم خطاب توصية.");
    expect(message.attachment).toBeUndefined();
  });

  it("reports a server error when the email cannot be sent", async () => {
    vi.stubEnv("SENDER_EMAIL", "sender@example.com");
    vi.stubEnv("OFFICE_RECEIVER_EMAIL", "office@example.com");
    mockedVerifyRecaptcha.mockResolvedValue(true);
    mockedSendEmail.mockResolvedValue(false);

    const result = resultOf(await action(args()));

    expect(result.data).toEqual({ status: "server_error" });
    expect(result.init?.status).toBe(500);
  });
});
