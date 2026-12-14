# ⚖️ Hood Bin Adel Law Firm

<div align="center">
  <img align="center" src="./public/icon.svg" alt="Hood Lawfirm Icon" width="200px">
  <br><br>
  <p align="center">
    <strong>مكتب هود بن عادل للمحاماة والاستشارات القانونية</strong>
  </p>
  <p align="center">
    A premium, fully localized, and highly performant digital portal designed for a modern legal firm. Built on React 19, React Router v8, Drizzle ORM, and Tailwind CSS.
  </p>

  <p align="center">
    <a href="#-key-features">Features</a> •
    <a href="#%EF%B8%8F-tech-stack--integrations">Tech Stack</a> •
    <a href="#%EF%B8%8F-database-schema--models">Database Schema</a> •
    <a href="#-getting-started">Getting Started</a> •
    <a href="#-testing--quality-assurance">Testing</a> •
    <a href="#-docker-deployment">Docker</a> •
    <a href="#%EF%B8%8F-license">License</a>
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/React_Router-v8.5.3-F44250?style=for-the-badge&logo=reactrouter&logoColor=white" alt="React Router v8" />
    <img src="https://img.shields.io/badge/TypeScript-7.0.2-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/Drizzle_ORM-0.45.4-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black" alt="Drizzle ORM" />
    <img src="https://img.shields.io/badge/SQLite-3-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
    <img src="https://img.shields.io/badge/License-Apache_2.0-D22128?style=for-the-badge" alt="Apache 2.0 License" />
  </p>
</div>

---

## 📖 Overview

The **Hood Law Firm** platform is a state-of-the-art web application engineered to project professionalism, trust, and operational excellence. It serves as an interactive bridge between clients and legal practitioners, incorporating localized content structures, hardened application workflows, and a high-performance content delivery engine.

Developed with a server-rendered (SSR) architecture on **React Router v8** and **Node.js 24**, the portal guarantees stellar search-engine indexing (SEO), rapid interactive responses, and a fully customizable content backend powered by **SQLite** and **Drizzle ORM**.

---

## ✨ Key Features

### 🌐 Native Bilingualism & RTL Engine

- **Dual Language Engine**: Deep integration with `i18next` and request-scoped locale negotiation (`negotiator` / `@formatjs/intl-localematcher`) providing native translation suites in Arabic (`ar`) and English (`en`), synchronized between SSR and client state.
- **Dynamic RTL/LTR Switching**: Real-time layout adaptation (including fonts, grid directions, alignments, and icons) using the `getDirection` layout analyzer and sequenced language transitions.
- **SEO-Optimized Localized Routing**: Prefix-based routes (`/:lang/...`) ensuring search engine crawlers index both language versions independently.

### 📝 Dynamic Content Engines (Blog & Legal Guides)

- **Author-Attributed Blog**: Rich reading platform with transactional pagination, author attribution linked to the `team` table, Tiptap content parsing, and clean slug-based navigation.
- **Signed View Tracking**: Cookie-backed (`viewed_articles`) view deduplication signed with `VIEWED_COOKIE_SECRET` and backed by atomic SQLite view increments.
- **User-Centric Reading Experience**: Dynamic reading progress indicators (`ReadingProgressBar`) and estimated reading time calculations.
- **Legal Resources & Practice Areas**: Structured repositories for legal agreements/policies (`legal`) and detailed practice area pages (`services`).

### 💼 Career Portal & Applicant Screening

- **Interactive Careers Board**: Showcases active employment opportunities, job specifications, requirements, and deadlines with strict page-parameter validation and transactional pagination.
- **Resilient Application Forms**: Multi-part CV uploads validated with shared Zod schemas (strict size and PDF format limits), paired with automatic local form drafts (`useFormDraft`), offline connectivity guards (`useOnline`), and duplicate-submit latches (`useSubmitGuard`).

### ⚡ Performance, Media & Accessibility

