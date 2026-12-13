# Form Validation Schemas (client + server)

> Flow id: `form-validation` · Diagram: [`graphs/form-validation.png`](graphs/form-validation.png) · Mermaid source: [`graphs/form-validation.mmd`](graphs/form-validation.mmd)

## Entry point

- app/constants.ts CHECK_*_SCHEMA (built from app/utils/validation.ts fields)
- app/utils/validation.server.ts strictPhoneField (server actions only)

## Associated files

- `app/utils/validation.server.ts`
- `app/utils/validation.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `strictPhoneField` | `app/utils/validation.server.ts` |
| `recaptchaField` | `app/utils/validation.ts` |
| `nameField` | `app/utils/validation.ts` |
| `emailField` | `app/utils/validation.ts` |
| `messageField` | `app/utils/validation.ts` |
| `subjectField` | `app/utils/validation.ts` |
| `coverLetterField` | `app/utils/validation.ts` |
| `phoneField` | `app/utils/validation.ts` |

## Execution flow diagram

```text
ENTRY: app/constants.ts CHECK_*_SCHEMA (built from app/utils/validation.ts fields)
  also: app/utils/validation.server.ts strictPhoneField (server actions only)
+-- Shared field rules normalize FIRST (NFC, strip zero-width/BOM invisibles, collapse whitespace) then check length/content — whitespace-only input fails min rules on the cleaned value
+-- hasDisallowedChars rejects bidi controls and Cf/Cc format/control chars (ZWNJ/ZWJ explicitly allowed for Arabic/Persian names)
+-- nameField: 2..256 chars + must contain a letter; emailField: <=254 + zod email; messageField: 10..5000, line breaks preserved; subjectField <=100; coverLetterField optional, whitespace-only -> undefined
+-- phoneField (client): format-only E.164 regex ^\+[1-9]\d{6,14}$ — libphonenumber metadata (~200kB) intentionally NOT shipped to browser
+-- Server actions extend schemas: phone -> strictPhoneField (isValidPhoneNumber), recaptchaToken -> recaptchaField (<=8192), jobs add trimmed job string 1..200
+-- Resume schema refine: File instance, <=5MB (MAXIMUM_PDF_RESUME_SIZE), MIME application/pdf — server re-verifies signature bytes in careers action (validateFile/isPDF)
`- validationFailure() flattens ZodError to per-field code arrays -> 400 {status:'validation_failed'}
`-- END

Error / edge branches:
  * Invalid input -> field codes map client-side to translated messages (errors.<code> keys)
  * Client phone passes format but fails libphonenumber -> server 400 invalid_phone (only server can catch)
```

## Execution summary

1. Shared field rules normalize FIRST (NFC, strip zero-width/BOM invisibles, collapse whitespace) then check length/content — whitespace-only input fails min rules on the cleaned value
2. hasDisallowedChars rejects bidi controls and Cf/Cc format/control chars (ZWNJ/ZWJ explicitly allowed for Arabic/Persian names)
3. nameField: 2..256 chars + must contain a letter; emailField: <=254 + zod email; messageField: 10..5000, line breaks preserved; subjectField <=100; coverLetterField optional, whitespace-only -> undefined
4. phoneField (client): format-only E.164 regex ^\+[1-9]\d{6,14}$ — libphonenumber metadata (~200kB) intentionally NOT shipped to browser
5. Server actions extend schemas: phone -> strictPhoneField (isValidPhoneNumber), recaptchaToken -> recaptchaField (<=8192), jobs add trimmed job string 1..200
6. Resume schema refine: File instance, <=5MB (MAXIMUM_PDF_RESUME_SIZE), MIME application/pdf — server re-verifies signature bytes in careers action (validateFile/isPDF)
7. validationFailure() flattens ZodError to per-field code arrays -> 400 {status:'validation_failed'}

Error / edge branches:

- Invalid input -> field codes map client-side to translated messages (errors.<code> keys)
- Client phone passes format but fails libphonenumber -> server 400 invalid_phone (only server can catch)

## Mermaid chart

```mermaid
flowchart TD
    S0["Shared field rules normalize FIRST (NFC, strip zero-width/BOM invisibles..."]
    S1["hasDisallowedChars rejects bidi controls and Cf/Cc format/control chars ..."]
    S2["nameField: 2..256 chars + must contain a letter; emailField: <=254 + zod..."]
    S3["phoneField (client): format-only E.164 regex ^\+[1-9]\d{6,14}$ — libphon..."]
    S4["Server actions extend schemas: phone -> strictPhoneField (isValidPhoneNu..."]
    S5["Resume schema refine: File instance, <=5MB (MAXIMUM_PDF_RESUME_SIZE), MI..."]
    S6["validationFailure() flattens ZodError to per-field code arrays -> 400 {s..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> END(["done"])
    S6 -. edge .-> B0["Invalid input -> field codes map client-side to translated messages (err..."]
    S6 -. edge .-> B1["Client phone passes format but fails libphonenumber -> server 400 invali..."]
```

Rendered image: [`graphs/form-validation.png`](graphs/form-validation.png) (regenerate with `mmdc -i graphs/form-validation.mmd -o graphs/form-validation.png`).

## Extraneous elements, observations & potentially missing steps

- CHECK_JOB_APPLICATION_SCHEMA.resume refines run in browser too (constants.ts imported app-wide) — browser File checks are advisory; server validateFile is authoritative.
- coverLetterField's union-of-undefined keeps RHF input/output types distinct (consts.ts types ApplicationFormInput vs Output) — subtle, well-commented.
- Unknown error codes from server fall back to t(`errors.${code}`) rendering the raw key if a translation is missing (see useFormSubmitFeedback).

## Tooling evidence

code2flow: schema.extend() edges in both actions; validation helpers normalizeSingleLine/hasDisallowedChars in graph.
