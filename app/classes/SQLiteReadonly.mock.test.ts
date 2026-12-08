import { describe, expect, it, vi } from "vitest";

const { dbFake, updateSpy } = vi.hoisted(() => {
  const updateSpy = vi.fn();
  return { updateSpy, dbFake: { update: updateSpy } };
});

vi.mock("~/databases/config.server", () => ({ db: dbFake, dbWritable: false }));

const SQLite = (await import("./SQLite.server")).default;

describe("SQLite.incrementArticleViews on a read-only database", () => {
  it("serves the stored count sentinel instead of writing", async () => {
    const store = new SQLite();

    await expect(store.incrementArticleViews(4)).resolves.toEqual([null, false]);
    expect(updateSpy).not.toHaveBeenCalled();
  });
});
