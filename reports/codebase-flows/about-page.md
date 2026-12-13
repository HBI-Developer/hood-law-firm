# About Page (Team)

> Flow id: `about-page` · Diagram: [`graphs/about-page.png`](graphs/about-page.png) · Mermaid source: [`graphs/about-page.mmd`](graphs/about-page.mmd)

## Entry point

- app/routes/about/index.tsx loader + About

## Associated files

- `app/routes/about/components/AboutHero/index.tsx`
- `app/routes/about/components/IdentitySection/index.tsx`
- `app/routes/about/components/TeamSection/index.tsx`
- `app/routes/about/components/index.ts`
- `app/routes/about/index.tsx`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `AboutHero` | `app/routes/about/components/AboutHero/index.tsx` |
| `IdentitySection` | `app/routes/about/components/IdentitySection/index.tsx` |
| `TeamSection` | `app/routes/about/components/TeamSection/index.tsx` |
| `loader` | `app/routes/about/index.tsx` |
| `meta` | `app/routes/about/index.tsx` |
| `About` | `app/routes/about/index.tsx` |

## Execution flow diagram

```text
ENTRY: app/routes/about/index.tsx loader + About
+-- Loader: hooddb.getTeams(lang||'en') — table holds both locales per member; SQLite maps nameAr/nameEn, bioAr/bioEn per requested lang (en falls back to Arabic fields)
+-- Loader post-processes names: hyphens -> U+2011 non-breaking hyphen (prevents bad line breaks in names)
+-- Renders AboutHero, TeamSection, IdentitySection
+-- TeamSection: embla carousel (useEmblaWheel 'prefer-x', useEmblaAutoplayReset); changeTeam() syncs active tab/member on select; getJob(job:number) maps 1/2/3 -> i18n category key suffix
`- TeamSection categorizes members by JOB_TYPES mapping for tab filtering
`-- END

Error / edge branches:
  * DB error -> teamError flag returned; TeamSection renders error/empty state instead of members
```

## Execution summary

1. Loader: hooddb.getTeams(lang||'en') — table holds both locales per member; SQLite maps nameAr/nameEn, bioAr/bioEn per requested lang (en falls back to Arabic fields)
2. Loader post-processes names: hyphens -> U+2011 non-breaking hyphen (prevents bad line breaks in names)
3. Renders AboutHero, TeamSection, IdentitySection
4. TeamSection: embla carousel (useEmblaWheel 'prefer-x', useEmblaAutoplayReset); changeTeam() syncs active tab/member on select; getJob(job:number) maps 1/2/3 -> i18n category key suffix
5. TeamSection categorizes members by JOB_TYPES mapping for tab filtering

Error / edge branches:

- DB error -> teamError flag returned; TeamSection renders error/empty state instead of members

## Mermaid chart

```mermaid
flowchart TD
    S0["Loader: hooddb.getTeams(lang||'en') — table holds both locales per membe..."]
    S1["Loader post-processes names: hyphens -> U+2011 non-breaking hyphen (prev..."]
    S2["Renders AboutHero, TeamSection, IdentitySection"]
    S3["TeamSection: embla carousel (useEmblaWheel 'prefer-x', useEmblaAutoplayR..."]
    S4["TeamSection categorizes members by JOB_TYPES mapping for tab filtering"]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> END(["done"])
    S4 -. edge .-> B0["DB error -> teamError flag returned; TeamSection renders error/empty sta..."]
```

Rendered image: [`graphs/about-page.png`](graphs/about-page.png) (regenerate with `mmdc -i graphs/about-page.mmd -o graphs/about-page.png`).

## Extraneous elements, observations & potentially missing steps

- Loader destructures only {id, job, name, image, bio} — any extra team columns silently dropped (by design, DTO trim).
- getJob relies on numeric job codes matching JOB_TYPES in constants.ts (experience-level coupling, no enum type).

## Tooling evidence

code2flow: getJob, changeTeam nodes in TeamSection; depcruise about/index -> constants.server.
