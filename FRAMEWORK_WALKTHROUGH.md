# SDET Practice Lab — Step-by-Step E2E Framework Walkthrough

This guide explains **what we built**, **in what order**, **why each piece exists**, and the **core concepts & mechanisms** used in this project.

---

## Architecture Overview

```text
sdet-practice-lab-e2e/
├── src/
│   ├── pages/                 # Page Object Model (BasePage + 4 page classes)
│   ├── fixtures/              # Custom Playwright fixtures (DI + teardown)
│   ├── db/                    # PostgreSQL pool client (pg)
│   ├── data/                  # Static JSON & CSV datasets
│   └── utils/                 # Test data factory (Faker, Luxon, csv-parse)
├── tests/
│   ├── auth.setup.ts          # Shared auth setup project (.auth/user.json)
│   ├── smoke.spec.ts          # Critical-path @smoke suite
│   ├── ui/                    # Functional, data-driven, mocking, Shadow DOM, iframe, file I/O
│   ├── auth/                  # Redirects, storageState reuse, customer journey
│   ├── api/                   # REST API, Ajv schema, OpenAPI, chaining
│   ├── db/                    # Read-only & deep API-to-DB PostgreSQL checks
│   ├── a11y/                  # axe-core WCAG 2.1 AA audits (all 15 pages)
│   └── visual/                # toHaveScreenshot() visual regression baselines
├── k6/                        # Performance suite (smoke, load, stress, spike, soak)
├── .github/workflows/         # GitHub Actions CI/CD pipeline
├── .husky/                    # Git pre-commit quality gate
├── Dockerfile                 # Containerized Playwright runner
└── playwright.config.ts       # Central runner configuration
```

---

## Step 1: Project Setup & Configuration

**Files:** `package.json`, `tsconfig.json`, `playwright.config.ts`, `.env.example`, `.gitignore`

**Mechanisms & Concepts:**

- **Separate Automation Repo:** Tests live separately from the app (`sdet-practice-lab`), interacting strictly over HTTP (`BASE_URL`) and optionally PostgreSQL (`DATABASE_URL`).
- **Environment Switching (`dotenv`):** `playwright.config.ts` loads `.env` and defaults `BASE_URL` to `https://sdetpracticehub.nirmal-thanga.com/`. Override locally with `BASE_URL=http://localhost:8080`.
- **Projects:** 7 isolated Playwright projects:
  - `setup` — runs `*.setup.ts` before authenticated runs
  - `chromium`, `firefox`, `webkit` (Safari engine) — desktop cross-browser
  - `mobile-chrome` (`Pixel 10`), `mobile-safari` (`iPhone 17`) — responsive mobile viewports
  - `api` — fast HTTP/DB tests without launching a browser
- **Parallelism & Retries:** `fullyParallel: true`, configurable `WORKERS`, `retries: 2` on CI, `trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`.
- **Strict TypeScript:** `strict: true`, `resolveJsonModule: true`, `types: ['node']` catch bugs before tests run.
- **Secrets Hygiene:** `.env` and `.auth/` are in `.gitignore` so credentials and cookies are never committed.

---

## Step 2: Page Object Model (POM)

**Files:** `src/pages/BasePage.ts`, `HomePage.ts`, `ShopPage.ts`, `ProductDetailsPage.ts`, `AuthPage.ts`

**Why:** Keeps selectors and page actions in one place. If a UI label or ID changes, you fix one Page Object instead of 20 test files.

**Concepts Used:**

- **1-level Inheritance (`abstract class BasePage`):** Shared `page`, `brandLink`, `mobileMenuButton`, `openMobileMenuIfVisible()`, and `hasHorizontalOverflow()` live in `BasePage`; all 4 Page Objects extend it via `super(page)`.

- **User-facing locators first:** `getByRole('combobox')`, `getByRole('button')`, `getByLabel('Category')`, `getByRole('switch')`.
- **Web-first auto-waiting assertions:** `await expect(locator).toBeVisible()` retries automatically until ready (no brittle `waitForTimeout()` sleeps).
- **Handling custom CSS controls:** The `In stock only` toggle renders a styled `<span class="stock-switch-track">` over the hidden checkbox, so `ShopPage.toggleInStockOnly()` clicks `label.stock-switch` and asserts `toBeChecked()` / `not.toBeChecked()`.

