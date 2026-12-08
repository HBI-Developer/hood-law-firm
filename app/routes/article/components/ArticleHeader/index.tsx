import { Icon } from "@iconify/react";
import type { RefObject } from "react";
import { ReadingProgressBar } from "~/components";
import getReadingTime from "~/utils/getReadingTime";
import getViews from "../../functions/getViews";

interface ArticleHeaderProps {
  title: string;
  readingTime: number;
  locale: Locale;
  articleRef: RefObject<HTMLElement>;
  createdAt?: number;
  views?: number;
  authorName?: string | null;
  formatDate?: (timestamp: number) => string;
}

export default function ArticleHeader({
  title,
  readingTime,
  locale,
  articleRef,
  createdAt,
  views,
  authorName,
  formatDate,
}: ArticleHeaderProps) {
  return (
    <>
      <ReadingProgressBar articleRef={articleRef} />

      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <h1 className="text-3xl md:text-4xl font-bold text-secondary mb-6 leading-tight">
            {title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-gray-600 text-sm border-t border-gray-200 pt-6">
            {createdAt !== undefined && formatDate && (
              <div className="flex items-center gap-2">
                <Icon icon="lucide:calendar" className="w-4 h-4" />
                <span>{formatDate(createdAt)}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Icon icon="lucide:clock" className="w-4 h-4" />
              <span>{getReadingTime(readingTime, locale)}</span>
            </div>
            {views !== undefined && (
              <div className="flex items-center gap-2">
                <Icon icon="lucide:eye" className="w-4 h-4" />
                <span>{getViews(views, locale)}</span>
              </div>
            )}
            {authorName && (
              <div className="flex items-center gap-2">
                <Icon icon="uix:blog-author" className="w-4 h-4" />
                <span>{authorName}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
