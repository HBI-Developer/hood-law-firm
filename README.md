# ⚖️ Hood Bin Adel Law Firm

<div align="center">
  <img align="center" src="./public/icon.svg" alt="Hood Lawfirm Icon" width="200px">
  <br><br>
  <p align="center">
    <strong>مكتب هود بن عادل للمحاماة والاستشارات القانونية</strong>
  </p>
  <p align="center">
    A premium, fully localized, and highly performant digital portal designed for a modern legal firm. Built on React 19, React Router v7, Drizzle ORM, and Tailwind CSS.
  </p>

  <p align="center">
    <a href="#key-features">Features</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#database-schema">Database Schema</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#docker-deployment">Docker</a> •
    <a href="#license">License</a>
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/React-19.2.7-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/React_Router-v7.12.0-F44250?style=for-the-badge&logo=reactrouter&logoColor=white" alt="React Router v7" />
    <img src="https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.9" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4.1-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/Drizzle_ORM-0.45.2-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black" alt="Drizzle ORM" />
    <img src="https://img.shields.io/badge/SQLite-3-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
    <img src="https://img.shields.io/badge/License-Apache_2.0-D22128?style=for-the-badge" alt="Apache 2.0 License" />
  </p>
</div>

---

## 📖 Overview

The **Hood Law Firm** platform is a state-of-the-art web application engineered to project professionalism, trust, and operational excellence. It serves as an interactive bridge between clients and legal practitioners, incorporating localized content structures, secure application workflows, and a high-performance content delivery engine.

Developed with a server-rendered (SSR) architecture, the portal guarantees stellar search-engine indexing (SEO), rapid interactive responses, and a fully customizable administration backend powered by **SQLite** and **Drizzle ORM**.

---

## ✨ Key Features

### 🌐 Native Bilingualism & RTL Engine

- **Dual Language Engine**: Deep integration with `i18next` providing fully native translation suites in Arabic (`ar`) and English (`en`).
- **Dynamic RTL/LTR Switching**: Real-time layout adaptation (including fonts, grid directions, alignments, and icons) using the `direction` layout analyzer.
- **SEO-Optimized Localized Routing**: Prefix-based routes (`/:lang/...`) ensuring search engine crawlers index both versions independently.

### 📝 Dynamic Content Engines (Blog & Legal Guides)

- **Category-Based Blog**: Rich reading platform with pagination support, view counters, and clean slug-based navigation.
- **User-Centric Reading Experience**: Features like dynamic reading progress indicators, and estimated reading time calculations.
- **Legal Resources Hub**: Structured repository for terms, client policies, and legal advisory articles.

### 💼 Career Portal & Applicant Screening

- **Interactive Careers Board**: Showcases active employment opportunities, job specifications, requirements, and strict deadlines.
- **Secure Document Upload**: Multi-part application forms utilizing Zod validation schemas for CV uploads (under strict size and PDF format limits).

### 🔒 Enterprise Integrations & Security

- **Brevo API Integration**: Back-end automated routing of contact inquiries and job applications directly to the firm's inbox.
- **Google reCAPTCHA v3 Shield**: Sophisticated client-side and server-side token validation preventing spam submissions without hurting user conversions.
- **Aria Accessibility (a11y)**: Built using `react-aria-components` to ensure standard-compliant accessibility for diverse users.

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