---

## Step 3: Custom Fixtures (Dependency Injection)

**File:** `src/fixtures/testFixtures.ts`

**Mechanism:** Uses `base.extend<CustomFixtures>({ ... })` to inject reusable dependencies directly into any test signature:

| Fixture                                                  | Purpose                                                                                       |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `homePage`, `shopPage`, `productDetailsPage`, `authPage` | Pre-initialized Page Objects                                                                  |
| `makeAxeBuilder`                                         | Pre-configured `AxeBuilder` targeting `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`              |
| `dbPool`                                                 | Optional `pg.Pool` created from `DATABASE_URL`, auto-closed with `pool.end()` after each test |

**Key Concept:** Everything before `await use(value)` is **setup**; everything after `await use(value)` is **guaranteed teardown**.

---

## Step 4: Complex Web Elements & Real-App Flows

**Files:** `tests/smoke.spec.ts`, `tests/ui/shop-regression.spec.ts`, `tests/ui/shop-full-functional.spec.ts`, `tests/ui/shadow-dom-and-iframe.spec.ts`, `tests/ui/file-upload-download.spec.ts`

**Concepts Practiced:**

- **Search combobox:** `role="combobox"` with `.fill()` and status updates.
- **Dropdowns (`<select>`):** `.selectOption()` for Category & Sort (`price-asc`, `price-desc`), plus parsing rendered INR prices to assert numeric DOM order.
- **Range slider & toggles:** `.fill()` on `Maximum price`, `role="switch"` toggle, `Show passwords` toggle, `aria-expanded` cart/menu toggles.
- **Pagination:** Verifying `Page 1` ↔ `Page 2` navigation and `disabled`/`enabled` buttons.
- **Product comparison:** Selecting 3 items (`data-product-count="3"`), verifying the 4th checkbox is disabled, removing 1 item, clearing table.
- **Native `<dialog>` modal:** `Clear cart` → `Cancel` (keeps item) → `Yes, clear cart` (empties cart).
- **Expandable `<details>` accordions:** Delivery, Payment, and Stock info sections.
- **Shadow DOM (auto-piercing):** Playwright locators automatically pierce the open shadow root in `DeliveryEstimate` on `/shop/keyboard`.
- **Sandboxed `iframe`:** `page.frameLocator('iframe[title="Practice delivery guide"]')` on `/checkout` (runs when customer cart has an item).
- **File Upload:** `fileInput.setInputFiles(sampleCsvPath)` on real `/admin/inventory` (preview only — never saves in prod).
- **File Download:** `Promise.all([page.waitForEvent('download'), downloadLink.click()])` on real `/orders/:orderId` to validate `suggestedFilename()` and file contents.

---

## Step 5: Data-Driven Testing & Factories

**Files:** `src/data/testData.json`, `src/data/sample-inventory.csv`, `src/utils/testDataFactory.ts`, `tests/ui/data-driven.spec.ts`, `tests/ui/csv-and-faker.spec.ts`, `tests/api/api-data-driven.spec.ts`

**Concepts Used:**

- **JSON Parameterization:** Loops over `searchCases`, `pinCases`, `apiProductCases`, `apiInvalidQueryCases`, and `protectedApiEndpoints` to generate independent tests with clear names.
- **CSV Parsing (`csv-parse/sync`):** `loadInventoryCsv()` reads `sample-inventory.csv` and converts rows into typed objects (`cast: Number` for `stock`).
- **Dynamic Test Data (`@faker-js/faker` + `luxon`):** `createMockUser()` generates unique emails (timestamp + random alphanumeric), names, strong passwords, and `Asia/Kolkata` future delivery dates.

---

## Step 6: Authentication & `storageState` Reuse

**Files:** `tests/auth.setup.ts`, `tests/auth/auth-and-session.spec.ts`, `tests/auth/customer-journey.spec.ts`

