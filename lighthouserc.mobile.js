/** Mobile Lighthouse (Moto G class, simulated 4G) against :3000 production build. */
const pages = [
  "http://localhost:3000/en",
  "http://localhost:3000/en/blog",
  "http://localhost:3000/en/contact",
  "http://localhost:3000/ar",
];

export default {
  ci: {
    collect: {
      url: pages,
      numberOfRuns: 1,
      settings: {
        preset: "desktop",
        formFactor: "mobile",
        onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
        throttlingMethod: "simulate",
        screenEmulation: {
          mobile: true,
          width: 412,
          height: 915,
          deviceScaleFactor: 1.75,
          disabled: false,
        },
        emulatedFormFactor: "mobile",
      },
    },
    upload: {
      target: "filesystem",
      outputDir: "reports/e2e/lighthouse-mobile",
      reportFilenamePattern: "lighthouse-%%URLID%%.json",
    },
    assert: {
      preset: "lighthouse:recommended",
      assertions: {
        "inspector-issues": "off",
        // Google reCAPTCHA on /en/contact intentionally sets third-party cookies.
        "third-party-cookies": "off",
        "unused-javascript": ["warn", { maxNumericValue: 150_000, maxLength: 10 }],
        "categories:performance": ["error", { minScore: 0.5 }],
        "categories:accessibility": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 0.9 }],
        "largest-contentful-paint": ["warn", { maxNumericValue: 5000 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.25 }],
        "total-byte-weight": ["warn", { maxNumericValue: 3_000_000 }],
      },
    },
  },
};
