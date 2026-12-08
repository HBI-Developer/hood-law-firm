import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import useImagesTracker from "./useImagesTracker";

function TrackedImages({ sources }: { sources: string[] }) {
  const { tracker, isLoaded } = useImagesTracker();

  return (
    <div ref={tracker}>
      {sources.map((src, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static test fixtures
        <img key={index} src={src} alt="" />
      ))}
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

function NestedTrackedImage() {
  const { tracker, isLoaded } = useImagesTracker();

  return (
    <div ref={tracker}>
      <div>
        <img src="/nested-first.png" alt="" />
      </div>
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

function PreloadedImage() {
  const { tracker, isLoaded } = useImagesTracker();

  return (
    <div ref={tracker}>
      <img
        ref={(element) => {
          if (element) Object.defineProperty(element, "complete", { value: true });
        }}
        src="/cached.png"
        alt=""
      />
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

function LazyDefaultImage() {
  const { tracker, isLoaded } = useImagesTracker();

  return (
    <div ref={tracker}>
      <img src="/lazy.png" loading="lazy" alt="" />
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

function LazyImage() {
  const { tracker, isLoaded } = useImagesTracker({ criticalOnly: true });

  return (
    <div ref={tracker}>
      <img src="/lazy.png" loading="lazy" alt="" />
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

function CriticalImage({
  rect,
  criticalOnly = true,
}: {
  rect: Partial<DOMRect>;
  criticalOnly?: boolean;
}) {
  const { tracker, isLoaded } = useImagesTracker(criticalOnly ? { criticalOnly: true } : {});

  return (
    <div ref={tracker}>
      <img
        ref={(element) => {
          if (element) {
            element.getBoundingClientRect = () =>
              ({
                top: 0,
                bottom: 100,
                left: 0,
                right: 100,
                ...rect,
              }) as DOMRect;
          }
        }}
        src="/critical.png"
        alt=""
      />
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

function OffscreenImage() {
  const { tracker, isLoaded } = useImagesTracker({ criticalOnly: true });

  return (
    <div ref={tracker}>
      <img
        ref={(element) => {
          if (element) {
            element.getBoundingClientRect = () =>
              ({ top: 2000, bottom: 2100, left: 0, right: 100 }) as DOMRect;
          }
        }}
        src="/offscreen.png"
        alt=""
      />
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

function StalledImage() {
  const { tracker, isLoaded } = useImagesTracker({ timeoutMs: 1000 });

  return (
    <div ref={tracker}>
      <img src="/stalled.png" alt="" />
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

function WatchdogThenImage() {
  const { tracker, isLoaded } = useImagesTracker({ timeoutMs: 1000 });
  const [showLate, setShowLate] = useState(false);

  return (
    <div ref={tracker}>
      <img src="/stalled.png" alt="" />
      {showLate && <img src="/late.png" alt="" />}
      <button type="button" onClick={() => setShowLate(true)}>
        add
      </button>
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

function ImageWithOverlay() {
  const { tracker, isLoaded } = useImagesTracker({
    ignoreSelector: "[data-loading-overlay]",
  });

  return (
    <div ref={tracker}>
      <div data-loading-overlay="">
        <img src="/overlay-logo.png" alt="" />
      </div>
      <img data-testid="page-image" src="/page.png" alt="" />
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

function OverlayOnlyImage() {
  const { tracker, isLoaded } = useImagesTracker({
    ignoreSelector: "[data-loading-overlay]",
  });

  return (
    <div ref={tracker}>
      <div data-loading-overlay="">
        <img src="/overlay-logo.png" alt="" />
      </div>
      <span data-testid="status">{isLoaded ? "loaded" : "loading"}</span>
    </div>
  );
}

describe("useImagesTracker", () => {
  it("settles when every image finishes and makes no follow-up requests", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(() => Promise.reject());
    const { container } = render(<TrackedImages sources={["/a.png", "/b.png"]} />);
    const images = container.querySelectorAll("img");

    expect(screen.getByTestId("status")).toHaveTextContent("loading");

    fireEvent.load(images[0]);
    expect(screen.getByTestId("status")).toHaveTextContent("loading");

    fireEvent.error(images[1]);
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("does nothing when no container was attached", () => {
    const { result } = renderHook(() => useImagesTracker());

    expect(result.current.isLoaded).toBe(false);
  });

  it("starts settled when there are no images to track", () => {
    render(<TrackedImages sources={[]} />);

    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("picks up images added after the initial settle", async () => {
    const { container, rerender } = render(<TrackedImages sources={[]} />);
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");

    rerender(<TrackedImages sources={["/late.png"]} />);

    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("loading"));
    fireEvent.load(container.querySelector("img") as HTMLImageElement);
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("settles cached images without waiting for another event", () => {
    render(<PreloadedImage />);

    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("resets when an image src changes and settles again on load", async () => {
    const { container, rerender } = render(<TrackedImages sources={["/first.png"]} />);

    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("loading"));
    rerender(<TrackedImages sources={["/second.png"]} />);

    expect(screen.getByTestId("status")).toHaveTextContent("loading");
    fireEvent.load(container.querySelector("img") as HTMLImageElement);
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("settles when a pending image is removed", async () => {
    const { container, rerender } = render(<TrackedImages sources={["/a.png", "/b.png"]} />);
    const images = container.querySelectorAll("img");

    fireEvent.load(images[0]);
    expect(screen.getByTestId("status")).toHaveTextContent("loading");

    rerender(<TrackedImages sources={["/a.png"]} />);

    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("loaded"));
  });

  it("stays settled when an unchanged src attribute is rewritten", async () => {
    const { container } = render(<TrackedImages sources={["/a.png"]} />);
    const image = container.querySelector("img") as HTMLImageElement;

    fireEvent.load(image);
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");

    await act(async () => {
      image.setAttribute("src", "/a.png");
    });

    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("observes src changes on nested images", async () => {
    const { container } = render(<NestedTrackedImage />);
    const image = container.querySelector("img") as HTMLImageElement;

    fireEvent.load(image);
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");

    act(() => image.setAttribute("src", "/nested-second.png"));

    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("loading"));
  });

  it("critical mode ignores lazy images", () => {
    render(<LazyImage />);

    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("critical mode ignores offscreen images", () => {
    render(<OffscreenImage />);

    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("critical mode ignores images above, left of, and below the viewport", () => {
    const { unmount } = render(<CriticalImage rect={{ bottom: -1 }} />);
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
    unmount();

    const { unmount: unmountLeft } = render(
      <CriticalImage rect={{ left: window.innerWidth + 1, right: window.innerWidth + 100 }} />,
    );
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
    unmountLeft();

    render(<CriticalImage rect={{ left: -100, right: -1 }} />);
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("critical mode tracks an in-viewport image", () => {
    render(<CriticalImage rect={{}} />);

    expect(screen.getByTestId("status")).toHaveTextContent("loading");
  });

  it("critical mode honours the viewport boundaries", () => {
    const { unmount } = render(<CriticalImage rect={{ top: window.innerHeight }} />);
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
    unmount();

    const { unmount: unmountBottom } = render(<CriticalImage rect={{ top: -100, bottom: 0 }} />);
    expect(screen.getByTestId("status")).toHaveTextContent("loading");
    unmountBottom();

    const { unmount: unmountLeft } = render(
      <CriticalImage rect={{ left: window.innerWidth, right: window.innerWidth + 100 }} />,
    );
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
    unmountLeft();

    render(<CriticalImage rect={{ left: -100, right: 0 }} />);
    expect(screen.getByTestId("status")).toHaveTextContent("loading");
  });

  it("tracks lazy images unless critical mode is enabled", () => {
    render(<LazyDefaultImage />);

    expect(screen.getByTestId("status")).toHaveTextContent("loading");
  });

  it("tracks images by default even when they are offscreen", () => {
    render(<CriticalImage rect={{ top: 5000, bottom: 5100 }} criticalOnly={false} />);

    expect(screen.getByTestId("status")).toHaveTextContent("loading");
  });

  it("re-attaches an image that leaves and returns with the same src", async () => {
    const { container } = render(<TrackedImages sources={["/again.png"]} />);
    const image = container.querySelector("img") as HTMLImageElement;
    const wrapper = image.parentElement as HTMLDivElement;

    image.remove();
    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("loaded"));

    wrapper.appendChild(image);
    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("loading"));

    fireEvent.load(image);
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("detaches both listeners once an image settles", () => {
    const { container } = render(<TrackedImages sources={["/a.png"]} />);
    const image = container.querySelector("img") as HTMLImageElement;
    const remove = vi.spyOn(image, "removeEventListener");

    fireEvent.load(image);

    expect(remove).toHaveBeenCalledWith("load", expect.any(Function));
    expect(remove).toHaveBeenCalledWith("error", expect.any(Function));
  });

  it("detaches listeners when an image leaves the DOM", async () => {
    const { container, rerender } = render(<TrackedImages sources={["/a.png", "/b.png"]} />);
    const images = container.querySelectorAll("img");
    const remove = vi.spyOn(images[1], "removeEventListener");

    fireEvent.load(images[0]);
    rerender(<TrackedImages sources={["/a.png"]} />);

    await waitFor(() => expect(remove).toHaveBeenCalled());
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("ignores images inside an excluded overlay subtree", () => {
    render(<ImageWithOverlay />);

    expect(screen.getByTestId("status")).toHaveTextContent("loading");

    fireEvent.load(screen.getByTestId("page-image"));
    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("settles immediately when only excluded overlay images are present", () => {
    render(<OverlayOnlyImage />);

    expect(screen.getByTestId("status")).toHaveTextContent("loaded");
  });

  it("the watchdog settles a stalled image and keeps it settled", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<StalledImage />);
      expect(screen.getByTestId("status")).toHaveTextContent("loading");

      act(() => vi.advanceTimersByTime(1000));
      expect(screen.getByTestId("status")).toHaveTextContent("loaded");

      fireEvent.load(container.querySelector("img") as HTMLImageElement);
      expect(screen.getByTestId("status")).toHaveTextContent("loaded");
    } finally {
      vi.useRealTimers();
    }
  });

  it("stays settled when an image is added after the watchdog fired", async () => {
    vi.useFakeTimers();
    try {
      render(<WatchdogThenImage />);
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.getByTestId("status")).toHaveTextContent("loaded");

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "add" }));
      });

      expect(screen.getByTestId("status")).toHaveTextContent("loaded");
    } finally {
      vi.useRealTimers();
    }
  });
});
