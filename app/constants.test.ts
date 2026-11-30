import { describe, expect, it } from "vitest";
import {
  ARTICLES_IN_PAGE,
  CAREERS_IN_PAGE,
  CHECK_CONTACT_FIELDS_SCHEMA,
  CHECK_JOB_APPLICATION_SCHEMA,
  DEFAULT_BLOG_CATEGORY,
  DEFAULT_LANGUAGE,
  EMBED_MAP_LINK,
  JOB_TYPES,
  LEGAL_LINKS,
  MAP_LINK,
  MAXIMUM_PDF_RESUME_SIZE,
  NAV_LINKS,
  PHONE_NUMBER,
  SUPPORTED_LANGUAGES,
} from "./constants";

const identity = {
  firstName: "Ahmed",
  lastName: "Hassan",
  email: "ahmed@example.com",
  phone: "+14155552671",
};

function contactPayload(overrides: Record<string, unknown> = {}) {
  return { ...identity, subject: "Consultation", message: "I need legal advice.", ...overrides };
}

function jobPayload(overrides: Record<string, unknown> = {}) {
  return { ...identity, coverLetter: "I am interested.", ...overrides };
}

describe("constants", () => {
  it("keeps the shared navigation and language configuration", () => {
    expect(NAV_LINKS).toEqual([
      { name: "link.home", path: "/" },
      { name: "link.about", path: "/about" },
      { name: "link.services", path: "/services" },
      { name: "link.contact", path: "/contact" },
      { name: "link.careers", path: "/careers" },
      { name: "link.blog", path: "/blog" },
    ]);
    expect(LEGAL_LINKS).toEqual([
      { name: "footer.terms_and_conditions", path: "/legal/terms-and-conditions" },
      { name: "footer.privacy_policy", path: "/legal/privacy-policy" },
      { name: "footer.cookies_policy", path: "/legal/cookies-policy" },
    ]);
    expect(PHONE_NUMBER).toBe("249 11 013 0094");
    expect(MAP_LINK).toBe("https://maps.app.goo.gl/TEkAMmnjWA9uwiwS8");
    expect(EMBED_MAP_LINK).toContain("google.com/maps/embed?");
    expect(SUPPORTED_LANGUAGES).toEqual({
      ar: { name: "العربية", direction: "rtl" },
      en: { name: "English", direction: "ltr" },
    });
    expect(DEFAULT_LANGUAGE).toBe("en");
    expect(JOB_TYPES).toEqual({ 1: "full_time", 2: "part_time", 3: "internship" });
    expect(MAXIMUM_PDF_RESUME_SIZE).toBe(5);
    expect(ARTICLES_IN_PAGE).toBe(6);
    expect(CAREERS_IN_PAGE).toBe(10);
    expect(DEFAULT_BLOG_CATEGORY).toBe("3");
  });

  it("validates contact submissions", () => {
    expect(CHECK_CONTACT_FIELDS_SCHEMA.safeParse(contactPayload()).success).toBe(true);
  });

  it("reports contact field errors by code", () => {
    const result = CHECK_CONTACT_FIELDS_SCHEMA.safeParse(
      contactPayload({ firstName: "", email: "bad", subject: "", message: "short" }),
    );

    expect(result.success).toBe(false);
    if (result.success) return;
    const issues = result.error.issues.map((issue) => `${String(issue.path[0])}:${issue.message}`);

    expect(issues).toContain("firstName:field_required");
    expect(issues).toContain("email:invalid_email");
    expect(issues).toContain("subject:field_required");
    expect(issues).toContain("message:message_too_short");
  });

  it("requires a non-empty message", () => {
    const result = CHECK_CONTACT_FIELDS_SCHEMA.safeParse(contactPayload({ message: "" }));

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.map((issue) => issue.message)).toContain("field_required");
  });

  it("treats the resume as optional", () => {
    expect(CHECK_JOB_APPLICATION_SCHEMA.safeParse(jobPayload()).success).toBe(true);
    expect(CHECK_JOB_APPLICATION_SCHEMA.safeParse(jobPayload({ resume: null })).success).toBe(true);
  });

  it("rejects an oversized resume", () => {
    const file = new File([new Uint8Array(MAXIMUM_PDF_RESUME_SIZE * 1024 * 1024 + 1)], "cv.pdf", {
      type: "application/pdf",
    });
    const result = CHECK_JOB_APPLICATION_SCHEMA.safeParse(jobPayload({ resume: file }));

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.map((issue) => issue.message)).toEqual(["file_too_large"]);
  });

  it("rejects a resume with the wrong MIME type", () => {
    const file = new File(["x"], "cv.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    const result = CHECK_JOB_APPLICATION_SCHEMA.safeParse(jobPayload({ resume: file }));

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.map((issue) => issue.message)).toEqual(["invalid_file_type"]);
  });

  it("accepts a valid PDF resume below and at the size limit", () => {
    const small = new File(["%PDF-"], "cv.pdf", { type: "application/pdf" });
    const atLimit = new File([new Uint8Array(100 * 1024), "%PDF-"], "cv.pdf", {
      type: "application/pdf",
    });
    const atMaximum = new File([new Uint8Array(MAXIMUM_PDF_RESUME_SIZE * 1024 * 1024)], "cv.pdf", {
      type: "application/pdf",
    });

    for (const resume of [small, atLimit, atMaximum]) {
      expect(CHECK_JOB_APPLICATION_SCHEMA.safeParse(jobPayload({ resume })).success).toBe(true);
    }
  });
});
