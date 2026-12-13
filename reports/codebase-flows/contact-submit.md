# Contact Submit (client + action)

> Flow id: `contact-submit` · Diagram: [`graphs/contact-submit.png`](graphs/contact-submit.png) · Mermaid source: [`graphs/contact-submit.mmd`](graphs/contact-submit.mmd)

## Entry point

- app/routes/contact/components/ConsultationForm/index.tsx onSubmit
- app/routes/contact/actions/sendEmail.ts action (POST)

## Associated files

- `app/routes/contact/actions/sendEmail.ts`
- `app/routes/contact/components/ConsultationForm/index.tsx`
- `app/utils/getDirection.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `action` | `app/routes/contact/actions/sendEmail.ts` |
| `ConsultationForm` | `app/routes/contact/components/ConsultationForm/index.tsx` |
| `getDirection` | `app/utils/getDirection.ts` |
| `resolveDirection` | `app/utils/getDirection.ts` |

## Execution flow diagram

```text
ENTRY: app/routes/contact/components/ConsultationForm/index.tsx onSubmit
  also: app/routes/contact/actions/sendEmail.ts action (POST)
+-- Client: RHF+zod (CHECK_CONTACT_FIELDS_SCHEMA), useFormDraft('contact-form'), useGetUserCountry for PhoneInput default country, useOnline disables submit offline
+-- onSubmit: navigator.onLine check, executeRecaptcha('contact_form'), FormData from RHF output + token, fetcher.submit POST to same pathname
+-- Action: payload>6MB->413; rate limit contact:<ip> 10/min->429; schema extend strictPhoneField+recaptchaField -> 400 validationFailure
+-- verifyRecaptchaDetailed(token,'contact_form') -> 403/503 mapping
+-- Direction: resolveDirection(message) (first strong char: RTL script ranges vs any letter; neutral->ltr) decides email dir/textAlign and locale for service lookup: hooddb.getService(ar|en, subjectSlug) -> label or DEFAULT_SERVICE[msgDir]
+-- Email HTML (dir-aware, escapeHtml everywhere, timestamp localized) -> sendEmailDetailed -> {status:'success'} or classified emailFailureResponse
`- Client feedback: useFormSubmitFeedback maps success (reset+clearDraft+success toast), validation_failed (setError per field), other statuses (error toast with per-class copy via descriptionFor)
`-- END

Error / edge branches:
  * Service lookup fails/unknown slug -> DEFAULT_SERVICE label, email still sent
  * Offline at submit -> toast, no fetcher call; submit button disabled via useOnline
```

## Execution summary

1. Client: RHF+zod (CHECK_CONTACT_FIELDS_SCHEMA), useFormDraft('contact-form'), useGetUserCountry for PhoneInput default country, useOnline disables submit offline
2. onSubmit: navigator.onLine check, executeRecaptcha('contact_form'), FormData from RHF output + token, fetcher.submit POST to same pathname
3. Action: payload>6MB->413; rate limit contact:<ip> 10/min->429; schema extend strictPhoneField+recaptchaField -> 400 validationFailure
4. verifyRecaptchaDetailed(token,'contact_form') -> 403/503 mapping
5. Direction: resolveDirection(message) (first strong char: RTL script ranges vs any letter; neutral->ltr) decides email dir/textAlign and locale for service lookup: hooddb.getService(ar|en, subjectSlug) -> label or DEFAULT_SERVICE[msgDir]
6. Email HTML (dir-aware, escapeHtml everywhere, timestamp localized) -> sendEmailDetailed -> {status:'success'} or classified emailFailureResponse
7. Client feedback: useFormSubmitFeedback maps success (reset+clearDraft+success toast), validation_failed (setError per field), other statuses (error toast with per-class copy via descriptionFor)

Error / edge branches:

- Service lookup fails/unknown slug -> DEFAULT_SERVICE label, email still sent
- Offline at submit -> toast, no fetcher call; submit button disabled via useOnline

## Mermaid chart

```mermaid
flowchart TD
    S0["Client: RHF+zod (CHECK_CONTACT_FIELDS_SCHEMA), useFormDraft('contact-for..."]
    S1["onSubmit: navigator.onLine check, executeRecaptcha('contact_form'), Form..."]
    S2["Action: payload>6MB->413; rate limit contact:<ip> 10/min->429; schema ex..."]
    S3["verifyRecaptchaDetailed(token,'contact_form') -> 403/503 mapping"]
    S4["Direction: resolveDirection(message) (first strong char: RTL script rang..."]
    S5["Email HTML (dir-aware, escapeHtml everywhere, timestamp localized) -> se..."]
    S6["Client feedback: useFormSubmitFeedback maps success (reset+clearDraft+su..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> END(["done"])
    S6 -. edge .-> B0["Service lookup fails/unknown slug -> DEFAULT_SERVICE label, email still ..."]
    S6 -. edge .-> B1["Offline at submit -> toast, no fetcher call; submit button disabled via ..."]
```

Rendered image: [`graphs/contact-submit.png`](graphs/contact-submit.png) (regenerate with `mmdc -i graphs/contact-submit.mmd -o graphs/contact-submit.png`).

## Extraneous elements, observations & potentially missing steps

- Subject is a service SLUG from the select; tampered slugs are bounded by subjectField (<=100 chars) and simply miss the DB lookup -> default label (no injection path, escapeHtml on output).
- Dual submit paths must stay in sync: client RHF schema (constants) vs server extended schema — phone rule deliberately differs (client format-only vs server libphonenumber).
- getDirection is exported but only resolveDirection is used in production code; getDirection itself is used internally + tests (minor extraneous export).

## Tooling evidence

code2flow: ConsultationForm->executeRecaptcha/fetcher.submit; sendEmail action chain mirrors careers action.
