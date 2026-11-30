import { File } from "node:buffer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAXIMUM_PDF_RESUME_SIZE } from "~/constants";
import { isPDF } from "./isPDF";
import validateFile from "./validateFile";

vi.mock("./isPDF", () => ({ isPDF: vi.fn() }));

const mockedIsPDF = vi.mocked(isPDF);

function fileWithBytes(size: number) {
  return new File([new Uint8Array(size)], "cv.pdf") as unknown as globalThis.File;
}

describe("validateFile", () => {
  beforeEach(() => {
    mockedIsPDF.mockReset();
  });

  it("rejects a file over the configured limit without checking its type", async () => {
    const file = fileWithBytes(MAXIMUM_PDF_RESUME_SIZE * 1024 * 1024 + 1);

    expect(await validateFile(file)).toBe("file_too_large");
    expect(mockedIsPDF).not.toHaveBeenCalled();
  });

  it("accepts a file exactly at the limit", async () => {
    mockedIsPDF.mockResolvedValue(true);

    expect(await validateFile(fileWithBytes(MAXIMUM_PDF_RESUME_SIZE * 1024 * 1024))).toBeNull();
    expect(mockedIsPDF).toHaveBeenCalledOnce();
  });

  it("honours a custom size limit in megabytes", async () => {
    expect(await validateFile(fileWithBytes(2 * 1024 * 1024), 1)).toBe("file_too_large");
    expect(mockedIsPDF).not.toHaveBeenCalled();
  });

  it("reports non-PDF files", async () => {
    mockedIsPDF.mockResolvedValue(false);

    expect(await validateFile(fileWithBytes(10))).toBe("invalid_file_type");
  });

  it("returns null for a valid PDF", async () => {
    mockedIsPDF.mockResolvedValue(true);

    expect(await validateFile(fileWithBytes(10))).toBeNull();
  });
});
