import { Icon } from "@iconify/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Toaster } from "sonner";
import { RecaptchaManager } from "~/components";
import ApplicationFormView from "../ApplicationFormView";
import JobDetailsView from "../JobDetailsView";

interface JobDetailsDialogProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function JobDetailsDialog({ job, isOpen, onClose }: JobDetailsDialogProps) {
  const { t, i18n } = useTranslation(),
    [view, setView] = useState<"details" | "form">("details"),
    [isVisible, setIsVisible] = useState(false),
    panelRef = useRef<HTMLDivElement>(null),
    previouslyFocused = useRef<HTMLElement | null>(null),
    onCloseRef = useRef(onClose);

  onCloseRef.current = onClose;

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      setView("details");
    } else {
      const timer = setTimeout(() => setIsVisible(false), 300);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // The dialog owns scroll locking while open; image loading must not unlock it.
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.documentElement.style.overflowY;
    document.documentElement.style.overflowY = "hidden";

    return () => {
      document.documentElement.style.overflowY = previous;
    };
  }, [isOpen]);

  // Keep keyboard focus inside the dialog and restore it to the trigger on close.
  useEffect(() => {
    if (!isOpen) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;

    const focusable = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );

    const frame = requestAnimationFrame(() => focusable()[0]?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0],
        last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused.current?.focus();
    };
  }, [isOpen]);

  if (!job || (!isOpen && !isVisible)) return null;

  return (
    <div
      className={`fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0"}`}
    >
      <button
        type="button"
        aria-label={t("close") || "Close"}
        className="absolute inset-0 bg-secondary/80 backdrop-blur-sm cursor-default"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-dialog-title"
        className={`
          relative w-full max-w-4xl h-[90vh] flex flex-col
          bg-white rounded-sm shadow-2xl overflow-hidden
          transition-all duration-300 ease-out transform
          ${isOpen ? "scale-100 opacity-100 translate-y-0" : "scale-95 opacity-0 translate-y-4"}
        `}
      >
        <div className="flex items-center justify-between p-6 border-b border-secondary/10 bg-white sticky top-0 z-10 shrink-0">
          <div>
            <h2 id="job-dialog-title" className="text-2xl font-bold text-secondary font-primary">
              {view === "details" ? job.title : t("careers.jobApplication") || "نموذج التقديم"}
            </h2>
            {view === "form" && (
              <p className="text-sm text-secondary/75 mt-1 font-secondary">
                {t("careers.applyingFor") || "التقديم لوظيفة"}: {job.title}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-secondary/50 hover:text-secondary rounded-full hover:bg-secondary/5 transition-colors"
          >
            <span className="sr-only">{t("close") || "إغلاق"}</span>
            <Icon icon="heroicons:x-mark" className="w-8 h-8" />
          </button>
        </div>

        <div className="grow overflow-y-auto p-6 md:p-8 space-y-8 scrollbar-thin scrollbar-thumb-side-2 scrollbar-track-transparent hover:scrollbar-thumb-secondary/50 transition-colors">
          {view === "details" ? (
            <JobDetailsView job={job} t={t} i18n={i18n} />
          ) : (
            <RecaptchaManager>
              <ApplicationFormView
                jobTitle={job.title}
                onBack={() => setView("details")}
                onClose={onClose}
                t={t}
              />
            </RecaptchaManager>
          )}
        </div>

        {view === "details" && (
          <div className="shrink-0 p-4 border-t border-secondary/10 bg-white flex justify-end">
            <button
              type="button"
              onClick={() => setView("form")}
              className="px-8 py-3 bg-secondary hover:bg-side-2 text-white font-bold rounded-sm shadow-lg hover:shadow-xl transition-all duration-200 w-full md:w-auto font-secondary text-lg"
            >
              {t("careers.apply") || "تقدم الآن"}
            </button>
          </div>
        )}
      </div>
      <Toaster position="top-center" expand={true} richColors />
    </div>
  );
}
