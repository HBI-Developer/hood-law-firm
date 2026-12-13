import { zodResolver } from "@hookform/resolvers/zod";
import { Icon } from "@iconify/react";
import type { TFunction } from "i18next";
import { useCallback, useRef, useState } from "react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { useForm } from "react-hook-form";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import { FormField, IdentityFields, UploadDropzone } from "~/components/form";
import { CHECK_JOB_APPLICATION_SCHEMA, MAXIMUM_PDF_RESUME_SIZE } from "~/constants";
import { useFormDraft } from "~/hooks/useFormDraft";
import { useFormSubmitFeedback } from "~/hooks/useFormSubmitFeedback";
import { useGetUserCountry } from "~/hooks/useGetUserCountry";
import { useOnline } from "~/hooks/useOnline";
import { useSubmitGuard } from "~/hooks/useSubmitGuard";
import type { ApplicationFormInput, ApplicationFormOutput, FormResponse } from "~/types";
import validateFile from "../../functions/validateFile";

interface Props {
  jobTitle: string;
  onBack: () => void;
  onClose: () => void;
  t: TFunction;
}

export default function ApplicationFormView({ jobTitle, onBack, onClose, t }: Props) {
  const defaultCountry = useGetUserCountry(),
    [isSubmitted, setIsSubmitted] = useState(false),
    { executeRecaptcha } = useGoogleReCaptcha(),
    fileInputRef = useRef<HTMLInputElement>(null),
    fileSelectionRef = useRef(0),
    [resumeFile, setResumeFile] = useState<File | null>(null),
    fetcher = useFetcher<FormResponse>(),
    [resumeError, setResumeError] = useState<string | null>(null),
    {
      register,
      handleSubmit,
      control,
      watch,
      reset,
      setError,
      formState: { errors },
    } = useForm<ApplicationFormInput, unknown, ApplicationFormOutput>({
      resolver: zodResolver(CHECK_JOB_APPLICATION_SCHEMA),
      mode: "onSubmit",
      // Phone omitted from defaults: undefined restores PhoneInput's initial
      // state (bare country calling code, no national number).
      defaultValues: { firstName: "", lastName: "", email: "", coverLetter: "" },
    }),
    { isSending, begin, cancel } = useSubmitGuard(fetcher.state),
    isOnline = useOnline(),
    isSubmitting = fetcher.state !== "idle" || isSending;

  // The resume File cannot be persisted; identity fields and cover letter can.
  const { clearDraft } = useFormDraft<ApplicationFormInput>({
    storageKey: "careers-form",
    watch,
    reset,
    select: (values) => ({
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      phone: values.phone,
      coverLetter: values.coverLetter,
    }),
  });

  const handleSuccess = useCallback(() => {
    reset();
    setResumeFile(null);
    setResumeError(null);
    fileSelectionRef.current += 1;
    if (fileInputRef.current) fileInputRef.current.value = "";
    clearDraft();
    setIsSubmitted(true);
  }, [clearDraft, reset]);

  useFormSubmitFeedback({ fetcher, setError, t, onSuccess: handleSuccess });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        // Ignore a slower validation of an earlier selection.
        const selection = ++fileSelectionRef.current,
          error = await validateFile(file);

        if (selection !== fileSelectionRef.current) return;

        if (error) {
          setResumeError(error);
          setResumeFile(null);
          if (fileInputRef.current) fileInputRef.current.value = "";
        } else {
          setResumeError(null);
          setResumeFile(file);
        }
      }
    },
    onSubmit = async (data: ApplicationFormOutput) => {
      if (!navigator.onLine) {
        toast.error(t("toast.offline_title") || "Offline", {
          description: t("toast.offline_retry") || "Check your connection and try again.",
        });
        return;
      }
      if (!executeRecaptcha) {
        toast.error(t("toast.recaptcha_not_ready") || "ReCAPTCHA is not ready");
        return;
      }
      if (!begin()) return;

      try {
        const token = await executeRecaptcha("job_application"),
          formData = new FormData();

        Object.entries(data).forEach(([key, value]) => {
          if (value !== null && value !== undefined) {
            formData.append(key, value as string | Blob);
          }
        });

        formData.append("job", jobTitle);
        formData.append("recaptchaToken", token);
        if (resumeFile) formData.append("resume", resumeFile);

        void fetcher.submit(formData, {
          method: "POST",
          encType: "multipart/form-data",
          action: window.location.pathname,
        });
      } catch {
        cancel();
        toast.error(t("toast.error_title") || "Error", {
          description: t("errors.security_check_unavailable") || "Security check unavailable",
        });
      }
    };

  if (isSubmitted) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center space-y-6 h-full">
        <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center">
          <Icon icon="heroicons:check-circle" className="w-10 h-10 text-green-600" />
        </div>
        <h3 className="text-3xl font-bold text-secondary font-primary">
          {t("careers.applicationReceived") || "تم استلام طلبك بنجاح"}
        </h3>
        <p className="text-secondary/70 max-w-md font-secondary text-lg">
          {t("careers.applicationReceivedDesc") ||
            "شكراً لك على اهتمامك بالانضمام إلى فريقنا. سنقوم بمراجعة طلبك والتواصل معك قريباً."}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-8 px-8 py-3 bg-secondary hover:bg-secondary/90 text-white rounded-sm transition-colors font-secondary border border-transparent"
        >
          {t("close") || "إغلاق"}
        </button>
      </div>
    );
  }

  const errorClass = "border-red-500 bg-red-50/10 focus:ring-red-500",
    normalClass = "border-secondary/20 focus:ring-side-2",
    labelClassName = "block text-sm font-medium text-secondary font-secondary",
    inputClassName = `w-full px-4 py-3 border rounded-sm bg-white text-secondary focus:ring-2 focus:border-transparent outline-none transition-all font-secondary placeholder:text-secondary/30`;

  return (
    <fetcher.Form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6 max-w-2xl mx-auto pb-4 h-full flex flex-col"
    >
      <div className="grow space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <IdentityFields
            register={register}
            control={control}
            errors={errors}
            t={t}
            defaultCountry={defaultCountry}
            labelClassName={labelClassName}
            inputClassName={inputClassName}
            phoneClassName="w-full min-w-0 transition-all flex border rounded-sm px-4 py-1.5 [&_input]:outline-none [&_input]:h-full [&_input]:py-2"
            phoneWrapperClassName="phone-input-container min-w-0"
            errorClass={errorClass}
            normalClass={normalClass}
            requiredAsterisk
          />
        </div>

        <UploadDropzone
          label={t("careers.form.resume") || "السيرة الذاتية (PDF)"}
          hint={
            t("careers.form.uploadResumeDesc", {
              size: MAXIMUM_PDF_RESUME_SIZE,
            }) || "اسحب وأفلت الملف هنا أو انقر للاختيار"
          }
          fileName={resumeFile?.name}
          error={resumeError ? t(`errors.${resumeError}`) : undefined}
          icon={
            <Icon
              icon={resumeFile ? "heroicons:document-check" : "heroicons:cloud-arrow-up"}
              className={`w-12 h-12 mb-3 transition-colors ${
                resumeFile ? "text-green-500" : "text-secondary/40 group-hover:text-side-2"
              }`}
            />
          }
          inputRef={fileInputRef}
          onChange={handleFileChange}
          labelClassName={labelClassName}
          zoneClassName={`border-2 border-dashed rounded-sm p-8 flex flex-col items-center justify-center text-center hover:bg-secondary/5 transition-colors ${
            resumeError ? "border-red-500" : "border-secondary/20"
          }`}
        />

        <FormField
          label={t("careers.form.coverLetter") || "خطاب التوصية"}
          labelClassName={labelClassName}
        >
          {({ id }) => (
            <textarea
              id={id}
              {...register("coverLetter")}
              rows={4}
              className="w-full px-4 py-3 border border-secondary/20 rounded-sm bg-white text-secondary focus:ring-2 focus:ring-side-2 focus:border-transparent outline-none transition-all font-secondary resize-none placeholder:text-secondary/30"
            />
          )}
        </FormField>
      </div>

      <div className="flex items-center justify-between pt-6 pb-5 border-t border-secondary/10 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="text-secondary/75 hover:text-secondary font-medium text-xs md:text-lg font-secondary px-4 py-2"
        >
          {t("back") || "رجوع"}
        </button>
        <div className="bg-gray-200/80 p-2 rounded-md">
          <Icon icon={"logos:recaptcha"} className="text-md md:text-3xl" />
        </div>
        <button
          type="submit"
          disabled={isSubmitting || !isOnline}
          className="px-8 py-3 bg-secondary hover:bg-side-2 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-sm shadow-md transition-all duration-200 font-secondary text-xs md:text-lg flex items-center gap-2"
        >
          {isSubmitting && (
            <Icon icon="solar:restart-bold-duotone" className="animate-spin w-5 h-5" />
          )}
          {isSubmitting
            ? t("careers.form.submitting") || "جاري الإرسال..."
            : t("careers.form.submitApplication") || "إرسال الطلب"}
        </button>
      </div>
    </fetcher.Form>
  );
}
