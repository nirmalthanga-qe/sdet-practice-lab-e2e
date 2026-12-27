# Playwright Installation & Test Launch Guide

A step-by-step reference for installing Playwright (different methods) and running tests from the terminal or VS Code.

---

## 1. Prerequisites

Check that Node.js and npm are installed:

```bash
node -v   # Recommended: v18+ (LTS)
npm -v
```

---

## 2. Different Types of Playwright Installation

### Method A: Official Interactive Setup (Quickest)

Use Playwright's scaffolding wizard for a new project:

```bash
mkdir my-playwright-project
cd my-playwright-project
npm init playwright@latest
```

The wizard asks you:

1. **TypeScript or JavaScript** (choose `TypeScript`)
2. **Where to put tests** (default: `tests`)
3. **Add a GitHub Actions workflow?** (`true` / `false`)
4. **Install Playwright browsers?** (`true` — downloads Chromium, Firefox, WebKit)

---

### Method B: Manual Setup From Scratch (Used in This Project)

Best when you want full control over dependencies, config, and learning every piece:

```bash
# 1. Create project folder and initialize package.json
mkdir sdet-practice-lab-e2e
cd sdet-practice-lab-e2e
npm init -y

# 2. Install Playwright Test, TypeScript, and Node types as devDependencies
npm install -D @playwright/test typescript @types/node

# 3. Download browsers (all or just Chromium)
npx playwright install            # Chromium, Firefox, WebKit
npx playwright install chromium   # Only Chromium (faster)
```

Then create:

- `tsconfig.json` (TypeScript settings)
- `playwright.config.ts` (Playwright runner settings, `baseURL`, reporters, projects)
- `.gitignore` (ignore `node_modules/`, `test-results/`, `playwright-report/`, `.env`)
- `tests/smoke.spec.ts` (your first test)

> **Why `npm install -D`?**
> `-D` (same as `--save-dev`) saves packages under `devDependencies` because test tools are not part of a production app bundle.

---

### Method C: Installing Specific Browsers & OS Dependencies

```bash
# Install a single browser
npx playwright install chromium
npx playwright install firefox
npx playwright install webkit

# Install browsers + required OS libraries (needed on Linux / CI / Docker)
npx playwright install --with-deps chromium
```

---

### Method D: VS Code Extension Setup

1. Open VS Code → Extensions (`Cmd+Shift+X` on macOS, `Ctrl+Shift+X` on Windows/Linux).
2. Search for **Playwright Test for VSCode** (`ms-playwright.playwright`) and install it.
3. For a brand-new project via VS Code: open Command Palette (`Cmd+Shift+P`) → run **`Test: Install Playwright`**.
4. In an existing project, open the **Testing** beaker icon in the sidebar to run, debug, and record tests visually.

---

### Method E: Docker Installation (CI / Reproducible Runs)

Instead of installing Node and browsers locally, you can run inside Microsoft's official image:

```bash
docker pull mcr.microsoft.com/playwright:v1.59.1-noble
```

_(Make sure the image version tag matches your `@playwright/test` version in `package.json`.)_ We will build a custom `Dockerfile` for this project in Step 7.

---

### Method F: Other Languages (Reference)

Playwright is not limited to Node.js:

- **Python:** `pip install playwright && playwright install`
- **Java:** Add `com.microsoft.playwright:playwright` to Maven/Gradle
- **.NET:** `dotnet add package Microsoft.Playwright`

---

## 3. Common Mistake: `npm playwright test` vs `npx playwright test`

| Command               | Works? | Why                                                                          |
| --------------------- | ------ | ---------------------------------------------------------------------------- |
| `npx playwright test` | Yes    | `npx` runs the local `playwright` binary from `node_modules/.bin/`           |
| `npm test`            | Yes    | Runs the `"test"` script defined in `package.json`                           |
| `npm run test:ui`     | Yes    | Runs custom script `"test:ui"` from `package.json` (`npm run <script-name>`) |
| `npm playwright test` | **No** | `npm` does not have a built-in `playwright` subcommand                       |

> **Tip:** When passing extra Playwright flags through `npm test`, add `--` before the flags:
>
> ```bash
> npm test -- --headed
> npm test -- tests/smoke.spec.ts
> ```

---

## 4. This Project's `package.json` Scripts

| Script Command        | Underlying Command         | What It Does                                  |
| --------------------- | -------------------------- | --------------------------------------------- |
| `npm test`            | `playwright test`          | Run all tests headlessly                      |
| `npm run test:ui`     | `playwright test --ui`     | Open interactive Playwright UI Mode           |
| `npm run test:headed` | `playwright test --headed` | Run tests with a visible browser window       |
| `npm run report`      | `playwright show-report`   | Open the last HTML test report                |
| `npm run typecheck`   | `tsc --noEmit`             | Check TypeScript types without emitting files |

---

## 5. Playwright Test Launch Commands Cheatsheet

### Running Tests

