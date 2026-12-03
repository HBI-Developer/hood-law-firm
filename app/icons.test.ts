import { describe, expect, it } from "vitest";
import collections from "./icons.json";

describe("offline icon collection", () => {
  it("stores explicit dimensions for every icon", () => {
    for (const [prefix, icons] of Object.entries(collections)) {
      for (const [name, icon] of Object.entries(icons)) {
        expect(icon.width, `${prefix}:${name} width`).toBeTypeOf("number");
        expect(icon.height, `${prefix}:${name} height`).toBeTypeOf("number");
      }
    }
  });

  it("keeps non-square logos proportional", () => {
    expect(collections.logos["whatsapp-icon"]).toMatchObject({ width: 256, height: 258 });
    expect(collections.logos.recaptcha).toMatchObject({ width: 256, height: 244 });
  });
});
