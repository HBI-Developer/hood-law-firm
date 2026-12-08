import type { TFunction } from "i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { init } = vi.hoisted(() => ({ init: vi.fn() }));

vi.mock("i18next", () => ({
  default: {
    createInstance: () => ({ init }),
  },
}));

/** Fresh module state (empty instance cache) per test, so order never matters. */
async function loadGetFixedT() {
  vi.resetModules();
  const { getFixedT } = await import("./server");
  return getFixedT;
}

function requestWithPath(path: string) {
  return { headers: new Headers(), url: `https://example.com${path}` } as Request;
}

const fakeT = ((key: string) => `translated:${key}`) as TFunction;

beforeEach(() => {
  init.mockReset();
});

describe("getFixedT instance cache", () => {
  it("shares one initialization across concurrent first requests", async () => {
    const getFixedT = await loadGetFixedT();
    let settle: (value: TFunction) => void = () => {};
    init.mockImplementationOnce(
      () =>
        new Promise<TFunction>((resolve) => {
          settle = resolve;
        }),
    );

    const first = getFixedT(requestWithPath("/en/first")),
      second = getFixedT(requestWithPath("/en/second"));

    await vi.waitFor(() => expect(init).toHaveBeenCalledTimes(1));
    settle(fakeT);

    const [firstT, secondT] = await Promise.all([first, second]);
    expect(firstT).toBe(fakeT);
    expect(secondT).toBe(fakeT);
    expect(init).toHaveBeenCalledTimes(1);
    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({
        returnEmptyString: true,
        resources: {
          en: { translation: expect.anything() },
          ar: { translation: expect.anything() },
        },
      }),
    );
  });

  it("serves later requests from the cache without re-initializing", async () => {
    const getFixedT = await loadGetFixedT();
    init.mockResolvedValueOnce(fakeT);

    await expect(getFixedT(requestWithPath("/en/about"))).resolves.toBe(fakeT);
    await expect(getFixedT(requestWithPath("/en/blog"))).resolves.toBe(fakeT);
    expect(init).toHaveBeenCalledTimes(1);
  });

  it("evicts a failed initialization so later requests retry", async () => {
    const getFixedT = await loadGetFixedT();
    init.mockRejectedValueOnce(new Error("init failed"));

    await expect(getFixedT(requestWithPath("/ar/blog"))).rejects.toThrow("init failed");

    init.mockResolvedValueOnce(fakeT);
    await expect(getFixedT(requestWithPath("/ar/blog"))).resolves.toBe(fakeT);
    expect(init).toHaveBeenCalledTimes(2);
  });
});
