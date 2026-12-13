/** Lighthouse CI runs against `pnpm start` on :3000 (production build). */
const pages = [
  "http://localhost:3000/en",
  "http://localhost:3000/en/blog",
  "http://localhost:3000/en/contact",
  "http://localhost:3000/en/careers",
  "http://localhost:3000/ar",
];

export default {
  ci: {
    collect: {
      url: pages,
      numberOfRuns: 1,
      settings: {
        preset: "desktop",
        onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
        throttlingMethod: "simulate",
      },
    },
    upload: {
      target: "filesystem",
      outputDir: "reports/e2e/lighthouse",
      reportFilenamePattern: "lighthouse-%%URLID%%.json",
    },
    assert: {
      preset: "lighthouse:recommended",
      assertions: {
        // Fires on react-aria's caught eval feature-probe; CSP probe test
        // (tests/security/csp-probe.spec.ts) proves it is the only violation.
        "inspector-issues": "off",
        // Google reCAPTCHA on /en/contact intentionally sets third-party cookies.
        "third-party-cookies": "off",
        // Shared-chunk architecture: each route uses a subset of the common
        // components chunk. Warn past ~150 KiB wasted instead of failing.
        "unused-javascript": ["warn", { maxNumericValue: 150_000, maxLength: 10 }],
        "categories:performance": ["error", { minScore: 0.7 }],
        "categories:accessibility": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 0.9 }],
        "first-contentful-paint": ["warn", { maxNumericValue: 2500 }],
        "largest-contentful-paint": ["warn", { maxNumericValue: 3000 }],
        "cumulative-layout-shift": ["warn", { maxNumericValue: 0.1 }],
        "total-byte-weight": ["warn", { maxNumericValue: 3_000_000 }],
      },
    },
  },
};
