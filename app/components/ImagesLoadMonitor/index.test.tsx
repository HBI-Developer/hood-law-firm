import { configureStore } from "@reduxjs/toolkit";
import { act, render } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import languageReducer from "~/store/slices/language";
import loadingReducer, { isLoading, markPendingNavigation } from "~/store/slices/loading";
import ImagesLoadMonitor from "./index";

const state = vi.hoisted(() => ({
  navigationState: "idle" as "idle" | "loading",
  pathname: "/en",
  imagesLoaded: true,
  trackerCalls: [] as unknown[],
}));

vi.mock("react-router", () => ({
  useNavigation: () => ({ state: state.navigationState }),
  useLocation: () => ({ pathname: state.pathname }),
}));

vi.mock("~/hooks/useImagesTracker", () => ({
  default: (options: unknown) => {
    state.trackerCalls.push(options);
    return { tracker: { current: null }, isLoaded: state.imagesLoaded };
  },
}));

function setup() {
  const store = configureStore({
    reducer: { language: languageReducer, loading: loadingReducer },
  });
  const view = render(
    <Provider store={store}>
      <ImagesLoadMonitor>
        <div />
      </ImagesLoadMonitor>
    </Provider>,
  );

  return {
    store,
    rerender: () =>
      view.rerender(
        <Provider store={store}>
          <ImagesLoadMonitor>
            <div />
          </ImagesLoadMonitor>
        </Provider>,
      ),
  };
}

