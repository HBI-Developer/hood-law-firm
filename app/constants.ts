import z from "zod";
import {
  coverLetterField,
  emailField,
  messageField,
  nameField,
  phoneField,
  subjectField,
} from "~/utils/validation";

export const NAV_LINKS = [
  { name: "link.home", path: "/" },
  { name: "link.about", path: "/about" },
  { name: "link.services", path: "/services" },
  { name: "link.contact", path: "/contact" },
  { name: "link.careers", path: "/careers" },
  { name: "link.blog", path: "/blog" },
];

export const LEGAL_LINKS = [
  { name: "footer.terms_and_conditions", path: "/legal/terms-and-conditions" },
  { name: "footer.privacy_policy", path: "/legal/privacy-policy" },
  { name: "footer.cookies_policy", path: "/legal/cookies-policy" },
];

export const PHONE_NUMBER = "966 00 000 0000";

/** Matches `--animate-duration` in app.css. */
export const ANIMATION_DURATION = 300;

export const DEFAULT_LANGUAGE = "en";

export const SUPPORTED_LANGUAGES = {
  ar: { name: "العربية", direction: "rtl" },
  en: { name: "English", direction: "ltr" },
} as const;

/**
 * Intro video (29 MB) is hosted off-repo so it stays out of git, the build
 * output, and our hosting bandwidth. Primary host is the Internet Archive
 * (direct MP4 with range support); the same file on Google Drive is the
 * fallback direct stream, and its `/preview` embed is the last resort.
 */
const INTRO_VIDEO_ITEM = "hood-lawfirm-intro";

export const INTRO_VIDEO_URL = `https://archive.org/download/${INTRO_VIDEO_ITEM}/${INTRO_VIDEO_ITEM}.mp4`;

const INTRO_VIDEO_DRIVE_ID = "1i-NMHGZs1KAH__-3Q47MBVghLyiqGgzv";

export const INTRO_VIDEO_DRIVE_URL = `https://drive.usercontent.google.com/download?id=${INTRO_VIDEO_DRIVE_ID}&export=download&confirm=t`;

export const INTRO_VIDEO_DRIVE_EMBED_URL = `https://drive.google.com/file/d/${INTRO_VIDEO_DRIVE_ID}/preview`;

export const INTRO_VIDEO_POSTER = "/images/intro-poster.jpg";

export const MAP_LINK = "https://maps.app.goo.gl/TEkAMmnjWA9uwiwS8";

export const EMBED_MAP_LINK =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d64722591.56959051!2d-149.23960340000002!3d-8.065379849999985!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x76ed042c30f318eb%3A0x8eff14a070876cbc!2z2KfZhNmF2K3Ziti3INin2YTZh9in2K_Zig!5e0!3m2!1sar!2sru!4v1771087928240!5m2!1sar!2sru";

export const JOB_TYPES = {
  1: "full_time",
  2: "part_time",
  3: "internship",
} as const;

export const CHECK_CONTACT_FIELDS_SCHEMA = z.object({
  firstName: nameField,
  lastName: nameField,
  email: emailField,
  phone: phoneField,
  subject: subjectField,
  message: messageField,
});

export const CHECK_JOB_APPLICATION_SCHEMA = z.object({
  firstName: nameField,
  lastName: nameField,
  email: emailField,
  phone: phoneField,
  resume: z
    .custom<File | null | undefined>()
    .refine((file) => !file || file instanceof File, { message: "invalid_file_type" })
    .refine(
      (file) =>
        !file || !(file instanceof File) || file.size <= MAXIMUM_PDF_RESUME_SIZE * 1024 * 1024,
      {
        message: "file_too_large",
      },
    )
    .refine((file) => !file || !(file instanceof File) || file.type === "application/pdf", {
      message: "invalid_file_type",
    })
    .optional(),
  coverLetter: coverLetterField,
});

export const MAXIMUM_PDF_RESUME_SIZE = 5; // in Megabytes

export const ARTICLES_IN_PAGE = 6;

export const CAREERS_IN_PAGE = 10;
