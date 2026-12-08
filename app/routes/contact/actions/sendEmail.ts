import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { CHECK_CONTACT_FIELDS_SCHEMA } from "~/constants";
import { hooddb } from "~/constants.server";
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
import { resolveDirection } from "~/utils/getDirection";
import { recaptchaField } from "~/utils/validation";
import { strictPhoneField } from "~/utils/validation.server";

const DEFAULT_SERVICE = {
  rtl: "قانون الخدمات العامة",
  ltr: "General Legal Services",
};

const CONTACT_RATE_LIMIT = 10,
  RATE_LIMIT_WINDOW_MS = 60_000;

export async function action({ request }: ActionFunctionArgs) {
  if (isPayloadTooLarge(request)) return payloadTooLargeResponse();

  const rateLimit = submissionRateLimiter.consume(
    `contact:${getClientIp(request)}`,
    CONTACT_RATE_LIMIT,
    RATE_LIMIT_WINDOW_MS,
  );
  if (!rateLimit.allowed) return rateLimitedResponse(rateLimit.retryAfterSeconds);

  const formData = await request.formData(),
    payload = {
      ...identityFromFormData(formData),
      subject: formData.get("subject"),
      message: formData.get("message"),
      recaptchaToken: formData.get("recaptchaToken"),
    },
    result = CHECK_CONTACT_FIELDS_SCHEMA.extend({
      phone: strictPhoneField,
      recaptchaToken: recaptchaField,
    }).safeParse(payload);

  if (!result.success) return validationFailure(result.error);

  const { firstName, lastName, email, phone, subject: s, message, recaptchaToken } = result.data,
    verification = await verifyRecaptchaDetailed(recaptchaToken, "contact_form");

  if (!verification.ok) {
    return recaptchaFailureResponse(verification.reason);
  }

  const msgDir = resolveDirection(message),
    isRTL = msgDir === "rtl",
    textAlign = isRTL ? "right" : "left",
    [service, serviceError] = await hooddb.getService(isRTL ? "ar" : "en", s),
    subject = !serviceError && service?.label ? service.label : DEFAULT_SERVICE[msgDir];

  const emailMessage = {
    subject: `${isRTL ? "استشارة جديدة" : "New Consultation"}: ${subject}`,
    sender: {
      name: `${isRTL ? "استشارة من" : "Consultation from"} ${firstName} ${lastName}`,
      email: process.env.SENDER_EMAIL as string,
    },
    to: [
      {
        email: process.env.OFFICE_RECEIVER_EMAIL as string,
        name: "Office",
      },
    ],
    htmlContent: `
      <div dir="${msgDir}" style="font-family: 'Segoe UI', Tahoma, Geneva, sans-serif; line-height: 1.6; color: #333; text-align: ${textAlign}; max-width: 600px; margin: auto; border: 1px solid #eee; border-radius: 15px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
        <div style="background: #1a1a1a; padding: 25px; text-align: center; border-bottom: 4px solid #d4af37;">
          <h2 style="color: #d4af37; margin: 0;">${isRTL ? "تفاصيل الاستشارة الواردة" : "New Consultation Details"}</h2>
        </div>
        <div style="padding: 30px; background: #ffffff;">
          <p><strong>${isRTL ? "اسم العميل" : "Client Name"}:</strong> ${escapeHtml(firstName)} ${escapeHtml(lastName)}</p>
          <p><strong>${isRTL ? "البريد الإلكتروني" : "Email"}:</strong> ${escapeHtml(email)}</p>
          <p><strong>${isRTL ? "رقم الهاتف" : "Phone"}:</strong> <span dir="ltr">${escapeHtml(phone)}</span></p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #d4af37; font-weight: bold; font-size: 1.1em;">${isRTL ? "الموضوع" : "Subject"}: ${escapeHtml(subject)}</p>
          <div style="background: #f9f9f9; padding: 20px; border-radius: 10px; border-${textAlign}: 5px solid #d4af37; white-space: pre-wrap; font-size: 15px;">
            ${escapeHtml(message)}
          </div>
        </div>
        <div style="background: #f4f4f4; padding: 15px; text-align: center; font-size: 11px; color: #888; border-top: 1px solid #eee;">
          ${isRTL ? "تم الإرسال من الموقع الرسمي" : "Sent from the Official Website"} | ${new Date().toLocaleString(isRTL ? "ar-QA" : "en-US")}
        </div>
      </div>
    `,
  };

  const emailResult = await sendEmailDetailed(emailMessage);

  return emailResult.ok ? data({ status: "success" }) : emailFailureResponse(emailResult.reason);
}
