import { describe, expect, it } from "vitest";
import calculateReadingTime from "./calculateReadingTime";

function documentWith(content: unknown[]) {
  return JSON.stringify({ type: "doc", content });
}

function paragraph(text: string) {
  return { type: "paragraph", content: [{ type: "text", text }] };
}

describe("calculateReadingTime", () => {
  it("counts words across nested text nodes", () => {
    const json = JSON.stringify({
      content: [
        paragraph("one two three"),
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [paragraph("  four   five  ")],
            },
          ],
        },
      ],
    });

    expect(calculateReadingTime(json)).toBe(1);
  });

  it("rounds up at 200 words per minute", () => {
    const twoHundred = Array.from({ length: 200 }, (_, index) => `w${index}`).join(" ");

    expect(calculateReadingTime(documentWith([paragraph(twoHundred)]))).toBe(1);
    expect(calculateReadingTime(documentWith([paragraph(`${twoHundred} extra`)]))).toBe(2);
  });

  it("uses the 200-word rate, not a smaller one", () => {
    const oneHundredFifty = Array.from({ length: 150 }, (_, index) => `w${index}`).join(" ");

    expect(calculateReadingTime(documentWith([paragraph(oneHundredFifty)]))).toBe(1);
  });

  it("ignores whitespace-only and non-text nodes", () => {
    const json = documentWith([
      paragraph("   \n  "),
      { type: "hardBreak" },
      { type: "image", alt: "not counted text" },
    ]);

    expect(calculateReadingTime(json)).toBe(1);
  });

  it("ignores a text property on non-text nodes", () => {
    const words = Array.from({ length: 250 }, (_, index) => `w${index}`).join(" ");
    const json = documentWith([
      { type: "image", text: words, src: "/image.png" },
      paragraph("one two"),
    ]);

    expect(calculateReadingTime(json)).toBe(1);
  });

  it("trims word boundaries before dividing by the reading rate", () => {
    const words = Array.from({ length: 200 }, (_, index) => `w${index}`).join(" ");

    expect(calculateReadingTime(documentWith([paragraph(` ${words} `)]))).toBe(1);
  });

  it("does not count whitespace-only text even when it is large", () => {
    expect(calculateReadingTime(documentWith([paragraph(" ".repeat(300))]))).toBe(1);
  });

  it("does not throw on a text node without text when other content exists", () => {
    const words = Array.from({ length: 250 }, (_, index) => `w${index}`).join(" ");
    const json = documentWith([{ type: "text" }, paragraph(words)]);

    expect(calculateReadingTime(json)).toBe(2);
  });

  it("splits on runs of whitespace, not single spaces", () => {
    const words = Array.from({ length: 220 }, (_, index) => `w${index}`).join("  ");

    expect(calculateReadingTime(documentWith([paragraph(words)]))).toBe(2);
  });

  it("returns one minute for invalid JSON, missing content, and empty content", () => {
    expect(calculateReadingTime("not json")).toBe(1);
    expect(calculateReadingTime(JSON.stringify({}))).toBe(1);
    expect(calculateReadingTime(documentWith([]))).toBe(1);
  });
});
