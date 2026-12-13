# Careers Application Submit (client + action)

> Flow id: `careers-application-submit` · Diagram: [`graphs/careers-application-submit.png`](graphs/careers-application-submit.png) · Mermaid source: [`graphs/careers-application-submit.mmd`](graphs/careers-application-submit.mmd)

## Entry point

- app/routes/careers/components/ApplicationFormView/index.tsx onSubmit
- app/routes/careers/actions/sendApplication.ts action (POST, multipart)

## Associated files

- `app/routes/careers/actions/sendApplication.ts`
- `app/routes/careers/components/ApplicationFormView/index.tsx`
- `app/routes/careers/functions/isPDF.ts`
- `app/routes/careers/functions/validateFile.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `action` | `app/routes/careers/actions/sendApplication.ts` |
| `ApplicationFormView` | `app/routes/careers/components/ApplicationFormView/index.tsx` |
| `isPDF` | `app/routes/careers/functions/isPDF.ts` |
| `validateFile` | `app/routes/careers/functions/validateFile.ts` |

## Execution flow diagram

```text
ENTRY: app/routes/careers/components/ApplicationFormView/index.tsx onSubmit
  also: app/routes/careers/actions/sendApplication.ts action (POST, multipart)
+-- Client: RHF + zodResolver(CHECK_JOB_APPLICATION_SCHEMA); validateFile on file select (size <=5MB, isPDF: .pdf name + %PDF- signature bytes) with stale-selection guard (fileSelectionRef counter)
+-- onSubmit: offline check -> toast; executeRecaptcha('job_application') token; FormData append fields+job+token+resume File; fetcher.submit multipart to same pathname
+-- useSubmitGuard.begin() latch blocks double-click during async reCAPTCHA (fetcher.state still idle then)
+-- Action: isPayloadTooLarge (Content-Length >6MB ->413) BEFORE body parse; rate limit careers:<ip> 10/min ->429
+-- Schema: base job schema extended with strictPhoneField + trimmed job (1..200) + recaptchaField; fail -> validationFailure 400 field codes
+-- Server re-validates resume File via validateFile (size + signature) -> 400 {resume:[code]}
+-- verifyRecaptchaDetailed(token,'job_application') -> recaptchaFailureResponse on failure
`- Email: Arabic RTL template, escapeHtml on all fields, cover letter paragraphs re-wrapped in <p> (or default Arabic 'no cover letter' text), resume base64 attachment; sendEmailDetailed -> success {status:'success'} or emailFailureResponse
`-- END

Error / edge branches:
  * Oversize body/name-only PDF spoof -> rejected at schema/signature steps
  * reCAPTCHA unavailable (503) vs bot (403) surfaced distinctly to client toasts
```

## Execution summary

1. Client: RHF + zodResolver(CHECK_JOB_APPLICATION_SCHEMA); validateFile on file select (size <=5MB, isPDF: .pdf name + %PDF- signature bytes) with stale-selection guard (fileSelectionRef counter)
2. onSubmit: offline check -> toast; executeRecaptcha('job_application') token; FormData append fields+job+token+resume File; fetcher.submit multipart to same pathname
3. useSubmitGuard.begin() latch blocks double-click during async reCAPTCHA (fetcher.state still idle then)
4. Action: isPayloadTooLarge (Content-Length >6MB ->413) BEFORE body parse; rate limit careers:<ip> 10/min ->429
5. Schema: base job schema extended with strictPhoneField + trimmed job (1..200) + recaptchaField; fail -> validationFailure 400 field codes
6. Server re-validates resume File via validateFile (size + signature) -> 400 {resume:[code]}
7. verifyRecaptchaDetailed(token,'job_application') -> recaptchaFailureResponse on failure
8. Email: Arabic RTL template, escapeHtml on all fields, cover letter paragraphs re-wrapped in <p> (or default Arabic 'no cover letter' text), resume base64 attachment; sendEmailDetailed -> success {status:'success'} or emailFailureResponse

Error / edge branches:

- Oversize body/name-only PDF spoof -> rejected at schema/signature steps
- reCAPTCHA unavailable (503) vs bot (403) surfaced distinctly to client toasts

## Mermaid chart

```mermaid
flowchart TD
    S0["Client: RHF + zodResolver(CHECK_JOB_APPLICATION_SCHEMA); validateFile on..."]
    S1["onSubmit: offline check -> toast; executeRecaptcha('job_application') to..."]
    S2["useSubmitGuard.begin() latch blocks double-click during async reCAPTCHA ..."]
    S3["Action: isPayloadTooLarge (Content-Length >6MB ->413) BEFORE body parse;..."]
    S4["Schema: base job schema extended with strictPhoneField + trimmed job (1...."]
    S5["Server re-validates resume File via validateFile (size + signature) -> 4..."]
    S6["verifyRecaptchaDetailed(token,'job_application') -> recaptchaFailureResp..."]
    S7["Email: Arabic RTL template, escapeHtml on all fields, cover letter parag..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> S7
    S7 --> END(["done"])
    S7 -. edge .-> B0["Oversize body/name-only PDF spoof -> rejected at schema/signature steps"]
    S7 -. edge .-> B1["reCAPTCHA unavailable (503) vs bot (403) surfaced distinctly to client t..."]
```

Rendered image: [`graphs/careers-application-submit.png`](graphs/careers-application-submit.png) (regenerate with `mmdc -i graphs/careers-application-submit.mmd -o graphs/careers-application-submit.png`).

## Extraneous elements, observations & potentially missing steps

- Client validateFile and server validateFile run the same function — good parity; client adds stale-async guard via selection counter.
- useFormDraft persists identity+coverLetter only (select excludes resume File) scoped 'draft:careers-form:<pathname>'.
- Email subject/body hardcoded Arabic regardless of applicant locale — intentional (HR inbox), but sender env vars cast as string without presence check (undefined sender if SENDER_EMAIL unset -> Brevo-side rejection classified sender_rejected).

## Tooling evidence

code2flow top chain: ApplicationFormView->validateFile->isPDF; action->verifyRecaptchaDetailed/sendEmailDetailed.
