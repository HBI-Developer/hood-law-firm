import { configureStore } from "@reduxjs/toolkit";
import { act, render } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import languageReducer from "~/store/slices/language";
import loadingReducer, { isLoading } from "~/store/slices/loading";
import ImagesLoadMonitor from "./index";

const state = vi.hoisted(() => ({
  navigationState: "idle" as "idle" | "loading",
  pathname: "/en",
  imagesLoaded: true,
}));

vi.mock("react-router", () => ({
  useNavigation: () => ({ state: state.navigationState }),
  useLocation: () => ({ pathname: state.pathname }),
}));

vi.mock("~/hooks/useImagesTracker", () => ({
  default: () => ({ tracker: { current: null }, isLoaded: state.imagesLoaded }),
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
});
