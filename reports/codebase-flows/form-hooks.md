# Form Hooks & Shared Form Components

> Flow id: `form-hooks` · Diagram: [`graphs/form-hooks.png`](graphs/form-hooks.png) · Mermaid source: [`graphs/form-hooks.mmd`](graphs/form-hooks.mmd)

## Entry point

- app/hooks/useFormDraft.ts
- app/hooks/useFormSubmitFeedback.tsx
- app/hooks/useSubmitGuard.ts
- app/hooks/useOnline.ts
- app/hooks/useGetUserCountry.ts
- app/components/form/*
- app/components/RecaptchaManager/index.tsx

## Associated files

- `app/components/RecaptchaManager/index.tsx`
- `app/components/form/FormField.tsx`
- `app/components/form/IdentityFields.tsx`
- `app/components/form/UploadDropzone.tsx`
- `app/components/form/index.ts`
- `app/hooks/useFormDraft.ts`
- `app/hooks/useFormSubmitFeedback.tsx`
- `app/hooks/useGetUserCountry.ts`
- `app/hooks/useOnline.ts`
- `app/hooks/useSubmitGuard.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `RecaptchaManager` | `app/components/RecaptchaManager/index.tsx` |
| `FormField` | `app/components/form/FormField.tsx` |
| `IdentityFields` | `app/components/form/IdentityFields.tsx` |
| `UploadDropzone` | `app/components/form/UploadDropzone.tsx` |
| `useFormDraft` | `app/hooks/useFormDraft.ts` |
| `useFormSubmitFeedback` | `app/hooks/useFormSubmitFeedback.tsx` |
| `useGetUserCountry` | `app/hooks/useGetUserCountry.ts` |
| `useOnline` | `app/hooks/useOnline.ts` |
| `useSubmitGuard` | `app/hooks/useSubmitGuard.ts` |

## Execution flow diagram

```text
ENTRY: app/hooks/useFormDraft.ts
  also: app/hooks/useFormSubmitFeedback.tsx
  also: app/hooks/useSubmitGuard.ts
  also: app/hooks/useOnline.ts
  also: app/hooks/useGetUserCountry.ts
  also: app/components/form/*
  also: app/components/RecaptchaManager/index.tsx
+-- useFormDraft: mount-restore sessionStorage draft (JSON, corrupt -> ignore), watch-subscription debounced 300ms writes (optional select() projection excludes File), clearDraft cancels pending write then removes key
+-- useSubmitGuard: synchronous ref latch begin()/cancel() + state mirror for disabled UI; auto-release when fetcher.state returns idle
+-- useFormSubmitFeedback: dedupes by response object identity (seenResponse ref); success->onSuccess; validation_failed->setError per field with first code; else error toast with descriptionFor() copy per status/code class
+-- useOnline: useSyncExternalStore over online/offline events; server snapshot true (SSR-safe)
+-- useGetUserCountry: sessionStorage cache 24h TTL else fetch ipapi.co/json with AbortController; validates 2-letter code; fallback 'SD'; cleanup cancels + aborts
+-- FormField: useId-generated label/control/error wiring (aria-describedby, role=alert); IdentityFields: shared first/last/email + PhoneInput (Controller, international, fixed calling code) fieldset with messageOf/errorFor translators; UploadDropzone: label-wrapped sr-only file input, accept=.pdf
`- RecaptchaManager: GoogleReCaptchaProvider with VITE_SITE_API (wraps contact page and careers dialog apply view)
`-- END

Error / edge branches:
  * Storage full/corrupt (draft + country cache) -> best-effort try/catch, form starts clean/defaults
  * Country fetch fails -> 'SD' default retained, warning logged
```

## Execution summary

1. useFormDraft: mount-restore sessionStorage draft (JSON, corrupt -> ignore), watch-subscription debounced 300ms writes (optional select() projection excludes File), clearDraft cancels pending write then removes key
2. useSubmitGuard: synchronous ref latch begin()/cancel() + state mirror for disabled UI; auto-release when fetcher.state returns idle
3. useFormSubmitFeedback: dedupes by response object identity (seenResponse ref); success->onSuccess; validation_failed->setError per field with first code; else error toast with descriptionFor() copy per status/code class
4. useOnline: useSyncExternalStore over online/offline events; server snapshot true (SSR-safe)
5. useGetUserCountry: sessionStorage cache 24h TTL else fetch ipapi.co/json with AbortController; validates 2-letter code; fallback 'SD'; cleanup cancels + aborts
6. FormField: useId-generated label/control/error wiring (aria-describedby, role=alert); IdentityFields: shared first/last/email + PhoneInput (Controller, international, fixed calling code) fieldset with messageOf/errorFor translators; UploadDropzone: label-wrapped sr-only file input, accept=.pdf
7. RecaptchaManager: GoogleReCaptchaProvider with VITE_SITE_API (wraps contact page and careers dialog apply view)

Error / edge branches:

- Storage full/corrupt (draft + country cache) -> best-effort try/catch, form starts clean/defaults
- Country fetch fails -> 'SD' default retained, warning logged

## Mermaid chart

```mermaid
flowchart TD
    S0["useFormDraft: mount-restore sessionStorage draft (JSON, corrupt -> ignor..."]
    S1["useSubmitGuard: synchronous ref latch begin()/cancel() + state mirror fo..."]
    S2["useFormSubmitFeedback: dedupes by response object identity (seenResponse..."]
    S3["useOnline: useSyncExternalStore over online/offline events; server snaps..."]
    S4["useGetUserCountry: sessionStorage cache 24h TTL else fetch ipapi.co/json..."]
    S5["FormField: useId-generated label/control/error wiring (aria-describedby,..."]
    S6["RecaptchaManager: GoogleReCaptchaProvider with VITE_SITE_API (wraps cont..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> END(["done"])
    S6 -. edge .-> B0["Storage full/corrupt (draft + country cache) -> best-effort try/catch, f..."]
    S6 -. edge .-> B1["Country fetch fails -> 'SD' default retained, warning logged"]
```

Rendered image: [`graphs/form-hooks.png`](graphs/form-hooks.png) (regenerate with `mmdc -i graphs/form-hooks.mmd -o graphs/form-hooks.png`).

## Extraneous elements, observations & potentially missing steps

- useFormSubmitFeedback dedupe by object identity: a NEW response object with same content re-fires (correct for repeat submissions), same object re-render does not (correct for effect deps).
- descriptionFor default case covers unknown statuses -> generic server-error-support copy (forward-compatible).
- IdentityFields casts field names via FieldPath<T> — type-unsafe seam shared by both forms (both forms must keep those 4 field names).

## Tooling evidence

code2flow: useFormDraft/useSubmitGuard/useFormSubmitFeedback nodes called from both form views.