**Mechanisms:**

- **API login over UI login:** Authenticating via `POST /api/auth/login` is faster and less flaky than typing into the login form for every test.
- **`storageState` reuse:** Captures session cookies from `request.storageState()` and passes them to `browser.newContext({ baseURL, storageState })`.
- **Clean session teardown:** Always calls `POST /api/auth/logout` in `finally` to avoid stale DB sessions.
- **Rate-limit awareness:** The app limits `/api/auth/login` and `/api/auth/register` to **10 requests per 15 min per IP**.
- **Safety guards:** Tests requiring credentials or write actions skip cleanly (`test.skip(...)`) when env vars are unset.

---

## Step 7: API Testing, Schema Validation & Chaining

**Files:** `tests/api/catalogue-api.spec.ts`, `api-data-driven.spec.ts`, `api-schema-validation.spec.ts`, `api-openapi-and-chaining-readonly.spec.ts`, `api-chaining-e2e.spec.ts`

**Concepts Used:**

- **`APIRequestContext` (`request` fixture):** Direct HTTP testing (`GET`, `POST`, `PUT`, `DELETE`) without browser overhead.
- **JSON Schema Validation (`ajv`):** Compiles strict schemas (`required`, `type`, `minimum`, `additionalProperties: false`) to catch contract regressions automatically.
- **OpenAPI Contract Check:** Verifies `/api/openapi.json` documents core paths (`/health`, `/products`, `/auth/login`, `/cart`, `/orders`).
- **Read-only Chaining:** `GET /api/categories` → extract category → `GET /api/products?category=...` → extract `id` → `GET /api/products/:id`.
- **Full 10-Step Mutating Lifecycle** _(gated by `ALLOW_API_MUTATIONS=true`)_:
  `register (201)` → `duplicate (409)` → `login + /me` → `pick in-stock product` → `PUT/GET cart` → `PUT/DELETE wishlist (optimistic version)` → `POST order (201)` → **idempotency replay (`200`, same order ID)** → `GET orders` → `POST cancel` → `DELETE cart + logout (204) + verify /me (401)`.

---

## Step 8: Deep PostgreSQL Database Validation

**Files:** `src/db/client.ts`, `tests/db/database-validation.spec.ts`

**Mechanisms:**

- **`pg.Pool`:** Connects via `DATABASE_URL` (auto-skips when unset). Uses parameterized SQL (`$1`) to prevent SQL injection.
- **Read-only checks:** Matches `Product` & `Category` tables against API responses and verifies zero negative prices/stocks and exact `OrderItem.lineTotalPaise = unitPricePaise * quantity`.
- **Deep transactional lifecycle** _(requires `DATABASE_URL` + `ALLOW_API_MUTATIONS=true`)_:
  Verifies `User` (lowercase email + `$argon2` hash), `Session` (created on login, deleted on logout), `CartItem`, `Wishlist` version increment, `Order`/`OrderItem` totals, `Product.stock` decrement on confirm & restoration on cancel, and deletes test rows in `finally`.

---

## Step 9: Accessibility Testing (`axe-core`)

**File:** `tests/a11y/accessibility.spec.ts`

**Concepts:**

- Scans **all 15 routes**: 9 public (`/`, `/shop`, `/shop/keyboard`, `/cart`, `/login`, `/register`, `/signed-out`, 404, `/delivery-help.html`), 3 customer (`/checkout`, `/orders`, `/wishlist`), and 3 admin (`/admin/inventory`, `/admin/users`, `/admin/discounts`).
- Uses WCAG 2.1 AA tags and fails only on `critical` / `serious` violations with formatted node summaries.
- Waits for `getByRole('heading', { level: 1 }).toBeVisible()` instead of `networkidle` (avoids timeouts on persistent SPA connections).

---

## Step 10: Network Mocking & Visual Regression

**Files:** `tests/ui/network-mocking.spec.ts`, `tests/visual/visual-regression.spec.ts`

