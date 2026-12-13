# Mobile/WebKit diagnostics

Device emulation results are summarized in `../mobile-results.json` and the per-scan axe/visual JSON files:
- Projects: iPhone 13, Pixel 7, iPad (gen 7) — all Chromium.
- Real WebKit/Safari was **not** run: the host is not supported by Playwright and lacks the required WebKit libraries. This is an environment gap, not a clean result.
- Reproduced on every device: document scroll lock, axe violations (button-name, contrast, labels), and the blog duplicate `<main>`.
