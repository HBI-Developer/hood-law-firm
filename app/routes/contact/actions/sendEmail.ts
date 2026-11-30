import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { CHECK_CONTACT_FIELDS_SCHEMA } from "~/constants";
import { hooddb } from "~/constants.server";
import {
  identityFromFormData,
  sendEmail,
  validationFailure,
  verifyRecaptcha,
} from "~/services/submission.server";
import { resolveDirection } from "~/utils/getDirection";
import { recaptchaField } from "~/utils/validation";

const DEFAULT_SERVICE = {
  rtl: "قانون الخدمات العامة",
  ltr: "General Legal Services",
};

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData(),
    payload = {
      ...identityFromFormData(formData),
      subject: formData.get("subject"),
      message: formData.get("message"),
      recaptchaToken: formData.get("recaptchaToken"),
    },
    result = CHECK_CONTACT_FIELDS_SCHEMA.extend({ recaptchaToken: recaptchaField }).safeParse(
      payload,
    );

  if (!result.success) return validationFailure(result.error);

  const { firstName, lastName, email, phone, subject: s, message, recaptchaToken } = result.data,
    isHuman = await verifyRecaptcha(recaptchaToken);

  if (!isHuman) {
    return data({ status: "bot_detected", message: "Security check failed" }, { status: 403 });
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
          <p><strong>${isRTL ? "اسم العميل" : "Client Name"}:</strong> ${firstName} ${lastName}</p>
          <p><strong>${isRTL ? "البريد الإلكتروني" : "Email"}:</strong> ${email}</p>
          <p><strong>${isRTL ? "رقم الهاتف" : "Phone"}:</strong> <span dir="ltr">${phone}</span></p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #d4af37; font-weight: bold; font-size: 1.1em;">${isRTL ? "الموضوع" : "Subject"}: ${subject}</p>
          <div style="background: #f9f9f9; padding: 20px; border-radius: 10px; border-${textAlign}: 5px solid #d4af37; white-space: pre-wrap; font-size: 15px;">
            ${message}
          </div>
        </div>
        <div style="background: #f4f4f4; padding: 15px; text-align: center; font-size: 11px; color: #888; border-top: 1px solid #eee;">
          ${isRTL ? "تم الإرسال من الموقع الرسمي" : "Sent from the Official Website"} | ${new Date().toLocaleString(isRTL ? "ar-QA" : "en-US")}
        </div>
      </div>
    `,
  };

  return (await sendEmail(emailMessage))
    ? data({ status: "success" })
    : data({ status: "server_error" }, { status: 500 });
}
