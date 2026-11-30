import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import z from "zod";
import { CHECK_JOB_APPLICATION_SCHEMA } from "~/constants";
import {
  identityFromFormData,
  sendEmail,
  validationFailure,
  verifyRecaptcha,
} from "~/services/submission.server";
import { recaptchaField } from "~/utils/validation";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData(),
    payload = {
      ...identityFromFormData(formData),
      job: formData.get("job"),
      resume: formData.get("resume"),
      coverLetter: formData.get("coverLetter"),
      recaptchaToken: formData.get("recaptchaToken"),
    },
    result = CHECK_JOB_APPLICATION_SCHEMA.extend({
      job: z.string().min(1, { message: "job_required" }),
      recaptchaToken: recaptchaField,
    }).safeParse(payload);

  if (!result.success) return validationFailure(result.error);

  const { firstName, lastName, email, phone, job, resume, coverLetter, recaptchaToken } =
      result.data,
    isHuman = await verifyRecaptcha(recaptchaToken);

  if (!isHuman) {
    return data({ status: "bot_detected", message: "Security check failed" }, { status: 403 });
  }

  const formattedCoverLetter = coverLetter
    ? coverLetter
        .split("\n")
        .map(
          (para) =>
            `<p style="text-align: justify; text-align-last: center; margin-bottom: 15px;">${para}</p>`,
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
          <p><strong>الاسم:</strong> ${firstName} ${lastName}</p>
          <p><strong>البريد الإلكتروني:</strong> ${email}</p>
          <p><strong>رقم الهاتف:</strong> <span dir="ltr">${phone}</span></p>
          <p><strong>الوظيفة المستهدفة:</strong> ${job}</p>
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

  return (await sendEmail(emailMessage))
    ? data({ status: "success" })
    : data({ status: "server_error" }, { status: 500 });
}
