import type { InferSelectModel } from "drizzle-orm";
import type { z } from "zod";
import type { CHECK_CONTACT_FIELDS_SCHEMA, CHECK_JOB_APPLICATION_SCHEMA } from "~/constants";
import type { articles, services, team } from "~/databases/schema";

export type ContactFormInput = z.input<typeof CHECK_CONTACT_FIELDS_SCHEMA>;
export type ContactFormOutput = z.output<typeof CHECK_CONTACT_FIELDS_SCHEMA>;
export type ApplicationFormInput = z.input<typeof CHECK_JOB_APPLICATION_SCHEMA>;
export type ApplicationFormOutput = z.output<typeof CHECK_JOB_APPLICATION_SCHEMA>;

type ServerFieldErrors = Record<string, string[] | undefined>;

export type FormResponse =
  | { status: "success" }
  | { status: "validation_failed"; errors: ServerFieldErrors }
  | { status: "bot_detected"; message?: string }
  | { status: "server_error" };

export interface ArticleMark {
  type: string;
  attrs?: {
    href?: string;
    target?: string;
    color?: string;
    fontSize?: string;
  };
}

export interface ArticleNode {
  type: string;
  text?: string;
  marks?: ArticleMark[];
  content?: ArticleNode[];
  attrs?: {
    dir?: string | null;
    textAlign?: "left" | "right" | "center" | "justify";
    level?: number;
    start?: number;
    src?: string;
    alt?: string;
    title?: string;
  };
}

export interface ArticleDocument {
  type: "doc";
  content: ArticleNode[];
}

export type ArticleRecord = InferSelectModel<typeof articles>;
export type TeamMember = Pick<InferSelectModel<typeof team>, "id" | "job" | "image"> & {
  name: string;
  bio: string;
};
export type ServiceItem = InferSelectModel<typeof services>;