- **Local-First & Responsive Media**: Bundled local-first hero imagery, AVIF/WebP responsive article banner variants (`scripts/generate-image-variants.sh`), and critical CSS inlining (`app/critical-css.ts`).
- **Offline Icon Bundle**: Pre-generated local Iconify icon registry (`app/icons.json` via `scripts/generate-icons.ts`) eliminating runtime icon network requests.
- **Embla Carousel & Video Fallback**: Touch-friendly, wheel-aware carousels (`embla-carousel-react`) that pause on hover or drag, plus an intro video hosted on Internet Archive with automatic Google Drive fallback.
- **Aria Accessibility (a11y)**: Built with `react-aria-components`, shared dialog focus-trap helpers (`app/utils/focusTrap.ts`), route-level error boundaries (`RouteErrorBoundary`), and interactive WhatsApp QR / click-to-activate Google Maps widgets.

### 🔒 Enterprise Integrations & Security

- **Hardened Brevo Email Pipeline**: Server-side transactional routing via `@getbrevo/brevo` with HTML escaping, failure classification, bounded-retry HTTP calls (`app/services/http.server.ts`), and in-memory submission rate limiting (`app/services/rateLimit.server.ts`).
- **Google reCAPTCHA v3 Shield**: Client-side and server-side token validation preventing spam submissions without hurting user conversions.
- **Per-Request SSR Security**: Isolated per-request Redux stores, strict nonce-based Content Security Policy (`app/csp.server.ts`), and hardened HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## 📸 Visual Showcase

> [!NOTE]
> Add high-resolution screenshots of the platform here to demonstrate the responsive layout, bilingual switcher, and visual components.

| Desktop Preview (English)               | Mobile Preview (Arabic)               |
| --------------------------------------- | ------------------------------------- |
| ![Desktop Preview](/public/desktop.png) | ![Mobile Preview](/public/mobile.png) |

---

## 🛠️ Tech Stack & Integrations

### Frontend Core

