import { describe, expect, it } from "vitest";
import { CRITICAL_CSS } from "./critical-css";

describe("CRITICAL_CSS layering", () => {
  const layerStart = CRITICAL_CSS.indexOf("@layer base{"),
    layerEnd = CRITICAL_CSS.indexOf("\n}", layerStart),
    layered = CRITICAL_CSS.slice(layerStart, layerEnd),
    unlayered = CRITICAL_CSS.slice(layerEnd);

  it("keeps every preflight-equivalent reset inside @layer base", () => {
    expect(layerStart).toBeGreaterThanOrEqual(0);
    expect(layerEnd).toBeGreaterThan(layerStart);

    for (const reset of [
      "box-sizing:border-box",
      "body{margin:0",
      "h1,h2,h3,h4,h5,h6,p,figure,blockquote,dl,dd{margin:0}",
      "img,video{max-width:100%;height:auto}",
      "img{display:block}",
    ]) {
      expect(layered).toContain(reset);
    }
  });

  it("leaves no margin reset unlayered to override margin utilities", () => {
    expect(unlayered).not.toContain("margin:0");
    expect(unlayered).not.toContain("height:auto");
  });

  it("keeps the paint gate and overlay geometry unlayered", () => {
    expect(unlayered).toContain("html.js-css-pending{visibility:hidden}");
    expect(unlayered).toContain("[data-loading-overlay]{");
  });
});
