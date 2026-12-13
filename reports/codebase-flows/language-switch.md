# Client Language Switch (ar <-> en)

> Flow id: `language-switch` · Diagram: [`graphs/language-switch.png`](graphs/language-switch.png) · Mermaid source: [`graphs/language-switch.mmd`](graphs/language-switch.mmd)

## Entry point

- app/components/LanguageSwitcher/index.tsx — toggleLanguage (Header button / mobile drawer)

## Associated files

- `app/components/LanguageSwitcher/index.tsx`
- `app/components/LanugageManager/index.tsx`
- `app/i18n/index.ts`
- `app/i18n/language.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `LanguageSwitcher` | `app/components/LanguageSwitcher/index.tsx` |
| `LanguageManager` | `app/components/LanugageManager/index.tsx` |
| `createI18nInstance` | `app/i18n/index.ts` |
| `changeLanguageSequenced` | `app/i18n/language.ts` |

## Execution flow diagram

```text
ENTRY: app/components/LanguageSwitcher/index.tsx — toggleLanguage (Header button / mobile drawer)
+-- User presses switcher: newLang = opposite of current :lang param
+-- Mobile drawer close() fires first so its exit animation finishes before navigation
+-- markPendingNavigation() shows loading overlay immediately (loading slice)
+-- After ANIMATION_DURATION (300ms): dispatch setLanguage, changeLanguageSequenced, localStorage i18nextLng, then navigate() with first path segment replaced, query string preserved
+-- changeLanguageSequenced guards races: only the latest request's language is applied; stale completions re-apply latestLanguage
+-- Server answers the new URL; root loader resolves new locale and re-cookies
`- LanguageManager effect re-syncs Redux/i18n/localStorage/document dir+lang to the loader locale
`-- END

Error / edge branches:
  * Rapid double-toggle -> switchTimer cleared, only last timer fires
  * i18n.language already equals target -> changeLanguageSequenced returns early, then re-applies if a newer request landed meanwhile
  * Component unmounts before timer -> cleanup clears pending timer
```

## Execution summary

1. User presses switcher: newLang = opposite of current :lang param
2. Mobile drawer close() fires first so its exit animation finishes before navigation
3. markPendingNavigation() shows loading overlay immediately (loading slice)
4. After ANIMATION_DURATION (300ms): dispatch setLanguage, changeLanguageSequenced, localStorage i18nextLng, then navigate() with first path segment replaced, query string preserved
5. changeLanguageSequenced guards races: only the latest request's language is applied; stale completions re-apply latestLanguage
6. Server answers the new URL; root loader resolves new locale and re-cookies
7. LanguageManager effect re-syncs Redux/i18n/localStorage/document dir+lang to the loader locale

Error / edge branches:

- Rapid double-toggle -> switchTimer cleared, only last timer fires
- i18n.language already equals target -> changeLanguageSequenced returns early, then re-applies if a newer request landed meanwhile
- Component unmounts before timer -> cleanup clears pending timer

## Mermaid chart

```mermaid
flowchart TD
    S0["User presses switcher: newLang = opposite of current :lang param"]
    S1["Mobile drawer close() fires first so its exit animation finishes before ..."]
    S2["markPendingNavigation() shows loading overlay immediately (loading slice..."]
    S3["After ANIMATION_DURATION (300ms): dispatch setLanguage, changeLanguageSe..."]
    S4["changeLanguageSequenced guards races: only the latest request's language..."]
    S5["Server answers the new URL; root loader resolves new locale and re-cooki..."]
    S6["LanguageManager effect re-syncs Redux/i18n/localStorage/document dir+lan..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> END(["done"])
    S6 -. edge .-> B0["Rapid double-toggle -> switchTimer cleared, only last timer fires"]
    S6 -. edge .-> B1["i18n.language already equals target -> changeLanguageSequenced returns e..."]
    S6 -. edge .-> B2["Component unmounts before timer -> cleanup clears pending timer"]
```

Rendered image: [`graphs/language-switch.png`](graphs/language-switch.png) (regenerate with `mmdc -i graphs/language-switch.mmd -o graphs/language-switch.png`).

## Extraneous elements, observations & potentially missing steps

- Directory name on disk is misspelled `LanugageManager` (app/components/LanugageManager/) while the component is LanguageManager — cosmetic but confusing in greps.
- localStorage 'i18nextLng' is written here and in LanguageManager but never read as a resolution source (getLang uses cookie/header); it is a vestigial i18next convention / observability side-effect.
- Two writers (Switcher + Manager) both set Redux language and localStorage; Manager is the authority after navigation.
- Possible missing step: switcher does not await changeLanguageSequenced before navigating — by design (sequencer + Manager effect converge), but a failed changeLanguage leaves UI in mixed locale until Manager re-runs.

## Tooling evidence

code2flow: LanguageSwitcher -> changeLanguageSequenced -> i18n.changeLanguage; cgc dead-code flags changeLanguageSequenced internals only as minor.
