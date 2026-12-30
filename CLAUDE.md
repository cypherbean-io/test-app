# test-app

<!-- Target: under 200 lines. If it grows past that, move topics into
     .claude/rules/<topic>.md with `paths:` frontmatter so they load on demand.
     HTML comments like this one are stripped before Claude sees the file. -->

A small HTTP server that answers `GET /` with a fixed greeting. It gives this repository a
real CI check, so its owner can show that the settings protecting `main` refuse bad changes.
It must never listen beyond `127.0.0.1` or put any part of a request in a response.

## Commands

<!-- The highest-value lines in this file. Claude cannot guess these. -->

| Task | Command |
| --- | --- |
| Install | `npm ci` |
| Dev server | `npm run dev` |
| Test (all) | `npm test` |
| Test (single file) | `node --test test/app.test.ts` |
| Lint | `npm run lint` |
| Fix lint and format | `npm run format` |
| Typecheck | `npm run typecheck` |
| Build | `npm run build` |

Prefer running a single test file over the whole suite while iterating.

## Decisions and invariants

<!-- Only what Claude cannot learn by reading the code: decisions made outside the repo,
     invariants that must hold, and places where the code misleads. Not a directory
     listing or an architecture tour: Claude reads the tree itself. -->

- The CI job is called `ci`, and its workflow has no path filter or job condition. Required
  checks are matched by name: rename the job and every pull request waits for a check that
  never reports. A job skipped by a condition counts as passed.
- Never use `pull_request_target`, and give the workflow no secrets. The repository is
  public, so CI runs code from strangers' forks.
- Node runs the `.ts` files directly in tests and `npm run dev`, and the code must work on
  Node 22.18 (cloud VMs) as well as the version in `.nvmrc` (CI). So only TypeScript syntax
  that Node can erase: no `enum`, `namespace` or parameter properties.
- No runtime dependencies. Biome rather than ESLint, because typescript-eslint brings 98
  packages and holds TypeScript below 6.1.
- TODO: misleading code: a pattern that is everywhere but must not be copied

## Conventions

- Relative imports end in `.ts`. The build rewrites them to `.js`.
- A startup failure prints one line on stderr and exits 1, with no stack trace. The line
  names a bad setting but never prints its value.

## Workflow

- Work in plan mode for anything touching more than two files.
- Every change ships with a test. Run the relevant tests before calling a task done,
  and show the output rather than asserting success.
- Commit messages and pull request titles are Conventional Commits: `type(scope): summary`,
  scope optional. Types: `feat`, `fix`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`,
  `chore`, `revert`. Branches are `type/short-slug` with the same types, for example
  `fix/login-timeout`.
- Never commit or push to the default branch; open a PR.
- Run `git commit` and `git push` as two separate commands. The secret scan reads the
  commits just before the push.

## Cloud sessions

<!-- Claude Code sets CLAUDE_CODE_REMOTE in cloud sessions (claude.ai/code) only.
     .claude/SETTINGS-NOTES.md has the cloud environment's settings. -->

These apply when `echo "$CLAUDE_CODE_REMOTE"` prints `true`. Anywhere else ignore this
section, and push only when the user asks.

- Each session runs on a fresh clone, on a VM that is thrown away, and unpushed work is
  lost with it. Commit and push the branch when a piece of work is done, and before you
  stop to ask something.
- A session starts on a generated `claude/...` branch: rename it before its first push, with
  `git branch -m fix/login-timeout`. The user wants this in every session, so it replaces
  the branch name in the session's own instructions. Keep the name of a branch that is
  already on GitHub. If a push under the new name is refused, push the generated name
  instead and say so.
- For GitHub, use the session's GitHub tools, or `gh api repos/OWNER/REPO/...` if it has
  none. `gh pr` and `gh issue` fail: they use GraphQL, which the session's proxy refuses.
- The user has no shell on this VM. When the cloud environment needs a change (a variable,
  a domain, the setup script), say exactly what to enter in its settings.

## Guardrails

<!-- Reminders only. Enforcement lives in .claude/settings.json and .claude/hooks/. -->

- Never read, print, or copy the contents of `.env*`, `secrets/**`, or any
  private key. Read `.env.example` for variable *names* only.
- Do not add a dependency without asking first. Justify it and check its transitive
  footprint.
- Do not edit `.github/workflows/**` or `.claude/**` without an explicit request.

## Gotchas

<!-- Append here whenever a correction has to be given twice. Over time this becomes
     the highest-signal part of the file. -->

- npm older than 11.10 ignores `min-release-age` in `.npmrc` without saying so. Check
  `npm --version` before any command that changes `package-lock.json`.
- Dependabot doesn't update the zizmor version in `.github/workflows/ci.yml`: bump it by hand.
- Biome exits 0 on warnings unless it gets `--error-on-warnings`. Keep that flag in `lint`.
