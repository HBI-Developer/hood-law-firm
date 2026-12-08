import { describe, expect, it } from "vitest";
import { makeStore, store } from "./index";
import { setLanguage } from "./slices/language";
import { isLoaded, isLoading } from "./slices/loading";

describe("makeStore", () => {
  it("creates a fresh store with the initial state per call", () => {
    const first = makeStore(),
      second = makeStore();

    expect(first.getState()).toEqual({
      language: { locale: "en" },
      loading: { loading: true, generation: 0, pendingNavigation: false },
    });
    expect(first).not.toBe(second);
  });

  it("keeps stores independent so SSR never shares state across visitors", () => {
    const first = makeStore(),
      second = makeStore();

    first.dispatch(setLanguage("ar"));
    first.dispatch(isLoaded());

    expect(first.getState().language.locale).toBe("ar");
    expect(first.getState().loading).toEqual({
      loading: false,
      generation: 0,
      pendingNavigation: false,
    });
    expect(second.getState()).toEqual({
      language: { locale: "en" },
      loading: { loading: true, generation: 0, pendingNavigation: false },
    });
  });

  it("supports the full loading cycle through the combined reducer", () => {
    const instance = makeStore();

    instance.dispatch(isLoaded());
    instance.dispatch(isLoading());
    instance.dispatch(isLoading());

    expect(instance.getState().loading).toEqual({
      loading: true,
      generation: 2,
      pendingNavigation: false,
    });
  });

  it("exports a singleton store distinct from factory instances", () => {
    expect(store.getState()).toEqual(makeStore().getState());
    expect(store).not.toBe(makeStore());
  });
});
