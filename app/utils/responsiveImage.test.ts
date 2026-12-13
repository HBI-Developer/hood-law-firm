import { describe, expect, it } from "vitest";
import { responsiveImageSources } from "./responsiveImage";

describe("responsiveImageSources", () => {
  it("maps a local hero image to sorted, deduped variants", () => {
    expect(responsiveImageSources("/images/home-hero.jpg", [1024, 480, 1024, 768])).toEqual({
      avifSrcSet:
        "/images/optimized/home-hero-480.avif 480w, /images/optimized/home-hero-768.avif 768w, /images/optimized/home-hero-1024.avif 1024w",
      webpSrcSet:
        "/images/optimized/home-hero-480.webp 480w, /images/optimized/home-hero-768.webp 768w, /images/optimized/home-hero-1024.webp 1024w",
    });
  });

  it("mirrors the articles-banners subpath", () => {
    const sources = responsiveImageSources("/images/articles-banners/foo.jpeg", [400, 800]);
    expect(sources?.avifSrcSet).toBe(
      "/images/optimized/articles-banners/foo-400.avif 400w, /images/optimized/articles-banners/foo-800.avif 800w",
    );
  });

  it("returns null for external and non-raster sources", () => {
    expect(responsiveImageSources("https://images.unsplash.com/photo-1", [800])).toBeNull();
    expect(responsiveImageSources("/images/logo.svg", [800])).toBeNull();
    expect(responsiveImageSources("/images/home-hero.jpg", [])).toBeNull();
    expect(responsiveImageSources("/images/home-hero.jpg", [-1, 1.5])).toBeNull();
  });
});
