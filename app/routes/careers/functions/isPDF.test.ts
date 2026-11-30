import { File } from "node:buffer";
import { describe, expect, it, vi } from "vitest";
import { isPDF } from "./isPDF";

function pdfFile(name: string, signature: string) {
  return new File([signature], name, { type: "application/pdf" }) as unknown as globalThis.File;
}

describe("isPDF", () => {
  it("rejects a missing file", async () => {
    expect(await isPDF(null as unknown as globalThis.File)).toBe(false);
    expect(await isPDF(undefined as unknown as globalThis.File)).toBe(false);
  });

  it("accepts a PDF signature regardless of filename case", async () => {
    expect(await isPDF(pdfFile("cv.PDF", "%PDF-1.7"))).toBe(true);
  });

  it("rejects other extensions without reading bytes", async () => {
    const file = pdfFile("cv.docx", "%PDF-1.7");
    const slice = vi.spyOn(file, "slice");

    expect(await isPDF(file)).toBe(false);
    expect(slice).not.toHaveBeenCalled();
  });

  it("requires the full five-byte signature", async () => {
    expect(await isPDF(pdfFile("cv.pdf", "%PDF-"))).toBe(true);
    expect(await isPDF(pdfFile("cv.pdf", "%PDFX"))).toBe(false);
    expect(await isPDF(pdfFile("cv.pdf", "%PDF"))).toBe(false);
  });

  it("reports read failures and fails closed", async () => {
    const error = new Error("unreadable");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const file = {
      name: "cv.pdf",
      slice: () => ({ arrayBuffer: () => Promise.reject(error) }),
    } as unknown as globalThis.File;

    expect(await isPDF(file)).toBe(false);
    expect(consoleError).toHaveBeenCalledWith("Error validating PDF signature:", error);
  });
});
