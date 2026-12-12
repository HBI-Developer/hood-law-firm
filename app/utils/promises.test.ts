import { describe, expect, it, vi } from "vitest";
import { ignorePromise, safePlay } from "./promises";

describe("ignorePromise", () => {
  it("reports rejected fire-and-forget promises with their context", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = new Error("boom");

    ignorePromise(Promise.reject(error), "test task");
    await vi.waitFor(() => expect(warn).toHaveBeenCalledWith("[test task] rejected:", error));
  });

  it("uses 'background task' as the default context", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    ignorePromise(Promise.reject(new Error("boom")));
    await vi.waitFor(() => expect(warn.mock.calls[0]?.[0]).toBe("[background task] rejected:"));
  });

  it("stays silent for resolved promises", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    ignorePromise(Promise.resolve("ok"), "test task");
    await Promise.resolve();
    await Promise.resolve();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("safePlay", () => {
  it("ignores a missing video element", () => {
    expect(() => safePlay(null)).not.toThrow();
  });

  it("calls play and reports autoplay rejections", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const play = vi.fn(() => Promise.reject(new Error("blocked")));
    const video = { play } as unknown as HTMLVideoElement;

    safePlay(video);
    expect(play).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(warn.mock.calls[0]?.[0]).toBe("[video.play] rejected:"));
  });

  it("does not warn when playback is aborted (pause or unmount)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const play = vi.fn(() => Promise.reject(new DOMException("aborted", "AbortError")));

    safePlay({ play } as unknown as HTMLVideoElement);
    await Promise.resolve();
    await Promise.resolve();
    expect(warn).not.toHaveBeenCalled();
  });

  it("does not warn when the browser cannot decode the source", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const play = vi.fn(() => Promise.reject(new DOMException("unsupported", "NotSupportedError")));

    safePlay({ play } as unknown as HTMLVideoElement);
    await Promise.resolve();
    await Promise.resolve();
    expect(warn).not.toHaveBeenCalled();
  });

  it("does not warn when playback resolves", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const play = vi.fn(() => Promise.resolve());

    safePlay({ play } as unknown as HTMLVideoElement);
    await Promise.resolve();
    await Promise.resolve();
    expect(warn).not.toHaveBeenCalled();
  });
});
