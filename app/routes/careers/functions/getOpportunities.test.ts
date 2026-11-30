import { describe, expect, it } from "vitest";
import getOpportunities from "./getOpportunities";

describe("getOpportunities", () => {
  it("uses Arabic dual and plural forms at the right boundaries", () => {
    expect(getOpportunities(1, "ar")).toBe("فرصة واحدة");
    expect(getOpportunities(2, "ar")).toBe("فرصتان");
    expect(getOpportunities(3, "ar")).toBe("3 فرص");
    expect(getOpportunities(10, "ar")).toBe("10 فرص");
    expect(getOpportunities(11, "ar")).toBe("11 فرصة");
    expect(getOpportunities(0, "ar")).toBe("0 فرصة");
  });

  it("uses the singular English form only for one opportunity", () => {
    expect(getOpportunities(1, "en")).toBe("One opportunity");
    expect(getOpportunities(2, "en")).toBe("2 opportunities");
    expect(getOpportunities(0, "en")).toBe("0 opportunities");
  });
});
