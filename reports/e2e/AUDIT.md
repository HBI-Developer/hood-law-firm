# Hood Law Firm — Integration / E2E / Perf / Security Audit

Generated: 2026-12-13T12:48:31.597Z · Suites: Playwright · Lighthouse CI · OWASP ZAP (zaproxy container)

## Suite results

| Suite | Result | Evidence |
|---|---|---|
| core (integration+functional+a11y+visual+edge) | passed=345 failed=0 flaky=0 skipped=6 | results.json |
| mobile/WebKit | passed=275 failed=0 flaky=0 skipped=15 | mobile-results.json |
| performance (3G/CPU) | passed=56 failed=0 flaky=0 skipped=0 | perf-results.json |
| monkey (gremlins) | passed=18 failed=0 flaky=0 skipped=8 | monkey-results.json |
| security (ZAP Playwright) | passed=13 failed=0 flaky=0 skipped=0 | security/results.json |

## Notes

- Web-vitals sample: last 48 rows of 48 cumulative.
- ZAP alerts: 482 total ({"Informational":381,"Low":59,"Medium":42}).
- ZAP baseline (container, /en): 8 rule(s) warned, 0 FAIL — Sub Resource Integrity Attribute Missing ×5; Timestamp Disclosure - Unix ×2; X-Content-Type-Options Header Missing ×4; Information Disclosure - Sensitive Information in URL ×1; Information Disclosure - Suspicious Comments ×1; Modern Web Application ×2; Session Management Response Identified ×10; User Controllable HTML Element Attribute (Potential XSS) ×1.

## Production-impacting findings (23)

### [LOW] mobile/UX — Recorded diagnostic: keyboard-contact (10 file(s))

Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.

Evidence: `mobile/keyboard-contact-mobile-ipad.json`

### [LOW] mobile/UX — Recorded diagnostic: landscape-contact (10 file(s))

Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.

Evidence: `mobile/landscape-contact-mobile-ipad.json`

### [LOW] mobile/UX — Recorded diagnostic: landscape-dialog (10 file(s))

Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.

Evidence: `mobile/landscape-dialog-mobile-ipad.json`

### [LOW] mobile/UX — Recorded diagnostic: media-failure (10 file(s))

Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.

Evidence: `mobile/media-failure-mobile-ipad.json`

### [LOW] mobile/UX — Recorded diagnostic: orientation (80 file(s))

Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.

Evidence: `mobile/orientation-mobile-ipad-ar-.json`

### [LOW] mobile/UX — Mobile CLS ≥ 0.20 recorded on 3 run(s) (within 0.30 mobile budget)

Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.

Evidence: `mobile/perf-cls-perf-mobile-iphone13-en-blog-slow-3g.json`

### [LOW] mobile/UX — Recorded diagnostic: rtl-menu (4 file(s))

Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.

Evidence: `mobile/rtl-menu-mobile-iphone-se.json`

### [LOW] mobile/UX — Recorded diagnostic: rtl-switch (10 file(s))

Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.

Evidence: `mobile/rtl-switch-mobile-ipad.json`

### [LOW] mobile/UX — Recorded diagnostic: touch-scroll (7 file(s))

Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.

Evidence: `mobile/touch-scroll-mobile-ipad.json`

### [LOW] mobile/UX — Recorded diagnostic: upload-careers (10 file(s))

Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.

Evidence: `mobile/upload-careers-mobile-ipad.json`

### [LOW] lighthouse — Lighthouse audit failed: Issues were logged in the `Issues` panel in Chrome Devtools on http://localhost:3000/ar

audit=inspector-issues displayValue=n/a

Evidence: `lighthouse/lighthouse-ar.json`

### [LOW] lighthouse — Lighthouse audit failed: Issues were logged in the `Issues` panel in Chrome Devtools on http://localhost:3000/en/blog

audit=inspector-issues displayValue=n/a

Evidence: `lighthouse/lighthouse-en-blog.json`

### [LOW] lighthouse — Lighthouse audit failed: Issues were logged in the `Issues` panel in Chrome Devtools on http://localhost:3000/en/careers

audit=inspector-issues displayValue=n/a

Evidence: `lighthouse/lighthouse-en-careers.json`

### [LOW] lighthouse — Lighthouse audit failed: Issues were logged in the `Issues` panel in Chrome Devtools on http://localhost:3000/en/contact

audit=inspector-issues displayValue=n/a

Evidence: `lighthouse/lighthouse-en-contact.json`

### [LOW] lighthouse — Lighthouse audit failed: Issues were logged in the `Issues` panel in Chrome Devtools on http://localhost:3000/en

audit=inspector-issues displayValue=n/a

Evidence: `lighthouse/lighthouse-en.json`

### [LOW] security — CSP: Wildcard Directive ×37 (known false positive / not applicable)

e.g. http://169.254.1.2:3000/en evidence=default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'nonce-M/s/bh5y0LjoIZzjwfgOAg==' 'strict-d

Evidence: `security/alerts.json`

### [LOW] security — Sub Resource Integrity Attribute Missing ×5 (known false positive / not applicable)

e.g. http://169.254.1.2:3000/en/service/corporate evidence=<link rel="preload" as="image" href="https://images.unsplash.com/photo-1601041084273-6114cad589d5?q=80&amp;w=870&amp;auto=format&amp;fit=crop&amp;ixlib=rb-4.1.0

Evidence: `security/alerts.json`

### [LOW] security — ZAP baseline: Sub Resource Integrity Attribute Missing ×5

Passive baseline heuristic on /en only; corroborate against security/alerts.json before treating as a defect. See rule description in baseline.json.

Evidence: `security/baseline/baseline.json`

### [LOW] security — ZAP baseline: Information Disclosure - Sensitive Information in URL ×1

Passive baseline heuristic on /en only; corroborate against security/alerts.json before treating as a defect. See rule description in baseline.json.

Evidence: `security/baseline/baseline.json`

### [LOW] security — ZAP baseline: Information Disclosure - Suspicious Comments ×1

Passive baseline heuristic on /en only; corroborate against security/alerts.json before treating as a defect. See rule description in baseline.json.

Evidence: `security/baseline/baseline.json`

### [LOW] security — ZAP baseline: Modern Web Application ×2

Passive baseline heuristic on /en only; corroborate against security/alerts.json before treating as a defect. See rule description in baseline.json.

Evidence: `security/baseline/baseline.json`

### [LOW] security — ZAP baseline: Session Management Response Identified ×10

Passive baseline heuristic on /en only; corroborate against security/alerts.json before treating as a defect. See rule description in baseline.json.

Evidence: `security/baseline/baseline.json`

### [LOW] security — ZAP baseline: User Controllable HTML Element Attribute (Potential XSS) ×1

Passive baseline heuristic on /en only; corroborate against security/alerts.json before treating as a defect. See rule description in baseline.json.

Evidence: `security/baseline/baseline.json`

## Artifacts

```
reports/e2e/results.json            core suite (incl. edge + visual-regression)
reports/e2e/mobile-results.json     mobile / WebKit matrix
reports/e2e/perf-results.json       3G + CPU-throttled web-vitals runs
reports/e2e/monkey-results.json     gremlins fuzz runs
reports/e2e/security/results.json   ZAP Playwright suite
reports/e2e/security/alerts.json    ZAP alerts (full inventory)
reports/e2e/security/baseline/      ZAP baseline scan (container)
reports/e2e/lighthouse/             desktop LHRs
reports/e2e/lighthouse-mobile/      mobile LHRs
reports/e2e/axe/                    axe violation scans
reports/e2e/findings.json           machine-readable triage (this run)
```
