# Submission Security: reCAPTCHA + Email Classification

> Flow id: `submission-security` · Diagram: [`graphs/submission-security.png`](graphs/submission-security.png) · Mermaid source: [`graphs/submission-security.mmd`](graphs/submission-security.mmd)

## Entry point

- app/services/submission.server.ts — verifyRecaptchaDetailed(), sendEmailDetailed() (called by both form actions)

## Associated files

- `app/services/submission.server.ts`
- `app/utils/escapeHtml.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `MAX_SUBMISSION_BODY_BYTES` | `app/services/submission.server.ts` |
| `identityFromFormData` | `app/services/submission.server.ts` |
| `validationFailure` | `app/services/submission.server.ts` |
| `isPayloadTooLarge` | `app/services/submission.server.ts` |
| `payloadTooLargeResponse` | `app/services/submission.server.ts` |
| `rateLimitedResponse` | `app/services/submission.server.ts` |
| `emailFailureResponse` | `app/services/submission.server.ts` |
| `recaptchaFailureResponse` | `app/services/submission.server.ts` |
| `verifyRecaptchaDetailed` | `app/services/submission.server.ts` |
| `verifyRecaptcha` | `app/services/submission.server.ts` |
| `sendEmailDetailed` | `app/services/submission.server.ts` |
| `sendEmail` | `app/services/submission.server.ts` |
| `escapeHtml` | `app/utils/escapeHtml.ts` |

## Execution flow diagram

```text
ENTRY: app/services/submission.server.ts — verifyRecaptchaDetailed(), sendEmailDetailed() (called by both form actions)
+-- verifyRecaptchaDetailed: missing RECAPTCHA_SECRET_KEY -> dev fail-open {ok:true} + console.error; production {ok:false,'misconfigured'}
+-- POST siteverify via fetchWithTimeout (5s, 2 retries); non-2xx -> 'unavailable'
+-- human = success && score>=0.5 && (no expectedAction || action matches); else invalid/missing-secret error-codes -> 'misconfigured', otherwise 'bot'
+-- Network/throw -> 'unavailable' (fail closed)
+-- sendEmailDetailed: missing BREVO_API_KEY -> 'not_configured'; else BrevoClient.sendTransacEmail wrapped in withTimeout(10s)
+-- brevoFailureReason(error): 'timed out' substring -> timeout; statusCode/status/status_code 401/403->auth_failed, 429->rate_limited, 400/422->sender_rejected, other numeric->delivery_failed; TypeError/network-regex (ECONN/ENOTFOUND/fetch failed)->unavailable; fallback delivery_failed
+-- Response mappers: recaptchaFailureResponse bot->403, unavailable/misconfigured->503; emailFailureResponse maps each reason to 502/503 + stable client code
`- identityFromFormData extracts the 4 shared identity fields; escapeHtml sanitizes every interpolated value in email HTML
`-- END

Error / edge branches:
  * Score boundary: >=0.5 passes (tested at boundary)
  * Expected-action mismatch counts as bot (403, user told to retry)
```

## Execution summary

1. verifyRecaptchaDetailed: missing RECAPTCHA_SECRET_KEY -> dev fail-open {ok:true} + console.error; production {ok:false,'misconfigured'}
2. POST siteverify via fetchWithTimeout (5s, 2 retries); non-2xx -> 'unavailable'
3. human = success && score>=0.5 && (no expectedAction || action matches); else invalid/missing-secret error-codes -> 'misconfigured', otherwise 'bot'
4. Network/throw -> 'unavailable' (fail closed)
5. sendEmailDetailed: missing BREVO_API_KEY -> 'not_configured'; else BrevoClient.sendTransacEmail wrapped in withTimeout(10s)
6. brevoFailureReason(error): 'timed out' substring -> timeout; statusCode/status/status_code 401/403->auth_failed, 429->rate_limited, 400/422->sender_rejected, other numeric->delivery_failed; TypeError/network-regex (ECONN/ENOTFOUND/fetch failed)->unavailable; fallback delivery_failed
7. Response mappers: recaptchaFailureResponse bot->403, unavailable/misconfigured->503; emailFailureResponse maps each reason to 502/503 + stable client code
8. identityFromFormData extracts the 4 shared identity fields; escapeHtml sanitizes every interpolated value in email HTML

Error / edge branches:

- Score boundary: >=0.5 passes (tested at boundary)
- Expected-action mismatch counts as bot (403, user told to retry)

## Mermaid chart

```mermaid
flowchart TD
    S0["verifyRecaptchaDetailed: missing RECAPTCHA_SECRET_KEY -> dev fail-open {..."]
    S1["POST siteverify via fetchWithTimeout (5s, 2 retries); non-2xx -> 'unavai..."]
    S2["human = success && score>=0.5 && (no expectedAction || action matches); ..."]
    S3["Network/throw -> 'unavailable' (fail closed)"]
    S4["sendEmailDetailed: missing BREVO_API_KEY -> 'not_configured'; else Brevo..."]
    S5["brevoFailureReason(error): 'timed out' substring -> timeout; statusCode/..."]
    S6["Response mappers: recaptchaFailureResponse bot->403, unavailable/misconf..."]
    S7["identityFromFormData extracts the 4 shared identity fields; escapeHtml s..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> S7
    S7 --> END(["done"])
    S7 -. edge .-> B0["Score boundary: >=0.5 passes (tested at boundary)"]
    S7 -. edge .-> B1["Expected-action mismatch counts as bot (403, user told to retry)"]
```

Rendered image: [`graphs/submission-security.png`](graphs/submission-security.png) (regenerate with `mmdc -i graphs/submission-security.mmd -o graphs/submission-security.png`).

## Extraneous elements, observations & potentially missing steps

- EXTRENOUS: boolean wrappers verifyRecaptcha() and sendEmail() have ZERO production callers (grep-verified); only submission.server.test.ts exercises them. Kept 'for existing callers/tests' per comments — candidates for removal with their tests.
- Error classification depends on substring matching ('timed out', network regex) against vendor SDK messages — brittle across SDK upgrades; statusCode fields are checked first where present.
- Dev fail-open on missing reCAPTCHA secret: correct locally, dangerous if NODE_ENV is mis-set in a deployed environment (then it also fails open).
- Full vendor errors are logged server-side only; clients get stable codes — good, but Brevo error objects may include message bodies in logs (PII-adjacent).

## Tooling evidence

code2flow edges: verifyRecaptchaDetailed->fetchWithTimeout, sendEmailDetailed->BrevoClient/withTimeout/brevoFailureReason.