- **Fault Injection (`page.route()`):** Simulates HTTP `503`, offline/aborted requests (`route.abort('failed')`), and `1000ms` latency to prove the UI renders error alerts, retry buttons, and loading states gracefully.
- **Visual Regression (`toHaveScreenshot()`):** Compares full-page screenshots of `/` and `/shop` against stored baseline PNGs (`maxDiffPixelRatio: 0.03`).

---

## Step 11: Code Quality Gates & Allure Reporting

**Files:** `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `.husky/pre-commit`, `playwright.config.ts`

- **ESLint (`eslint-plugin-playwright`):** Catches anti-patterns (like `toBe(array.length)` instead of `toHaveLength()`).
- **Prettier:** Enforces consistent formatting across `.ts`, `.js`, `.json`, `.yml`, and `.md`.
- **Husky + `lint-staged`:** Automatically formats, lints, and runs `npm run typecheck` on every `git commit`.
- **Multi-Format Reporting:**
  - `list` — fast terminal feedback
  - `html` — Playwright trace/screenshot viewer (`npm run report`)
  - `junit` — CI-compatible XML (`test-results/junit.xml`)
  - `allure-playwright` — executive dashboards with `allure.epic`, `allure.feature`, `allure.severity`, and `test.step(...)` (`npm run report:allure`)

---

## Step 12: Performance Testing (`k6`)

**Files:** `k6/shared.js`, `smoke.js`, `load.js`, `stress.js`, `spike.js`, `soak.js`

- **Default safety:** Targets `http://localhost:8080` so load tests never hit production accidentally.
- **Custom Metrics:** Per-endpoint `Trend` (`health_latency_ms`, `products_latency_ms`, `product_detail_latency_ms`, `categories_latency_ms`), `Rate` (`business_errors`), and `Counter` (`flow_iterations`).
- **5 Standard Profiles:**
  - `npm run k6:smoke` — 2 VUs, 30s
  - `npm run k6:load` — 10 → 20 VUs, per-endpoint `p(95)` / `p(99)` thresholds
  - `npm run k6:stress` — 10 → 30 → 60 → 100 VUs (breaking point)
  - `npm run k6:spike` — 5 → 80 → 5 VUs (sudden surge & recovery)
  - `npm run k6:soak` — 15 VUs for 30m (`SOAK_DURATION` overridable)

---

## Step 13: Docker & GitHub Actions CI/CD

**Files:** `Dockerfile`, `.dockerignore`, `.github/workflows/playwright.yml`

- **Docker:** Builds a reproducible Linux container with Node 22 + Playwright Chromium + OS deps (`npx playwright install --with-deps chromium`).
- **GitHub Actions Pipeline:**
  - **Triggers:** `push`/`pull_request` on `main`, nightly cron (`0 2 * * *`), and manual `workflow_dispatch` with `base_url` input.
  - **Job 1 (`quality-and-api`):** `typecheck`, `lint`, `format:check`, and `test:api`.
  - **Job 2 (`e2e-sharded`):** Cross-browser & mobile matrix (`chromium`, `firefox`, `webkit`, `mobile-chrome`, `mobile-safari`) split across **2 shards** (`--shard=1/2`, `2/2`) with 4 workers each.
  - **Job 3 (`publish-allure-pages`):** Merges all shard artifacts into a single Allure HTML report and deploys to **GitHub Pages** on `main`.
  - **Job 4 (`notify-slack-on-failure`):** Sends a Slack alert when `SLACK_WEBHOOK_URL` secret is configured.

---

## Step 14: TypeScript Programming Concepts Used

