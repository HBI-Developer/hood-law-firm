#!/usr/bin/env bash
# Generates AVIF/WebP responsive variants of the hero and article banner
# images into public/images/optimized/ (mirroring the source subpath).
# Consumed via app/utils/responsiveImage.ts. Run: pnpm images
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC_DIR="$ROOT/public/images"
OUT_DIR="$SRC_DIR/optimized"
mkdir -p "$OUT_DIR/articles-banners"

encode() {
  local src="$1" width="$2" rel="$3"
  local base="$OUT_DIR/${rel%.*}-$width"
  local src_width
  src_width="$(ffprobe -v error -select_streams v:0 -show_entries stream=width -of csv=p=0 "$src")"
  [ "$width" -le "$src_width" ] || return 0
  ffmpeg -y -loglevel error -i "$src" -vf "scale=$width:-2" -frames:v 1 \
    -c:v libsvtav1 -preset 6 -crf 32 -still-picture 1 "$base.avif"
  ffmpeg -y -loglevel error -i "$src" -vf "scale=$width:-2" -frames:v 1 \
    -c:v libwebp -quality 75 "$base.webp"
  echo "generated $base"
}

# Hero (LCP image on home, up to 2000w)
for width in 480 768 1024 1440 2000; do
  encode "$SRC_DIR/home-hero.jpg" "$width" "home-hero.jpg"
done

# Article banners (blog cards + article detail hero)
for img in "$SRC_DIR"/articles-banners/*; do
  rel="articles-banners/$(basename "$img")"
  for width in 400 800 1200; do
    encode "$img" "$width" "$rel"
  done
done
