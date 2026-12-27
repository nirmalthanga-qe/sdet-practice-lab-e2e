# SDET Practice Lab — E2E Automation Framework

Standalone Playwright + TypeScript test automation suite covering:

- **Page Object Model (POM):** `src/pages/`
- **Custom Fixtures:** `src/fixtures/testFixtures.ts` (page objects, `makeAxeBuilder`, optional `dbPool`)
- **Smoke & Regression UI Suites:** `tests/smoke.spec.ts`, `tests/ui/`
- **Mobile Responsive Suite:** `mobile-chrome` (`Pixel 10`) & `mobile-safari` (`iPhone 17`) projects
- **API Testing:** `tests/api/catalogue-api.spec.ts` (`APIRequestContext`)
- **Database Validation:** `tests/db/database-validation.spec.ts` (PostgreSQL via `pg`, auto-skips when `DATABASE_URL` is unset)
- **Accessibility Testing:** `tests/a11y/accessibility.spec.ts` (`@axe-core/playwright`, WCAG 2.1 AA)
- **Docker:** `Dockerfile` & `.dockerignore`
- **CI/CD:** `.github/workflows/playwright.yml` (GitHub Actions matrix for API, Desktop, Mobile)
- **Performance Testing:** `k6/load-test.js`

## Quick Start

```bash
npm install
npx playwright install chromium
cp .env.example .env   # Optional: override BASE_URL or set DATABASE_URL
```

## Run Commands

| Command                   | Description                                               |
| ------------------------- | --------------------------------------------------------- |
| `npm test`                | Run all projects (desktop, mobile, API, DB)               |
| `npm run test:smoke`      | Run `@smoke` tests                                        |
| `npm run test:regression` | Run `@regression` tests                                   |
| `npm run test:desktop`    | Run Desktop Chrome project                                |
| `npm run test:mobile`     | Run Mobile Chrome (`Pixel 5`) project                     |
| `npm run test:api`        | Run API tests only                                        |
| `npm run test:db`         | Run PostgreSQL validation tests (requires `DATABASE_URL`) |
| `npm run test:a11y`       | Run `axe-core` accessibility audits                       |
| `npm run test:ui`         | Open interactive Playwright UI Mode                       |
| `npm run test:headed`     | Run with visible browser window                           |
| `npm run typecheck`       | Run TypeScript type check                                 |
| `npm run report`          | Open HTML test report                                     |

## Docker

```bash
docker build -t sdet-practice-lab-e2e .
docker run --rm -e BASE_URL=https://sdetpracticehub.nirmal-thanga.com/ sdet-practice-lab-e2e
```

## k6 Performance Suite

```bash
npm run k6:smoke    # 2 VUs, 30s sanity check
npm run k6:load     # Peak load (10 -> 20 VUs, per-endpoint p95/p99)
npm run k6:stress   # Breaking-point ramp (10 -> 100 VUs)
npm run k6:spike    # Sudden burst (5 -> 80 -> 5 VUs)
npm run k6:soak     # Endurance (15 VUs for 30m; override via SOAK_DURATION)
```

_(Defaults to `http://localhost:8080` so load tests never accidentally target production.)_

See [PLAYWRIGHT_GUIDE.md](./PLAYWRIGHT_GUIDE.md) for installation methods, launch commands, and `tsconfig.json` notes.
