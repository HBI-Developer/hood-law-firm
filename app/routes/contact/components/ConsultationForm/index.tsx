import { zodResolver } from "@hookform/resolvers/zod";
import { Icon } from "@iconify/react";
import { useCallback } from "react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useFetcher, useLoaderData } from "react-router";
import { Toaster, toast } from "sonner";
import { FormField, IdentityFields } from "~/components/form";
import { CHECK_CONTACT_FIELDS_SCHEMA } from "~/constants";
import { useFormDraft } from "~/hooks/useFormDraft";
import { useFormSubmitFeedback } from "~/hooks/useFormSubmitFeedback";
import { useGetUserCountry } from "~/hooks/useGetUserCountry";
import { useOnline } from "~/hooks/useOnline";
import { useSubmitGuard } from "~/hooks/useSubmitGuard";
import type { ContactFormInput, ContactFormOutput, FormResponse, ServiceItem } from "~/types";

export default function ConsultationForm() {
  const { t } = useTranslation(),
    { executeRecaptcha } = useGoogleReCaptcha(),
    fetcher = useFetcher<FormResponse>(),
    { services: servicesCollection, servicesError } = useLoaderData<{
      services: ServiceItem[];
      servicesError: boolean;
    }>(),
    {
      register,
      handleSubmit,
      control,
      watch,
      reset,
      setError,
      formState: { errors },
    } = useForm<ContactFormInput, unknown, ContactFormOutput>({
      resolver: zodResolver(CHECK_CONTACT_FIELDS_SCHEMA),
      mode: "onSubmit",
      // Explicit empty defaults so the post-success reset() deterministically
      // blanks every field (subject keeps its registered first-option default).
      // Phone intentionally omitted: undefined restores PhoneInput's initial
      // state (bare country calling code, no national number).
      defaultValues: { firstName: "", lastName: "", email: "", message: "" },
    }),
    { isSending, begin, cancel } = useSubmitGuard(fetcher.state),
    isOnline = useOnline(),
    isSubmitting = fetcher.state !== "idle" || isSending;

  const { clearDraft } = useFormDraft<ContactFormInput>({
    storageKey: "contact-form",
    watch,
    reset,
  });

  const handleSuccess = useCallback(() => {
    reset();
    clearDraft();
    toast.success(t("toast.success_title"), {
      description: t("contact.toast.success_message"),
      icon: <Icon icon="solar:check-circle-bold-duotone" className="text-green-500 w-6 h-6" />,
    });
  }, [t, reset, clearDraft]);

  useFormSubmitFeedback({ fetcher, setError, t, onSuccess: handleSuccess });

  const onSubmit = async (data: ContactFormOutput) => {
    if (!navigator.onLine) {
      toast.error(t("toast.offline_title"), {
        description: t("toast.offline_retry"),
      });
      return;
    }
    if (!executeRecaptcha) {
      toast.error(t("toast.recaptcha_not_ready"));
      return;
    }
    if (!begin()) return;

    try {
      const token = await executeRecaptcha("contact_form"),
        formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        formData.append(key, value);
      });
      formData.append("recaptchaToken", token);

      void fetcher.submit(formData, {
        method: "POST",
        action: window.location.pathname,
      });
    } catch {
      cancel();
      toast.error(t("toast.error_title"), {
        description: t("errors.security_check_unavailable"),
        icon: <Icon icon="solar:danger-bold-duotone" className="text-red-500 w-6 h-6" />,
      });
    }
  };

  const errorClass = "border-red-500 bg-red-50/30 focus:border-red-600",
    normalClass = "border-secondary/10 bg-secondary/5 focus:border-side-2 focus:bg-white",
    defaultCountry = useGetUserCountry(),
    labelClassName =
      "text-secondary/75 text-xs font-primary font-bold uppercase tracking-wider px-2",
    inputClassName = `w-full p-4 rounded-2xl outline-hidden transition-all border font-secondary`,
    translateError = (message: string | undefined) =>
      message ? t(`errors.${message}`) : undefined;

  return (
    <>
      <section className="py-24 bg-[#FDFDFD]" id="contact">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="bg-white rounded-[3rem] border border-secondary/5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.08)] p-8 md:p-16">
            <div className="mb-12 text-center">
              <h2 className="text-secondary text-3xl md:text-5xl font-primary font-bold mb-4">
                {t("contact.form.title") || "Request a Legal Consultation"}
              </h2>
              <div className="w-24 h-1.5 bg-side-2 mx-auto rounded-full" />
            </div>

            <fetcher.Form
              className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6"
              onSubmit={handleSubmit(onSubmit)}
            >
              <IdentityFields
                register={register}
                control={control}
                errors={errors}
                t={t}
                defaultCountry={defaultCountry}
                labelClassName={labelClassName}
                inputClassName={inputClassName}
                phoneClassName="w-full min-w-0 p-4 rounded-2xl transition-all flex border"
                phoneWrapperClassName="phone-input-container min-w-0"
                errorClass={errorClass}
                normalClass={normalClass}
              />

              <FormField
                label={t("contact.form.subject")}
                className="md:col-span-2 space-y-2"
                labelClassName={labelClassName}
                error={translateError(errors.subject?.message)}
              >
                {({ id }) => (
                  <div className="relative">
                    <select
                      id={id}
                      {...register("subject")}
                      className={`w-full p-4 rounded-2xl outline-hidden transition-all appearance-none cursor-pointer font-secondary text-secondary/80 border ${
                        errors.subject ? errorClass : normalClass
                      }`}
                    >
                      {!servicesError ? (
                        servicesCollection.map((service) => (
                          <option value={service.slug} key={service.id}>
                            {service.label}
                          </option>
                        ))
                      ) : (
                        <option value="general-legal">{t("services.items.general.title")}</option>
                      )}
                    </select>
                    <Icon
                      icon="solar:alt-arrow-down-bold-duotone"
                      className="absolute ltr:right-4 rtl:left-4 top-1/2 -translate-y-1/2 text-side-2 pointer-events-none w-6 h-6"
                    />
                  </div>
                )}
              </FormField>

              <FormField
                label={t("contact.form.message")}
                className="md:col-span-2 space-y-2"
                labelClassName={labelClassName}
                error={translateError(errors.message?.message)}
              >
                {({ id, describedBy }) => (
                  <textarea
                    id={id}
                    aria-describedby={describedBy}
                    {...register("message")}
                    rows={5}
                    className={`w-full p-5 rounded-3xl outline-hidden transition-all resize-none font-secondary border ${
                      errors.message ? errorClass : normalClass
                    }`}
                  />
                )}
              </FormField>

              <div className="md:col-span-2">
                <button
                  disabled={isSubmitting || !isOnline}
                  type="submit"
                  className="w-full py-5 bg-secondary text-side-2 font-primary font-bold rounded-2xl hover:bg-side-2 hover:text-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-500 shadow-xl flex items-center justify-center gap-4 group cursor-pointer overflow-hidden relative"
                >
                  {isSubmitting ? (
                    <Icon icon="solar:restart-bold-duotone" className="w-6 h-6 animate-spin" />
                  ) : (
                    <Icon
                      icon="solar:letter-opened-bold-duotone"
                      className="w-6 h-6 transition-transform group-hover:scale-125"
                    />
                  )}
                  <span className="uppercase tracking-widest text-sm">
                    {isSubmitting ? t("contact.form.sending") : t("contact.form.submit")}
                  </span>
                </button>
              </div>
            </fetcher.Form>
          </div>
        </div>
      </section>
      <Toaster position="top-center" expand={true} richColors />
    </>
  );
}
