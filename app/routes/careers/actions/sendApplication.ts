import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import z from "zod";
import { CHECK_JOB_APPLICATION_SCHEMA } from "~/constants";
import { getClientIp, submissionRateLimiter } from "~/services/rateLimit.server";
import {
  emailFailureResponse,
  identityFromFormData,
  isPayloadTooLarge,
  payloadTooLargeResponse,
  rateLimitedResponse,
  recaptchaFailureResponse,
  sendEmailDetailed,
  validationFailure,
  verifyRecaptchaDetailed,
} from "~/services/submission.server";
import escapeHtml from "~/utils/escapeHtml";
import { recaptchaField } from "~/utils/validation";
import { strictPhoneField } from "~/utils/validation.server";
import validateFile from "../functions/validateFile";

const CAREERS_RATE_LIMIT = 10,
  RATE_LIMIT_WINDOW_MS = 60_000;

export async function action({ request }: ActionFunctionArgs) {
  if (isPayloadTooLarge(request)) return payloadTooLargeResponse();

  const rateLimit = submissionRateLimiter.consume(
    `careers:${getClientIp(request)}`,
    CAREERS_RATE_LIMIT,
    RATE_LIMIT_WINDOW_MS,
  );
  if (!rateLimit.allowed) return rateLimitedResponse(rateLimit.retryAfterSeconds);

  const formData = await request.formData(),
    payload = {
      ...identityFromFormData(formData),
      job: formData.get("job"),
      resume: formData.get("resume"),
      coverLetter: formData.get("coverLetter"),
      recaptchaToken: formData.get("recaptchaToken"),
    },
    result = CHECK_JOB_APPLICATION_SCHEMA.extend({
      phone: strictPhoneField,
      job: z
        .string({ message: "job_required" })
        .transform((value) => value.trim())
        .pipe(
          z.string().min(1, { message: "job_required" }).max(200, { message: "invalid_value" }),
        ),
      recaptchaToken: recaptchaField,
    }).safeParse(payload);

  if (!result.success) return validationFailure(result.error);

  const { firstName, lastName, email, phone, job, resume, coverLetter, recaptchaToken } =
    result.data;

  // The MIME type is client-supplied; verify the PDF signature server-side
  // before the bytes are forwarded as an email attachment.
  if (resume instanceof File) {
    const fileError = await validateFile(resume);
    if (fileError) {
      return data(
        { errors: { resume: [fileError] }, status: "validation_failed" },
        { status: 400 },
      );
    }
  }

  const verification = await verifyRecaptchaDetailed(recaptchaToken, "job_application");

  if (!verification.ok) {
    return recaptchaFailureResponse(verification.reason);
  }

  const formattedCoverLetter = coverLetter
    ? coverLetter
        .split("\n")
        .map(
          (para) =>
            `<p style="text-align: justify; text-align-last: center; margin-bottom: 15px;">${escapeHtml(para)}</p>`,
        )
        .join("")
    : "<p>لم يتم تقديم خطاب توصية.</p>";

  const attachment =
    resume instanceof File
      ? [
          {
            content: Buffer.from(await resume.arrayBuffer()).toString("base64"),
            name: resume.name,
          },
        ]
      : undefined;

  const emailMessage = {
    subject: `طلب توظيف جديد: ${job}`,
    sender: {
      name: "موقع هود بن عادل للمحاماة - طلب توظيف",
      email: process.env.SENDER_EMAIL as string,
    },
    to: [
      {
        email: process.env.OFFICE_RECEIVER_EMAIL as string,
        name: "إدارة الموارد البشرية",
      },
    ],
    attachment,
    htmlContent: `
      <div dir="rtl" style="font-family: Arial, sans-serif; color: #1a1a1a; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; padding: 20px;">
        <h2 style="color: #1a237e; border-bottom: 2px solid #1a237e; padding-bottom: 10px; text-align: center;">طلب توظيف جديد</h2>
        
        <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #1a237e;">بيانات المتقدم:</h3>
          <p><strong>الاسم:</strong> ${escapeHtml(firstName)} ${escapeHtml(lastName)}</p>
          <p><strong>البريد الإلكتروني:</strong> ${escapeHtml(email)}</p>
          <p><strong>رقم الهاتف:</strong> <span dir="ltr">${escapeHtml(phone)}</span></p>
          <p><strong>الوظيفة المستهدفة:</strong> ${escapeHtml(job)}</p>
        </div>

        <div style="margin: 20px 0;">
          <h3 style="color: #1a237e;">خطاب التوصية:</h3>
          <div style="line-height: 1.6; color: #374151;">
            ${formattedCoverLetter}
          </div>
        </div>

        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;">
        
        <p style="font-size: 12px; color: #6b7280; text-align: center;">
          تم إرسال هذا الطلب عبر الموقع الإلكتروني لشركة هود بن عادل للمحاماة.
        </p>
      </div>
    `,
  };

  const emailResult = await sendEmailDetailed(emailMessage);

  return emailResult.ok ? data({ status: "success" }) : emailFailureResponse(emailResult.reason);
}