- **Framework**: [React 19](https://react.dev/) (Concurrent rendering, Server Components / actions ready).
- **Routing**: [React Router v7](https://reactrouter.com/) (serving as both layout router and server build system).
- **State Management**: [Redux Toolkit](https://redux-toolkit.js.org/) & [React Redux](https://react-redux.js.org/).
- **Styling**: [Tailwind CSS v4.0](https://tailwindcss.com/) (modern CSS-first processing with Vite).
- **Animations**: CSS custom variables & micro-animations.

### Backend & Database

- **Database Engine**: [SQLite](https://sqlite.org/) (embedded `better-sqlite3` instance).
- **Database ORM**: [Drizzle ORM](https://orm.drizzle.team/) (type-safe queries and relations mapping).
- **Data Validation**: [Zod](https://zod.dev/) (runtime verification schemas).

### Integrations

- **Email Deliverability**: [@getbrevo/brevo](https://www.brevo.com/) (Transactional API integration).
- **Human Verification**: [Google reCAPTCHA v3](https://developers.google.com/recaptcha) protection.
- **Maps & Geospatial**: Google Maps embed iframe.

---

## 🏗️ Project Architecture

The directory follows a highly modular, layer-separated architecture to isolate UI components, store management, routing, and database transactions.

```text
├── app/
│   ├── assets/               # SVGs, high-quality images, and localized logos
│   ├── classes/              # OOP utility helpers and design classes
│   ├── components/           # Reusable UI controls (e.g., reCAPTCHA providers, maps)
│   ├── databases/            # Database definitions, schemas, and SQLite instances
│   │   ├── schema.ts         # Drizzle table schemas and relations
│   │   └── config.server.ts  # Database initialization (better-sqlite3 server side)
│   ├── hooks/                # Custom React hooks (localization, viewport, styling)
│   ├── i18n/                 # Localization catalogs (ar.json, en.json) and config
│   ├── layouts/              # Main multi-page shell (MainLayout.tsx)
│   ├── routes/               # Page controllers & server actions/loaders
│   │   ├── home/             # Main landing view
│   │   ├── about/            # Firm background page
│   │   ├── services/         # Practice areas lists
│   │   ├── service/          # Detail view for single practice areas
│   │   ├── blog/             # Legal articles feeds
│   │   ├── article/          # Individual article reader
│   │   ├── careers/          # Job vacancies listings & application forms
│   │   ├── contact/          # Consultations and contacts forms
│   │   └── legal/            # Terms of service and privacy rules
│   ├── store/                # Redux slices and setup
│   ├── utils/                # General formatting and calculation helpers
│   ├── routes.ts             # React Router v7 localized routes definition
│   ├── root.tsx              # Application entry point, document structure
│   └── app.css               # Global stylesheets, Tailwind configuration
├── public/                   # Public assets (manifests, robot.txt)
├── Dockerfile                # Production Docker container definition
├── package.json              # Project manifests & dependencies
├── vite.config.ts            # Vite builds and React Router dev configuration
└── react-router.config.ts    # React Router build target instructions
```

---

## 🗄️ Database Schema & Models

Below is the database architecture defined in [app/databases/schema.ts](file:///var/mnt/a392b924-ed33-47ec-b384-6e7ba2c089c9/Projects/hood-law-firm/app/databases/schema.ts) mapping the firm's relations:

| Table Name            | Primary Key               | Attributes / Columns                                                                                                                                                                                                              | Description / Relations                                                                                      |
| :-------------------- | :------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- |
| **`blog_categories`** | `id (int, autoincrement)` | `category (text)`                                                                                                                                                                                                                 | Stores blog categories. Has a 1-to-many relationship with articles.                                          |
| **`articles`**        | `id (int, autoincrement)` | `title (text)`, `image (text)`, `content (text)`, `slug (text)`, `lang (text)`, `created_at (int)`, `modified_at (int)`, `category (int)`, `views (int)`                                                                          | Blog articles table. Links to categories via `category` foreign key. Supports dynamic languages (`ar`/`en`). |
| **`awards`**          | `id (int, autoincrement)` | `name (text)`, `image (text)`                                                                                                                                                                                                     | Awards, listings, and recognitions received by the firm.                                                     |
| **`legal`**           | `id (int, autoincrement)` | `title (text)`, `content (text)`, `slug (text)`, `lang (text)`                                                                                                                                                                    | Dynamic legal resources and agreements pages.                                                                |
| **`careers`**         | `id (int, autoincrement)` | `title (text)`, `overview (text)`, `opportunities (int)`, `type (int)`, `deadline (int)`, `description (text)`, `requirements (text)`, `duties (text)`, `expectations (text)`, `experience (text)`, `notes (text)`, `lang (text)` | Careers page vacancies. Tracks deadlines, requirements, and job types.                                       |
| **`stats`**           | `id (int, autoincrement)` | `label (text)`, `icon (text)`, `stat (int)`, `prefix (text)`, `suffix (text)`, `lang (text)`                                                                                                                                      | Real-time statistics counters shown on the landing page.                                                     |
| **`services`**        | `id (int, autoincrement)` | `image (text)`, `icon (text)`, `label (text)`, `overview (text)`, `description (text)`, `features (text)`, `process (text)`, `reasons (text)`, `faq (text)`, `slug (text)`, `lang (text)`                                         | Detailed pages for firm practice areas (corporate, family law, etc.).                                        |
| **`team`**            | `id (int, autoincrement)` | `job (int)`, `name (text)`, `image (text)`, `bio (text)`, `lang (text)`                                                                                                                                                           | Firm attorneys, paralegals, and consultants profile index.                                                   |
| **`testimonials`**    | `id (int, autoincrement)` | `name (text)`, `position (text)`, `testimonial (text)`, `lang (text)`                                                                                                                                                             | Client reviews and testimonial showcase.                                                                     |

---

## ⚙️ Environment Configuration

To run the application successfully with full forms capabilities, create a `.env` file in the root directory:

```env
# Brevo SMTP/API Credentials (Server-side)
BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SENDER_EMAIL=noreply@hoodlawfirm.com
OFFICE_RECEIVER_EMAIL=office@hoodlawfirm.com

# Google reCAPTCHA Verification (Client-side & Server-side)
VITE_SITE_API=6Lxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx  # Public site key
RECAPTCHA_SECRET_KEY=6Lxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx  # Secret API key
```

---

## 🚀 Getting Started

### 📋 Prerequisites

- **Node.js**: `v24.x` LTS (`v22.22+` minimum).
- **Package Manager**: `pnpm` (lockfile is `pnpm-lock.yaml`).

### 🔧 1. Clone & Install Dependencies

```bash
# Clone the repository
git clone https://github.com/<your-username>/hood-law-firm.git
cd hood-law-firm

# Install dependencies using pnpm
pnpm install

# Alternatively, using npm
npm install
```

### 💻 2. Run the Development Server

Launch the hot-reloading development server:

```bash
pnpm dev

# Or
npm run dev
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

---

## 🧪 Testing

Unit tests use **Vitest** (jsdom + Testing Library). Mutation tests use **StrykerJS** with the
Vitest runner. Both toolchains are pinned in `package.json`; Stryker 10.1.1 is required because
older runners silently skip tests on Vitest 5.

```bash
# Unit tests
pnpm test               # single run
pnpm test:watch         # watch mode
pnpm test:coverage      # v8 coverage → coverage/

# Mutation tests → reports/mutation/mutation.html + mutation.json
pnpm test:mutation
pnpm exec stryker run --mutate app/utils/getDirection.ts   # one file
pnpm exec stryker run --force                              # ignore incremental cache
```

Mutation scope is limited to application logic (utils, hooks, Redux slices, server actions and
the submission service). Data-heavy `SQLite.server.ts`, UI-only components and Playwright specs
are outside the mutation target. `thresholds` in `stryker.config.json` are `break: 85`,
`low: 90`, `high: 95`. The CI workflow runs coverage on every PR and mutation tests nightly or on
demand, uploading both reports as artifacts.

> Note: TypeScript 7 removed `ts.parseConfigFileTextToJson`, which Stryker uses to rewrite tsconfig
> paths in its sandbox. `tsconfigFile` points at a non-existent file so Stryker skips that
> preprocessor; Vitest still resolves `~/*` aliases from the real `tsconfig.json` copied into the
> sandbox.

---

## 🐳 Docker Deployment

You can build and run the application in a sandboxed container using the provided [Dockerfile](file:///var/mnt/a392b924-ed33-47ec-b384-6e7ba2c089c9/Projects/hood-law-firm/Dockerfile):

```bash
# 1. Build the production image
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

The project is preconfigured for deployment on Netlify using [netlify.toml](file:///var/mnt/a392b924-ed33-47ec-b384-6e7ba2c089c9/Projects/hood-law-firm/netlify.toml).

To deploy:

1. Connect your repository to Netlify.
2. In the Netlify Dashboard, navigate to **Site Settings > Environment Variables** and define `BREVO_API_KEY`, `SENDER_EMAIL`, `OFFICE_RECEIVER_EMAIL`, `VITE_SITE_API`, and `RECAPTCHA_SECRET_KEY`.
3. Trigger a manual deploy or push to `main` branch.

---

## ⚖️ License

This project is licensed under the Apache License 2.0. See the [LICENSE](file:///var/mnt/a392b924-ed33-47ec-b384-6e7ba2c089c9/Projects/hood-law-firm/LICENSE) file for the full text.

---

<div align="center">
  <sub>Built with ❤️ by Hussam Al-Bashir.</sub>
</div>
