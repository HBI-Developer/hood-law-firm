import { useTranslation } from "react-i18next";
import { useLoaderData, useRevalidator } from "react-router";
import type { loader } from "../../index";
import EmptyState from "../EmptyState";
import JobPanel from "../JobPanel";
import Pagination from "../Pagination";

interface JobsListProps {
  onApply: (job: Job) => void;
}

export default function JobsList({ onApply }: JobsListProps) {
  const { jobs } = useLoaderData<typeof loader>(),
    { t } = useTranslation(),
    revalidator = useRevalidator(),
    isLoading = revalidator.state === "loading";

  return (
    <div className="relative min-h-50">
      <h2 className="sr-only">{t("careers.openPositions") || "Open Positions"}</h2>
      {isLoading && (
        <div
          className={`absolute inset-0 z-10 bg-primary/60 backdrop-blur-[2px] flex items-start justify-center pt-20 transition-all duration-500 rounded-sm`}
        >
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-side-2 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-secondary font-bold text-lg font-secondary">
              {t("careers.loading") || "جاري التحميل..."}
            </p>
          </div>
        </div>
      )}

      <div
        className={`space-y-6 transition-opacity duration-500 ${isLoading ? "opacity-40" : "opacity-100"}`}
      >
        {jobs.length > 0 ? (
          <>
            <div className="space-y-6">
              {jobs.map((job) => (
                <JobPanel key={job.id} job={job} onApply={onApply} />
              ))}
            </div>

            <Pagination />
          </>
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  );
}
