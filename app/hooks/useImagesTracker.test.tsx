import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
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
});
