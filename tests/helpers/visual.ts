import type { Page } from "@playwright/test";

export interface VisualDiagnostics {
  viewport: { width: number; height: number };
  documentWidth: number;
  horizontalOverflow: number;
  bodyHeight: number;
  htmlOverflowY: string;
  canScroll: boolean;
  brokenImages: string[];
  unsizedImages: string[];
  offscreenElements: string[];
}

/** DOM-level UI checks that complement screenshot comparison. */
export async function inspectVisualState(page: Page): Promise<VisualDiagnostics> {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const overflow = Math.max(0, doc.scrollWidth - viewport.width);
    const brokenImages = Array.from(document.images)
      .filter((image) => image.complete && image.naturalWidth === 0)
      .map((image) => image.currentSrc || image.src);

    // Space must be reserved before load: intrinsic dimensions or an
    // aspect-ratio ancestor (e.g. the blog card's aspect-video wrapper).
    const unsizedImages = Array.from(document.images)
      .filter((image) => {
        const hasIntrinsics = image.hasAttribute("width") && image.hasAttribute("height");
        const inAspectBox = Boolean(image.closest('[class*="aspect-"]'));
        // react-phone-number-input's flag icon reserves space via its own CSS.
        const isPhoneFlag = Boolean(image.closest('[class*="CountryIcon"]'));
        return !hasIntrinsics && !inAspectBox && !isPhoneFlag;
      })
      .map((image) => image.currentSrc || image.src);

    const offscreenElements = Array.from(document.querySelectorAll("main *"))
      .filter((element) => {
        const style = getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden") return false;
        if (style.position === "fixed") return false;
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.right > viewport.width + 2 || rect.left < -2);
      })
      .slice(0, 20)
      .map(
        (element) =>
          `${element.tagName.toLowerCase()}.${String(element.className).split(" ").slice(0, 2).join(".")}`,
      );

    const originalScroll = window.scrollY;
    // `scroll-behavior: smooth` makes an immediate read-after-write return 0.
    window.scrollTo({ top: 200, behavior: "instant" });
    const canScroll = window.scrollY > originalScroll;
    window.scrollTo({ top: originalScroll, behavior: "instant" });

    return {
      viewport,
      documentWidth: doc.scrollWidth,
      horizontalOverflow: overflow,
      bodyHeight: doc.scrollHeight,
      htmlOverflowY: getComputedStyle(doc).overflowY,
      canScroll,
      brokenImages,
      unsizedImages,
      offscreenElements,
    };
  });
}
