# Careers Listing Page

> Flow id: `careers-listing` · Diagram: [`graphs/careers-listing.png`](graphs/careers-listing.png) · Mermaid source: [`graphs/careers-listing.mmd`](graphs/careers-listing.mmd)

## Entry point

- app/routes/careers/index.tsx loader + Careers (route ':lang/careers/:page?')

## Associated files

- `app/routes/careers/components/CareersHero/index.tsx`
- `app/routes/careers/components/EmptyState/index.tsx`
- `app/routes/careers/components/InfoItem/index.tsx`
- `app/routes/careers/components/JobDetailsDialog/index.tsx`
- `app/routes/careers/components/JobDetailsView/index.tsx`
- `app/routes/careers/components/JobPanel/index.tsx`
- `app/routes/careers/components/JobsList/index.tsx`
- `app/routes/careers/components/JobsSection/index.tsx`
- `app/routes/careers/components/Pagination/index.tsx`
- `app/routes/careers/components/index.ts`
- `app/routes/careers/functions/getOpportunities.ts`
- `app/routes/careers/index.tsx`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `CareersHero` | `app/routes/careers/components/CareersHero/index.tsx` |
| `EmptyState` | `app/routes/careers/components/EmptyState/index.tsx` |
| `InfoItem` | `app/routes/careers/components/InfoItem/index.tsx` |
| `JobDetailsDialog` | `app/routes/careers/components/JobDetailsDialog/index.tsx` |
| `JobDetailsView` | `app/routes/careers/components/JobDetailsView/index.tsx` |
| `JobPanel` | `app/routes/careers/components/JobPanel/index.tsx` |
| `JobsList` | `app/routes/careers/components/JobsList/index.tsx` |
| `JobsSection` | `app/routes/careers/components/JobsSection/index.tsx` |
| `Pagination` | `app/routes/careers/components/Pagination/index.tsx` |
| `getOpportunities` | `app/routes/careers/functions/getOpportunities.ts` |
| `loader` | `app/routes/careers/index.tsx` |
| `meta` | `app/routes/careers/index.tsx` |
| `Careers` | `app/routes/careers/index.tsx` |

## Execution flow diagram

```text
ENTRY: app/routes/careers/index.tsx loader + Careers (route ':lang/careers/:page?')
+-- Loader mirrors blog: parsePageParam -> null redirect; getCareersPage(locale,page,CAREERS_IN_PAGE=10) transactional count+page
+-- pageError -> throw 500 (route ErrorBoundary export); page>totalPages -> redirect page 1
+-- Renders CareersHero (shows localized opportunity count via getOpportunities(totalCount, lang) Arabic plural rules) + JobsSection
+-- JobsSection holds selectedJob state: JobsList(onApply=setSelectedJob) + JobDetailsDialog(job, isOpen=!!job, onClose)
+-- JobDetailsDialog: react-aria Dialog focus trap/restore; shows JobDetailsView (details/duties/requirements), Apply switches to ApplicationFormView wrapped in RecaptchaManager
`- Pagination component (careers-local) renders page links from loader totalPages/currentPage
`-- END

Error / edge branches:
  * No jobs -> EmptyState component in list
  * Dialog close -> selectedJob null, form state (incl. draft) — draft persists in sessionStorage per useFormDraft
```

## Execution summary

1. Loader mirrors blog: parsePageParam -> null redirect; getCareersPage(locale,page,CAREERS_IN_PAGE=10) transactional count+page
2. pageError -> throw 500 (route ErrorBoundary export); page>totalPages -> redirect page 1
3. Renders CareersHero (shows localized opportunity count via getOpportunities(totalCount, lang) Arabic plural rules) + JobsSection
4. JobsSection holds selectedJob state: JobsList(onApply=setSelectedJob) + JobDetailsDialog(job, isOpen=!!job, onClose)
5. JobDetailsDialog: react-aria Dialog focus trap/restore; shows JobDetailsView (details/duties/requirements), Apply switches to ApplicationFormView wrapped in RecaptchaManager
6. Pagination component (careers-local) renders page links from loader totalPages/currentPage

Error / edge branches:

- No jobs -> EmptyState component in list
- Dialog close -> selectedJob null, form state (incl. draft) — draft persists in sessionStorage per useFormDraft

## Mermaid chart

```mermaid
flowchart TD
    S0["Loader mirrors blog: parsePageParam -> null redirect; getCareersPage(loc..."]
    S1["pageError -> throw 500 (route ErrorBoundary export); page>totalPages -> ..."]
    S2["Renders CareersHero (shows localized opportunity count via getOpportunit..."]
    S3["JobsSection holds selectedJob state: JobsList(onApply=setSelectedJob) + ..."]
    S4["JobDetailsDialog: react-aria Dialog focus trap/restore; shows JobDetails..."]
    S5["Pagination component (careers-local) renders page links from loader tota..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> END(["done"])
    S5 -. edge .-> B0["No jobs -> EmptyState component in list"]
    S5 -. edge .-> B1["Dialog close -> selectedJob null, form state (incl. draft) — draft persi..."]
```

Rendered image: [`graphs/careers-listing.png`](graphs/careers-listing.png) (regenerate with `mmdc -i graphs/careers-listing.mmd -o graphs/careers-listing.png`).

## Extraneous elements, observations & potentially missing steps

- Two pagination implementations (blog vs careers) — see blog-listing observations.
- JobPanel/InfoItem/JobDetailsView are presentational; all state lives in JobsSection + dialog internal view toggle.

## Tooling evidence

code2flow: JobsSection->JobDetailsDialog->ApplicationFormView chain.