describe("ImagesLoadMonitor", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    state.navigationState = "idle";
    state.pathname = "/en";
    state.imagesLoaded = true;
    state.trackerCalls.length = 0;
  });

  it("tracks only critical images outside the overlay with a 3s watchdog", () => {
    setup();

    expect(state.trackerCalls[0]).toEqual({
      criticalOnly: true,
      timeoutMs: 3000,
      ignoreSelector: "[data-loading-overlay]",
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps the overlay up for the full minimum display on a plain load", () => {
    const { store } = setup();

    act(() => vi.advanceTimersByTime(299));
    expect(store.getState().loading.loading).toBe(true);

    act(() => vi.advanceTimersByTime(1));
    expect(store.getState().loading.loading).toBe(false);
  });

  it("restarts the hide timer when a click loads again mid-display", () => {
    const { store } = setup();

    act(() => vi.advanceTimersByTime(100));
    act(() => store.dispatch(isLoading()));

    // The timer armed on the initial cycle used to fire here, hiding the
    // overlay before navigate() was called by NavLink.
    act(() => vi.advanceTimersByTime(200));
    expect(store.getState().loading.loading).toBe(true);

    act(() => vi.advanceTimersByTime(100));
    expect(store.getState().loading.loading).toBe(false);
  });

  it("does not hide while a click navigation is still pending", () => {
    const { store, rerender } = setup();

    // Settle the initial load, then simulate a NavLink click: the overlay
    // reopens and stays up well past its minimum display because navigate()
    // has not been called yet (NavLink's fade-in delay).
    act(() => vi.advanceTimersByTime(300));
    expect(store.getState().loading.loading).toBe(false);

    act(() => store.dispatch(markPendingNavigation()));
    act(() => vi.advanceTimersByTime(1000));
    expect(store.getState().loading.loading).toBe(true);
    expect(store.getState().loading.pendingNavigation).toBe(true);

    // The router confirms the navigation; from here the normal minimum
    // display after the pathname change governs the hide.
    act(() => {
      state.navigationState = "loading";
      rerender();
    });
    expect(store.getState().loading.pendingNavigation).toBe(false);

    act(() => {
      state.navigationState = "idle";
      state.pathname = "/en/about";
      rerender();
    });
    act(() => vi.advanceTimersByTime(299));
    expect(store.getState().loading.loading).toBe(true);

    act(() => vi.advanceTimersByTime(1));
    expect(store.getState().loading.loading).toBe(false);
  });

  it("waits for navigation to finish and for critical images", () => {
    const { store, rerender } = setup();
    state.imagesLoaded = false;
    rerender();

    act(() => vi.advanceTimersByTime(1000));
    expect(store.getState().loading.loading).toBe(true);

    act(() => {
      state.imagesLoaded = true;
      state.navigationState = "loading";
      rerender();
    });
    act(() => vi.advanceTimersByTime(1000));
    expect(store.getState().loading.loading).toBe(true);

    act(() => {
      state.navigationState = "idle";
      state.pathname = "/en/about";
      rerender();
    });
    act(() => vi.advanceTimersByTime(300));
    expect(store.getState().loading.loading).toBe(false);
  });

  it("dispatches isLoading when navigation starts loading on the same path", () => {
    const { store, rerender } = setup();
    state.imagesLoaded = false;
    rerender();
    const before = store.getState().loading.generation;

    state.navigationState = "loading";
    rerender();

    expect(store.getState().loading.generation).toBe(before + 1);
  });

  it("does not dispatch isLoading when navigation idles on the same path", () => {
    const { store, rerender } = setup();
    state.imagesLoaded = false;
    rerender();

    state.navigationState = "loading";
    rerender();
    const afterLoading = store.getState().loading.generation;
    expect(afterLoading).toBeGreaterThan(0);

    state.navigationState = "idle";
    rerender();

    expect(store.getState().loading.generation).toBe(afterLoading);
  });

  it("clears a click-pending flag when navigation idles on the same path", () => {
    const { store, rerender } = setup();

    state.navigationState = "loading";
    rerender();

    // A click lands in the same commit that idles the router: the pending
    // flag arrives together with navigation.state="idle", so the release
    // below is the only thing clearing it (while still "loading", the
    // isLoading() dispatch above would clear it instead).
    state.navigationState = "idle";
    act(() => store.dispatch(markPendingNavigation()));

    expect(store.getState().loading.pendingNavigation).toBe(false);
  });

  it("dispatches isLoading when only the pathname changes", () => {
    const { store, rerender } = setup();
    state.imagesLoaded = false;
    rerender();
    const before = store.getState().loading.generation;

    state.pathname = "/en/about";
    rerender();

    expect(store.getState().loading.generation).toBe(before + 1);
  });

  it("does not dispatch isLoading for an empty pathname", () => {
    const { store, rerender } = setup();
    state.imagesLoaded = false;
    rerender();
    const before = store.getState().loading.generation;

    state.pathname = "";
    rerender();

    expect(store.getState().loading.generation).toBe(before);
  });

  it("hides the remaining minimum display from when images became ready", () => {
    const { store, rerender } = setup();
    state.imagesLoaded = false;
    rerender();

    act(() => vi.advanceTimersByTime(200));
    state.imagesLoaded = true;
    rerender();

    act(() => vi.advanceTimersByTime(99));
    expect(store.getState().loading.loading).toBe(true);

    act(() => vi.advanceTimersByTime(1));
    expect(store.getState().loading.loading).toBe(false);
  });

  it("clears the hard-cap interval once loading settles", () => {
    const { store } = setup();

    act(() => vi.advanceTimersByTime(300));

    expect(store.getState().loading.loading).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("lifts the overlay at the hard cap even when images never load", () => {
    const { store, rerender } = setup();
    state.imagesLoaded = false;
    rerender();

    // Poll ticks land every 500ms; at exactly 8000ms the cap is not yet
    // exceeded, and the next tick lifts the overlay.
    act(() => vi.advanceTimersByTime(8499));
    expect(store.getState().loading.loading).toBe(true);

    act(() => vi.advanceTimersByTime(1));
    expect(store.getState().loading.loading).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not re-arm the hard-cap budget on repeated isLoading dispatches", () => {
    const { store, rerender } = setup();
    state.imagesLoaded = false;
    rerender();

    act(() => vi.advanceTimersByTime(7000));
    act(() => store.dispatch(isLoading()));
    act(() => vi.advanceTimersByTime(1499));
    expect(store.getState().loading.loading).toBe(true);

    act(() => vi.advanceTimersByTime(1));
    expect(store.getState().loading.loading).toBe(false);
  });

  it("resets the hard-cap budget after loading fully clears", () => {
    const { store, rerender } = setup();

    // First cycle settles normally via the minimum-display path.
    act(() => vi.advanceTimersByTime(300));
    expect(store.getState().loading.loading).toBe(false);

    // A second cycle gets a fresh 8s budget starting from its own start.
    state.imagesLoaded = false;
    rerender();
    act(() => store.dispatch(isLoading()));
    act(() => vi.advanceTimersByTime(8499));
    expect(store.getState().loading.loading).toBe(true);

    act(() => vi.advanceTimersByTime(1));
    expect(store.getState().loading.loading).toBe(false);
  });
});
