import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFormDraft } from "./useFormDraft";

interface DraftValues {
  firstName: string;
  resume?: File | null;
}

function wrapperFor(path: string) {
  // biome-ignore lint/correctness/noComponentHookFactories: test-only wrapper factory; each call intentionally mounts a fresh memory router
  return function Wrapper({ children }: { children: ReactNode }) {
    const router = createMemoryRouter([{ path: "*", element: <>{children}</> }], {
      initialEntries: [path],
    });
    return <RouterProvider router={router} />;
  };
}

const wrapper = wrapperFor("/");

function useDraftForm(options: { select?: boolean } = {}) {
  const form = useForm<DraftValues>({ defaultValues: { firstName: "" } });
  const { clearDraft } = useFormDraft<DraftValues>({
    storageKey: "test-draft",
    watch: form.watch,
    reset: form.reset,
    ...(options.select === false
      ? {}
      : { select: (values: DraftValues) => ({ firstName: values.firstName }) }),
  });
  return { ...form, clearDraft };
}

describe("useFormDraft", () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.useRealTimers();
  });

  it("restores a stored draft on mount", () => {
    sessionStorage.setItem("draft:test-draft:/", JSON.stringify({ firstName: "Ada" }));
    const { result } = renderHook(() => useDraftForm(), { wrapper });
    expect(result.current.getValues("firstName")).toBe("Ada");
  });

  it("persists changes (debounced, selected fields only) and clears on demand", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useDraftForm(), { wrapper });

    act(() => {
      result.current.setValue("firstName", "Grace", { shouldDirty: true });
    });
    await act(async () => {
      vi.advanceTimersByTime(350);
    });

    const raw = sessionStorage.getItem("draft:test-draft:/");
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw as string)).toEqual({ firstName: "Grace" });

    act(() => result.current.clearDraft());
    expect(sessionStorage.getItem("draft:test-draft:/")).toBeNull();
  });

  it("cancels a pending debounced write when cleared", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useDraftForm(), { wrapper });

    act(() => {
      result.current.setValue("firstName", "Grace", { shouldDirty: true });
    });
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Clear while the write is still pending (as on successful submit):
    // the scheduled write must not resurrect the submitted values.
    act(() => result.current.clearDraft());
    await act(async () => {
      vi.advanceTimersByTime(350);
    });

    expect(sessionStorage.getItem("draft:test-draft:/")).toBeNull();
  });

  it("ignores a corrupt stored draft", () => {
    sessionStorage.setItem("draft:test-draft:/", "{not json");
    const { result } = renderHook(() => useDraftForm(), { wrapper });
    expect(result.current.getValues("firstName")).toBe("");
  });

  it.each(["{}", "null", "42", "[]"])("does not reset from a %s stored draft", (raw) => {
    sessionStorage.setItem("draft:test-draft:/", raw);
    const { result } = renderHook(() => useDraftForm(), { wrapper });

    expect(result.current.getValues()).toEqual({ firstName: "" });
  });

  it("does not apply a stored non-object draft", () => {
    sessionStorage.setItem("draft:test-draft:/", JSON.stringify("hello"));
    const { result } = renderHook(() => useDraftForm(), { wrapper });

    expect(result.current.getValues("firstName")).toBeFalsy();
  });

  it("ignores a draft scoped to a different path", () => {
    sessionStorage.setItem("draft:test-draft:/", JSON.stringify({ firstName: "RootDraft" }));
    sessionStorage.setItem(
      "draft:test-draft:/contact",
      JSON.stringify({ firstName: "ContactDraft" }),
    );

    const atRoot = renderHook(() => useDraftForm(), { wrapper: wrapperFor("/") });
    expect(atRoot.result.current.getValues("firstName")).toBe("RootDraft");
    atRoot.unmount();

    const atContact = renderHook(() => useDraftForm(), { wrapper: wrapperFor("/contact") });
    expect(atContact.result.current.getValues("firstName")).toBe("ContactDraft");
  });

  it("swallows storage failures while restoring and clearing", () => {
    const getSpy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage unavailable");
    });
    try {
      const restored = renderHook(() => useDraftForm(), { wrapper });
      expect(restored.result.current.getValues()).toEqual({ firstName: "" });
      restored.unmount();
    } finally {
      getSpy.mockRestore();
    }

    const removeSpy = vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("storage unavailable");
    });
    try {
      const { result } = renderHook(() => useDraftForm(), { wrapper });
      expect(() => act(() => result.current.clearDraft())).not.toThrow();
    } finally {
      removeSpy.mockRestore();
    }
  });

  it("re-arms the debounce on rapid changes and writes only the last value", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useDraftForm(), { wrapper });

    act(() => {
      result.current.setValue("firstName", "Ada", { shouldDirty: true });
    });
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    act(() => {
      result.current.setValue("firstName", "Grace", { shouldDirty: true });
    });
    await act(async () => {
      vi.advanceTimersByTime(299);
    });
    expect(sessionStorage.getItem("draft:test-draft:/")).toBeNull();

    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(JSON.parse(sessionStorage.getItem("draft:test-draft:/") as string)).toEqual({
      firstName: "Grace",
    });
  });

  it("persists full values when no select is provided", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useDraftForm({ select: false }), { wrapper });

    act(() => {
      result.current.setValue("firstName", "Grace", { shouldDirty: true });
    });
    await act(async () => {
      vi.advanceTimersByTime(350);
    });

    expect(JSON.parse(sessionStorage.getItem("draft:test-draft:/") as string)).toEqual({
      firstName: "Grace",
    });
  });

  it("swallows storage failures while persisting", async () => {
    vi.useFakeTimers();
    const setSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    try {
      const { result } = renderHook(() => useDraftForm(), { wrapper });

      act(() => {
        result.current.setValue("firstName", "Grace", { shouldDirty: true });
      });
      await act(async () => {
        vi.advanceTimersByTime(350);
      });

      expect(sessionStorage.getItem("draft:test-draft:/")).toBeNull();
    } finally {
      setSpy.mockRestore();
    }
  });

  it("does not write after unmount, even if the form keeps changing", async () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useDraftForm(), { wrapper });
    const setValue = result.current.setValue;

    act(() => {
      setValue("firstName", "Ada", { shouldDirty: true });
    });
    unmount();

    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(sessionStorage.getItem("draft:test-draft:/")).toBeNull();

    act(() => {
      setValue("firstName", "Grace", { shouldDirty: true });
    });
    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(sessionStorage.getItem("draft:test-draft:/")).toBeNull();
  });
});