```bash
# Run all tests (headless)
npx playwright test

# Run a single test file
npx playwright test tests/smoke.spec.ts

# Run multiple files
npx playwright test tests/smoke.spec.ts tests/shop-elements.spec.ts

# Run all tests inside a folder
npx playwright test tests/api/

# Run a specific test by title (regex match)
npx playwright test -g "home page loads"

# Run tests matching a tag (e.g. @smoke)
npx playwright test --grep @smoke

# Exclude tests matching a tag
npx playwright test --grep-invert @slow

# Run only on a specific browser project
npx playwright test --project=chromium

# Re-run only failed tests from the last run
npx playwright test --last-failed
```

### Viewing & Debugging

```bash
# Run with visible browser window
npx playwright test --headed

# Open interactive UI Mode (watch mode, time-travel trace)
npx playwright test --ui

# Open Playwright Inspector to step through actions line by line
npx playwright test --debug

# Debug a single test file
npx playwright test tests/smoke.spec.ts --debug
```

### Environment Variables

```bash
# Override baseURL for a single run (macOS / Linux)
BASE_URL=http://localhost:8080 npx playwright test
BASE_URL=https://sdetpracticehub.nirmal-thanga.com/ npx playwright test
```

### Workers, Retries & Stability

```bash
# Run tests sequentially (1 worker)
npx playwright test --workers=1

# Run with 4 parallel workers
npx playwright test --workers=4

# Retry failing tests up to 2 times
npx playwright test --retries=2

# Repeat a test 3 times to check for flakiness
npx playwright test tests/smoke.spec.ts --repeat-each=3
```

### Reports, Traces & Codegen

```bash
# Choose a reporter for a single run
npx playwright test --reporter=list
npx playwright test --reporter=line
npx playwright test --reporter=dot
npx playwright test --reporter=html

# Open the generated HTML report
npx playwright show-report

# Open a saved trace zip file
npx playwright show-trace test-results/<folder>/trace.zip

# Record actions and generate locators automatically
npx playwright codegen https://sdetpracticehub.nirmal-thanga.com/
```

---

## 6. Updating Playwright Later

```bash
npm install -D @playwright/test@latest
npx playwright install
npx playwright --version
```

---

## 7. Fixing the Red Underline on `process`

If VS Code shows:
`Cannot find name 'process'. Do you need to install type definitions for node?`

`process` (used in `process.env.CI`, `process.env.BASE_URL`, etc.) is a Node.js global, not a browser global. TypeScript needs Node's type definitions to recognize it.

### Fix Step by Step

1. **Install `@types/node` as a dev dependency:**
   ```bash
   npm install -D @types/node
   ```
2. **Tell TypeScript to load Node types in `tsconfig.json`:**
   ```json
   {
     "compilerOptions": {
       "types": ["node"]
     },
     "include": ["tests/**/*.ts", "playwright.config.ts"]
   }
   ```
   Make sure the file using `process` (e.g., `playwright.config.ts`) is matched by `"include"`.
3. **Restart the TypeScript server in VS Code** if the red underline does not clear right away:
   - Press `Cmd+Shift+P` (macOS) or `Ctrl+Shift+P` (Windows/Linux)
   - Run **`TypeScript: Restart TS Server`**
4. **Verify from the terminal:**

   ```bash
   npx tsc --noEmit
   ```

   _(Or add `"typecheck": "tsc --noEmit"` under `"scripts"` in your project's `package.json`, then run `npm run typecheck`.)_

   ```json
   "scripts": {
     "test": "playwright test",
     "typecheck": "tsc --noEmit"
   }
   ```

---

## 8. `tsconfig.json` Rules Explained

This project's `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "types": ["node"]
  },
  "include": ["tests/**/*.ts", "playwright.config.ts"]
}
```

| Rule                                     | What It Does                                                           | Why We Use It                                                                         |
| ---------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `target: "ES2022"`                       | Sets the JavaScript language level TypeScript targets                  | Supports modern JS features (`async/await`, optional chaining, `Object.hasOwn`, etc.) |
| `module: "CommonJS"`                     | Defines the module format for compiled output                          | Matches default Node/Playwright `package.json` (`"type": "commonjs"`)                 |
| `strict: true`                           | Enables all strict type checks (null checks, no implicit `any`, etc.)  | Catches bugs early while writing tests and Page Objects                               |
| `esModuleInterop: true`                  | Allows clean default imports from CommonJS packages                    | Lets you write `import x from 'pkg'` reliably                                         |
| `skipLibCheck: true`                     | Skips type-checking inside `node_modules/**/*.d.ts`                    | Faster type checks; avoids errors from third-party libraries                          |
| `forceConsistentCasingInFileNames: true` | Requires import path casing to match actual filenames                  | Prevents tests passing on macOS/Windows and failing on Linux CI                       |
| `types: ["node"]`                        | Includes Node.js global types (`process`, `Buffer`, `__dirname`, etc.) | Removes red underlines on `process.env.*`                                             |
| `include`                                | Lists which files TypeScript checks                                    | Covers all test files and `playwright.config.ts`                                      |

### Note for TypeScript 6+

In TypeScript 6.0, `"moduleResolution": "Node"` (legacy `node10`) was removed and triggers error `TS5108`. Leave `moduleResolution` out when using `"module": "CommonJS"`, or use `"module": "NodeNext"` + `"moduleResolution": "NodeNext"` for native ESM projects.