| Concept                                    | Example in This Project                                                                                                         | Where Used                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **`type` aliases**                         | `CustomFixtures`, `MockUser`, `InventoryCsvRow`, `ProductDto`                                                                   | `src/fixtures/testFixtures.ts`, `src/utils/testDataFactory.ts`, `tests/api/catalogue-api.spec.ts` |
| **Union & literal types**                  | `'default' \| 'price-asc' \| 'price-desc'`, `Pool \| null`, `string \| null`                                                    | `src/pages/ShopPage.ts`, `src/db/client.ts`                                                       |
| **Generics (`<T>`)**                       | `base.extend<CustomFixtures>`, `dbPool.query<{ id: string }>(...)`, `new Map<string, ...>()`                                    | `testFixtures.ts`, `tests/db/database-validation.spec.ts`                                         |
| **Classes & `readonly` fields**            | `export class ShopPage { readonly page: Page; ... }` with typed `async` methods returning `Promise<void>`                       | `src/pages/*.ts`                                                                                  |
| **`import type`**                          | `import type { Pool } from 'pg';`, `import type { Page } from '@playwright/test';` (zero runtime overhead)                      | `testFixtures.ts`, `accessibility.spec.ts`                                                        |
| **Type predicates**                        | `.filter((match): match is RegExpMatchArray => match !== null)`                                                                 | `tests/ui/shop-full-functional.spec.ts`                                                           |
| **Optional chaining & nullish coalescing** | `process.env.BASE_URL ?? '...'`, `wishBody.version ?? 0`                                                                        | `playwright.config.ts`, `tests/api/api-chaining-e2e.spec.ts`                                      |
| **`async` / `await` & `Promise.all`**      | `const [download] = await Promise.all([page.waitForEvent('download'), downloadLink.click()])`                                   | `tests/ui/file-upload-download.spec.ts`                                                           |
| **`try` / `finally` cleanup**              | Always logs out, closes browser context, and deletes test DB rows even if an assertion fails                                    | `auth-and-session.spec.ts`, `database-validation.spec.ts`                                         |
| **Immutable sorting & collection methods** | `[...prices].sort((a, b) => a - b)`, `.map()`, `.filter()`, `.find()`, `.some()`, `new Map()`                                   | `shop-full-functional.spec.ts`, `catalogue-api.spec.ts`, `database-validation.spec.ts`            |
| **Compiler rules (`tsconfig.json`)**       | `strict: true`, `resolveJsonModule: true`, `esModuleInterop: true`, `forceConsistentCasingInFileNames: true`, `types: ["node"]` | `tsconfig.json`                                                                                   |

### OOP Concepts Used

- **Classes & Objects:** `HomePage`, `ShopPage`, `ProductDetailsPage`, and `AuthPage` are instantiated via `new ...Page(page)` in fixtures.
- **Inheritance (`extends` + `super`) & Abstraction (`abstract class`):** `abstract class BasePage` holds shared header/menu/overflow logic; all 4 Page Objects extend `BasePage` (shallow 1-level hierarchy).
- **Encapsulation:** Each Page Object bundles its locators and actions together with `readonly` properties.
- **Composition & Dependency Injection:** Custom fixtures compose and inject Page Objects, `makeAxeBuilder`, and `dbPool` into tests.
- **Single Responsibility Principle (SOLID):** Separate modules for UI pages, DB pool, data factories, and specs.

---

## Quick Command Cheat Sheet

```bash
# Quality checks
npm run format:check && npm run lint && npm run typecheck

# Playwright suites
npm test                  # All projects
npm run test:smoke        # @smoke only
npm run test:regression   # @regression only
npm run test:cross-browser # Chromium + Firefox + WebKit
npm run test:mobile       # Mobile Chrome (Pixel 10)
npm run test:mobile-safari # Mobile Safari (iPhone 17)
npm run test:api          # API & schema suite
npm run test:a11y         # axe-core WCAG 2.1 AA
npm run test:db           # PostgreSQL validation (needs DATABASE_URL)
npm run report            # Open Playwright HTML report
npm run report:allure     # Build & open Allure report (requires Allure CLI)

# Docker
docker build -t sdet-practice-lab-e2e .
docker run --rm -e BASE_URL=https://sdetpracticehub.nirmal-thanga.com/ sdet-practice-lab-e2e

# Local full-write validation
BASE_URL=http://localhost:8080 ALLOW_API_MUTATIONS=true \
  DATABASE_URL="postgresql://sdet:sdet_local_dev_pw@127.0.0.1:5432/sdet_practice_lab?schema=public" \
  npm run test:db
```
