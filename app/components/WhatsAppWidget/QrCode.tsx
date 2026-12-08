import { Icon } from "@iconify/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PHONE_NUMBER } from "~/constants";

type QrStatus = "loading" | "loaded" | "error";

/**
 * WhatsApp QR code with a WhatsApp-Web-style loading state: a pulsing
 * QR-shaped skeleton with a spinner sits in the reserved box while the
 * remote generator responds, then fades to the real code. A failed request
 * shows an error with retry instead of a permanently blank square.
 * The dialog unmounts on close, so each open starts from "loading" again
 * (a cached image resolves straight to "loaded").
 */
export default function QrCode() {
  const { t } = useTranslation(),
    [status, setStatus] = useState<QrStatus>("loading"),
    [attempt, setAttempt] = useState(0),
    retry = () => {
      setStatus("loading");
      setAttempt((value) => value + 1);
    };

  return (
    <div className="relative h-36 w-36" aria-busy={status === "loading"}>
      <img
        key={attempt}
        data-testid="whatsapp-qr-image"
        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://wa.me/${PHONE_NUMBER.replaceAll(" ", "")}`}
        alt={status === "loaded" ? "WhatsApp QR Code" : ""}
        width={150}
        height={150}
        className={`h-full w-full transition-opacity duration-300 ${
          status === "loaded" ? "opacity-100" : "opacity-0"
        }`}
        loading="lazy"
        decoding="async"
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
      />

      {status === "loading" && (
        <div
          data-testid="whatsapp-qr-loading"
          role="status"
          aria-live="polite"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3"
        >
          <div className="flex h-24 w-24 animate-pulse items-center justify-center rounded-lg bg-stone-200/80 motion-reduce:animate-none">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-stone-200 border-t-green-600 motion-reduce:animate-none" />
          </div>
          <span className="font-secondary text-xs text-stone-500">{t("whatsapp.qr_loading")}</span>
        </div>
      )}

      {status === "error" && (
        <div
          data-testid="whatsapp-qr-error"
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-2 text-center"
        >
          <Icon icon="solar:danger-triangle-bold-duotone" className="h-8 w-8 text-red-500" />
          <span className="font-secondary text-xs text-stone-500">{t("whatsapp.qr_error")}</span>
          <button
            type="button"
            onClick={retry}
            className="font-secondary text-xs font-bold text-green-600 underline outline-none focus:ring-2 focus:ring-green-500/40"
          >
            {t("whatsapp.qr_retry")}
          </button>
        </div>
      )}
    </div>
  );
}
