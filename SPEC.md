# Spec: Hello world static page

## 1. Problem

The repository has the Claude Code scaffold but no code. Nobody has yet run `/spec`,
`/slice` and `/ship` against it, and `CLAUDE.md` still says `TODO` for the project name,
commands and invariants, so those workflows do not know how to test anything here. A tiny
static page gives the maintainer something real to take through the whole loop.

The goal is to exercise the workflow. The page is deliberately as small as it can be.

## 2. Scope

In:

- `index.html`: one static page that says "Hello, world!".
- A test using Node's built-in test runner, with no packages to install.
- `CLAUDE.md` filled in for this project.

Out:

- A CI workflow under `.github/workflows/`.
- GitHub Pages or any other deploy or hosting.
- A server, a build step, a dev server, linting or type checking.
- JavaScript in the page.
- `package.json` or any dependency.
- Changes under `.claude/`, including `.claude/stop-checks`.

## 3. Design

### Files

| File | Change |
| --- | --- |
| `index.html` | new |
| `test/index.test.mjs` | new |
| `CLAUDE.md` | replace every `TODO` |

### `index.html`

- `<!doctype html>`, `<html lang="en">`, `<meta charset="utf-8">`, and a viewport meta of
  `width=device-width, initial-scale=1`.
- A Content-Security-Policy meta tag, placed before the `<style>` element:
  `default-src 'none'; style-src 'unsafe-inline'`.
- `<title>Hello, world!</title>` and exactly one `<h1>Hello, world!</h1>`, inside `<main>`.
- A few lines of inline CSS, with `color-scheme: light dark` so both themes are readable.

### `test/index.test.mjs`

Uses `node:test`, `node:assert/strict` and `node:fs`. It reads `index.html` as text, by a
path resolved from the test file, so it does not depend on the current directory. `.mjs`
makes it an ES module without a `package.json`. `node --test` finds it by its name
(Node 22 or later).

The checks are string and regular expression matches, not an HTML parser. That is enough
for a page this small and hand-written.

### `CLAUDE.md`

- Name `test-app`, with a paragraph: a static hello world page for trying the Claude Code
  workflow; it must never load anything from outside itself.
- Commands: test all `node --test`; single file `node --test test/index.test.mjs`;
  dev server: none, open `index.html`; install, lint, typecheck and build: none.
- Invariant: the page is self-contained, with no external requests, trackers or
  dependencies.
- Decision: tests use `node:test` so that nothing has to be installed.
- Remove the Conventions and Gotchas placeholders if there is nothing real to say.
- The Workflow, Cloud sessions and Guardrails sections stay as they are.

### Alternatives rejected

- HTTP server or JSON API: more moving parts than a workflow test needs.
- Command-line tool: a static page was preferred.
- Playwright test: adds a dev dependency and a browser download.
- Python `unittest`: Node was preferred.

## 4. Security and privacy

- Data touched: none. No input, storage, cookies or logging.
- Trust boundaries: none. The page is a local file; nothing is deployed.
- New attack surface: none while the page is not hosted.
- The page is self-contained. The CSP tag makes a browser refuse outside loads and all
  scripts, and the test rejects them in the source.
- The text checks cannot tell what an inline script would do, so the test rejects every
  `<script>`. Adding JavaScript later means changing the CSP and the test on purpose.

## 5. Test plan

One behaviour per test:

1. "declares a doctype and English language"
2. "declares UTF-8 and a mobile viewport"
3. "has the title Hello, world!"
4. "has exactly one h1, reading Hello, world!"
5. "supports light and dark color schemes"
6. "sets a content security policy that blocks everything but inline styles"
7. "loads nothing from outside itself": no `src=`, `srcset=`, `<link`, `<iframe`,
   `<object`, `<embed`, `@import`, `url(`, `http:`, `https:` or `="//`, ignoring case
8. "contains no script": no `<script`, no `on...=` event attributes, no `javascript:`

Edge cases:

- A missing `index.html` fails the suite, not skips it.
- A run that reports zero tests is a failure, even though `node --test` exits 0.
- For tests 7 and 8, show each failing once by temporarily adding an offending tag, then
  remove it.

Not covered by the tests: how the page renders. The verification step covers that.

## 6. Verification

From the repository root:

```bash
node --test
```

It must report 8 passing tests and 0 failing or skipped.

Then load `index.html` once in a browser, in light and in dark mode: the tab title and
heading read "Hello, world!", the text is readable in both, the console shows no CSP
errors, and the page requests nothing else. In a cloud session, do this with the
preinstalled Playwright in a throwaway script that is not committed.

## 7. Slices

One slice: the whole feature is far below the size of a single pull request.

- [ ] **S1: Show a tested hello world page** — opening `index.html` shows "Hello,
  world!", `node --test` checks it, and `CLAUDE.md` describes how to run that.
  - Depends on: none
  - Tests: the eight cases in the test plan
  - Done when: the Verification procedure passes and `CLAUDE.md` has no `TODO` left

- [ ] **Final: Verify the spec is fully implemented** — every item in this spec is
      checked against the code, with evidence, and the results recorded below.
      - Depends on: every numbered slice
      - Tests: the full suite, and the Verification procedure end to end
      - Done when: the Verification report shows nothing missing or different