- **Framework**: [React 19](https://react.dev/) (`19.3.1`, Concurrent rendering, React Compiler/actions ready).
- **Routing**: [React Router v8](https://reactrouter.com/) (`8.5.3`, serving as layout router, SSR runtime, and Vite build system).
- **State Management**: [Redux Toolkit](https://redux-toolkit.js.org/) & [React Redux](https://react-redux.js.org/) (per-request SSR store initialization).
- **Styling**: [Tailwind CSS v4.3](https://tailwindcss.com/) (modern CSS-first processing with `@tailwindcss/vite`).
- **UI & Media**: [React Aria Components](https://react-spectrum.adobe.com/react-aria/), [Embla Carousel](https://www.embla-carousel.com/), [Iconify](https://iconify.design/) (offline-bundled), and [Sonner](https://sonner.emilkowal.ski/).

### Backend & Database

- **Database Engine**: [SQLite](https://sqlite.org/) (embedded `better-sqlite3` with WAL / read-only fallback and schema-version gating).
- **Database ORM**: [Drizzle ORM](https://orm.drizzle.team/) (`0.45.4`, type-safe queries, relations mapping, and SQL migrations).
- **Data Validation**: [Zod](https://zod.dev/) (`4.6`, runtime verification schemas and server-side form hardening).

### Integrations

- **Email Deliverability**: [@getbrevo/brevo](https://www.brevo.com/) (Transactional API with bounded retries and rate limiting).
- **Human Verification**: [Google reCAPTCHA v3](https://developers.google.com/recaptcha) protection.
- **Maps & Geospatial**: Click-to-activate Google Maps embed iframe.

### Testing, Quality & Tooling

- **Unit & Mutation Testing**: [Vitest 5](https://vitest.dev/), [Testing Library](https://testing-library.com/), [fast-check](https://fast-check.dev/), and [StrykerJS 10](https://stryker-mutator.io/).
- **E2E, A11y & Performance**: [Playwright](https://playwright.dev/), [axe-core](https://github.com/dequelabs/axe-core), [gremlins.js](https://github.com/marmelab/gremlins.js), [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci), and [OWASP ZAP](https://www.zaproxy.org/).
- **Linting & Analysis**: [Biome](https://biomejs.dev/), [Knip](https://knip.dev/), [TypeScript 7](https://www.typescriptlang.org/), and CycloneDX SBOM generation.

---

## 🏗️ Project Architecture

The directory follows a modular, layer-separated architecture to isolate UI components, store management, routing, server services, and database transactions.

```text
├── .github/workflows/        # CI pipelines (unit, coverage, SBOM, mutation, monkey)
├── app/
│   ├── assets/               # SVGs, local-first hero images, and localized logos
│   ├── classes/              # SQLite data access layer (SQLite.server.ts) & types
│   ├── components/           # Reusable UI controls (Header, Footer, form/, WhatsAppWidget/, RouteErrorBoundary/)
│   ├── databases/            # Database definitions, migrations, and SQLite instance
│   │   ├── migrations/       # Versioned SQL migration files
│   │   ├── schema.ts         # Drizzle table schemas and relations
│   │   ├── config.server.ts  # Database initialization (WAL / read-only fallback)
│   │   └── migrationVersion.server.ts
│   ├── hooks/                # Custom React hooks (drafts, online guard, submit latch, Embla, i18n)
│   ├── i18n/                 # Localization catalogs (ar.json, en.json) & request-scoped locale helpers
│   ├── layouts/              # Main multi-page shell (MainLayout.tsx)
│   ├── routes/               # Page controllers, loaders, and server actions
│   │   ├── home/             # Main landing view
│   │   ├── about/            # Firm background & localized team page
│   │   ├── services/         # Practice areas list
│   │   ├── service/          # Detail view for single practice areas
│   │   ├── blog/             # Legal articles feed with transactional pagination
│   │   ├── article/          # Individual article reader & signed view tracking
│   │   ├── careers/          # Job vacancies listings & application forms
│   │   ├── contact/          # Consultations and contact forms
│   │   ├── legal/            # Terms of service and privacy rules
│   │   └── not-found/        # Localized 404 fallback route
│   ├── services/             # Server services (submission, rate limiter, bounded-retry HTTP)
│   ├── store/                # Per-request Redux slices and setup
│   ├── types/                # Shared TypeScript domain types
│   ├── utils/                # Validation, Tiptap parsing, reading time, focus trap, image & video helpers
│   ├── csp.server.ts         # Nonce-based Content Security Policy & security headers
│   ├── critical-css.ts       # Above-the-fold critical CSS inlining
│   ├── cookies.server.ts     # Signed cookie helpers
│   ├── icons.json            # Pre-bundled offline Iconify icon registry
│   ├── routes.ts             # React Router v8 localized routes definition
│   ├── root.tsx              # Application entry point, document structure & CSP nonce plumbing
│   └── app.css               # Global stylesheets, Tailwind v4 configuration
├── public/                   # Public assets (fonts, optimized images, manifests, robots.txt)
├── scripts/                  # DB migration, icon/image generators, SBOM, ZAP & audit summary scripts
├── tests/                    # Playwright E2E, a11y, mobile, visual, perf, monkey & security suites
├── Dockerfile                # Multi-stage production Docker container definition
├── netlify.toml              # Netlify build, caching, and security header configuration
├── package.json              # Project manifests, dependencies, and automation scripts
├── vite.config.ts            # Vite 8 and React Router build configuration
└── react-router.config.ts    # React Router SSR build target instructions
```

---

## 🗄️ Database Schema & Models

Below is the database architecture defined in [app/databases/schema.ts](./app/databases/schema.ts) mapping the firm's tables and relations:

| Table Name         | Primary Key               | Attributes / Columns                                                                                                                                                                                                              | Description / Relations                                                                                   |
| :----------------- | :------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------- |
| **`articles`**     | `id (int, autoincrement)` | `title (text)`, `image (text)`, `content (text)`, `slug (text)`, `lang (text)`, `created_at (int)`, `modified_at (int)`, `author (int)`, `views (int)`                                                                            | Blog articles table. Links to `team.id` via `author` foreign key. Supports dynamic languages (`ar`/`en`). |
| **`awards`**       | `id (int, autoincrement)` | `name (text)`, `image (text)`                                                                                                                                                                                                     | Awards, listings, and recognitions received by the firm.                                                  |
| **`legal`**        | `id (int, autoincrement)` | `title (text)`, `content (text)`, `slug (text)`, `lang (text)`                                                                                                                                                                    | Dynamic legal resources and agreements pages.                                                             |
| **`careers`**      | `id (int, autoincrement)` | `lang (text)`, `title (text)`, `overview (text)`, `opportunities (int)`, `type (int)`, `deadline (int)`, `description (text)`, `requirements (text)`, `duties (text)`, `expectations (text)`, `experience (text)`, `notes (text)` | Careers page vacancies. Tracks deadlines, requirements, and job types.                                    |
| **`stats`**        | `id (int, autoincrement)` | `label (text)`, `icon (text)`, `stat (int)`, `prefix (text)`, `suffix (text)`, `lang (text)`                                                                                                                                      | Real-time statistics counters shown on the landing page (unique on `label`, `lang`).                      |
| **`services`**     | `id (int, autoincrement)` | `image (text)`, `icon (text)`, `label (text)`, `overview (text)`, `description (text)`, `features (text)`, `process (text)`, `reasons (text)`, `faq (text)`, `slug (text)`, `lang (text)`                                         | Detailed pages for firm practice areas (unique on `label`, `lang`).                                       |
| **`team`**         | `id (int, autoincrement)` | `job (int)`, `name_ar (text)`, `name_en (text)`, `image (text)`, `bio_ar (text)`, `bio_en (text)`                                                                                                                                 | Firm attorneys, paralegals, and consultants with bilingual names and bios; referenced by `articles`.      |
| **`testimonials`** | `id (int, autoincrement)` | `name (text)`, `position (text)`, `testimonial (text)`, `lang (text)`                                                                                                                                                             | Client reviews and testimonial showcase.                                                                  |

Run `pnpm db:migrate` to apply pending SQL migrations from `app/databases/migrations/` before starting or building the app.

---

## ⚙️ Environment Configuration

To run the application with full form, view-tracking, and database capabilities, create a `.env` file in the root directory (see [.env.example](./.env.example)):

```env
# Brevo transactional email (Server-side)
BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SENDER_EMAIL=noreply@hoodlawfirm.com
OFFICE_RECEIVER_EMAIL=office@hoodlawfirm.com

# reCAPTCHA v3 (Server secret + public site key)
RECAPTCHA_SECRET_KEY=6Lxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
VITE_SITE_API=6Lxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Signs the viewed_articles cookie; required in production
VIEWED_COOKIE_SECRET=replace-with-a-long-random-secret

# SQLite database (optional; defaults to app/databases/hoodbinadel)
DATABASE_PATH=
DATABASE_READONLY=

# OWASP ZAP local proxy (security tests only)
ZAP_PROXY=
ZAP_API_KEY=
```

---

## 🚀 Getting Started

### 📋 Prerequisites

- **Node.js**: `v24.x` LTS.
- **Package Manager**: `pnpm` (`v12.4.2`, lockfile is `pnpm-lock.yaml`).

### 🔧 1. Clone & Install Dependencies

```bash
# Clone the repository
git clone https://github.com/<your-username>/hood-law-firm.git
cd hood-law-firm

# Install dependencies using pnpm
pnpm install

# Apply database migrations
pnpm db:migrate
```

### 💻 2. Run the Development Server

Launch the hot-reloading development server:

```bash
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### 🏗️ 3. Production Build & Run

Compile the client application and bundle server files for optimal speed:

```bash
# Build the application
pnpm build

# Start the compiled bundle production server
pnpm start
```

By default, the server listens on [http://localhost:3000](http://localhost:3000).

### 🧰 Maintenance & Asset Scripts

```bash
pnpm typecheck          # React Router typegen + TypeScript check
pnpm lint               # Biome lint & format check
pnpm lint:fix           # Apply Biome fixes
pnpm knip               # Detect unused files, dependencies, and exports
pnpm icons              # Regenerate bundled offline Iconify set (app/icons.json)
pnpm images             # Generate AVIF/WebP responsive image variants
```

---

## 🧪 Testing & Quality Assurance

### Unit, Property & Mutation Tests

Unit and property-based tests use **Vitest** (jsdom + Testing Library + `fast-check`). Mutation tests use **StrykerJS** with the Vitest runner. Both toolchains are pinned in `package.json`; Stryker `10.1.1` is required because older runners silently skip tests on Vitest 5.

```bash
# Unit tests (100% per-file coverage threshold in vitest.config.ts)
pnpm test               # single run
pnpm test:watch         # watch mode
pnpm test:coverage      # v8 coverage → coverage/

# Mutation tests → reports/mutation/mutation.html + mutation.json
pnpm test:mutation
pnpm test:mutation:quick
pnpm exec stryker run --mutate app/utils/getDirection.ts   # one file
pnpm exec stryker run --force                              # ignore incremental cache
```

Mutation scope is limited to application logic (utils, hooks, Redux slices, services, server actions, and database/CSP/cookie helpers). UI-only components and Playwright specs are outside the mutation target. `thresholds` in `stryker.config.json` are `break: 100`, `low: 95`, `high: 100`.

> [!NOTE]
> TypeScript 7 removed `ts.parseConfigFileTextToJson`, which Stryker uses to rewrite tsconfig paths in its sandbox. `tsconfigFile` points at `.stryker-tsconfig.json` so Stryker skips that preprocessor; Vitest still resolves `~/*` aliases from the real `tsconfig.json` copied into the sandbox.

### E2E, Accessibility, Visual, Performance & Security Suites

```bash
# Playwright desktop & cross-browser suites
pnpm test:e2e                # full Playwright suite
pnpm test:e2e:integration    # integration project
pnpm test:e2e:functional     # functional suites
pnpm test:e2e:a11y           # axe-core accessibility audits
pnpm test:e2e:visual         # visual checks
pnpm test:e2e:edge           # edge cases & visual regression

# Mobile, performance & fuzzing
pnpm test:e2e:mobile         # mobile Chromium + WebKit
pnpm test:e2e:perf           # resource budgets & performance checks
pnpm test:lighthouse         # desktop Lighthouse CI
pnpm test:lighthouse:mobile  # mobile Lighthouse CI
pnpm test:e2e:monkey         # gremlins.js fuzz suite
pnpm test:e2e:monkey:sweep   # multi-seed monkey sweep

# Security & audit aggregation
pnpm test:security:zap       # OWASP ZAP passive scan & header/CSP probes
pnpm zap:baseline            # ZAP baseline script
pnpm audit:summary           # Aggregate audit artifacts into reports
```

The CI workflow ([.github/workflows/test.yml](./.github/workflows/test.yml)) runs database migrations, production dependency audits, CycloneDX SBOM generation (`scripts/generate-sbom.py`), Vitest coverage, and the fast monkey suite on pushes/PRs, while running full monkey seed sweeps and Stryker mutation tests nightly or on `workflow_dispatch`.

---

## 🐳 Docker Deployment

You can build and run the application in a hardened, non-root `node:24-alpine` container using the provided [Dockerfile](./Dockerfile):

```bash
# 1. Build the production image (runs db:migrate and build automatically)
docker build -t hood-law-firm .

# 2. Run the container and map the production port
docker run -d \
  -p 3000:3000 \
  --env-file .env \
  --name hood-firm-instance \
  hood-law-firm
```

---

## 🌐 Netlify Deployment

The project is preconfigured for deployment on Netlify using [netlify.toml](./netlify.toml) (Node 24, bundled SQLite database, immutable asset caching, and security headers with per-request SSR CSP nonces).

To deploy:

1. Connect your repository to Netlify.
2. In the Netlify Dashboard, navigate to **Site Settings > Environment Variables** and define `BREVO_API_KEY`, `SENDER_EMAIL`, `OFFICE_RECEIVER_EMAIL`, `VITE_SITE_API`, `RECAPTCHA_SECRET_KEY`, and `VIEWED_COOKIE_SECRET`.
3. Trigger a manual deploy or push to the `main` branch.

---

## ⚖️ License

This project is licensed under the Apache License 2.0. See the [LICENSE](./LICENSE) file for the full text.

---

<div align="center">
  <sub>Built with ❤️ by Hussam Al-Bashir.</sub>
</div>
