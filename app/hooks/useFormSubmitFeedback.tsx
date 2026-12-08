import { Icon } from "@iconify/react";
import type { TFunction } from "i18next";
import { useEffect, useRef } from "react";
import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import type { FormResponse } from "~/types";

interface FeedbackFetcher {
  data?: FormResponse;
  state: string;
}

/**
 * User-actionable copy per failure class: retry later where waiting helps
 * (outages, rate limits, security-check hiccups), and contact-support copy
 * where only the site operator can fix it (email auth/config/sender).
 * Vendor details never reach the user; they are logged server-side.
 */
function descriptionFor(
  response: Exclude<FormResponse, { status: "success" | "validation_failed" }>,
  t: TFunction,
): string {
  switch (response.status) {
    case "rate_limited":
      return t("errors.too_many_attempts");
    case "payload_too_large":
      return t("errors.request_too_large");
    case "bot_detected":
      return t("errors.security_check_failed");
    case "verification_unavailable":
      return t("errors.security_check_unavailable");
    case "email_error":
      if (response.code === "email_rate_limited" || response.code === "email_unavailable") {
        return t("errors.email_temporarily_unavailable");
      }
      if (response.code === "email_delivery_failed") {
        return t("errors.email_delivery_failed");
      }
      return t("errors.email_failed_contact_support");
    default:
      return t("errors.server_error_contact_support");
  }
}

/** Handles the shared success / validation / error response of both forms. */
export function useFormSubmitFeedback<T extends FieldValues>({
  fetcher,
  setError,
  t,
  onSuccess,
}: {
  fetcher: FeedbackFetcher;
  setError: UseFormSetError<T>;
  t: TFunction;
  onSuccess: () => void;
}) {
  const seenResponse = useRef<FormResponse | undefined>(undefined);

  useEffect(() => {
    const response = fetcher.data;
    if (fetcher.state !== "idle" || !response || seenResponse.current === response) return;
    seenResponse.current = response;

    if (response.status === "success") {
      onSuccess();
    } else if (response.status === "validation_failed") {
      Object.entries(response.errors).forEach(([field, codes]) => {
        const code = codes?.[0];
        if (code) {
          setError(field as FieldPath<T>, { type: "server", message: code });
        }
      });
    } else {
      toast.error(t("toast.error_title"), {
        description: descriptionFor(response, t),
        icon: <Icon icon="solar:danger-bold-duotone" className="text-red-500 w-6 h-6" />,
      });
    }
  }, [fetcher.data, fetcher.state, setError, t, onSuccess]);
}
