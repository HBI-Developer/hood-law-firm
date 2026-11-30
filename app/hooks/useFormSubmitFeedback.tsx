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
        description: t("toast.error_retry"),
        icon: <Icon icon="solar:danger-bold-duotone" className="text-red-500 w-6 h-6" />,
      });
    }
  }, [fetcher.data, fetcher.state, setError, t, onSuccess]);
}
