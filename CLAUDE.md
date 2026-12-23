# test-app

A static "Hello, world!" page (`index.html`), used to try out the Claude Code workflow.
It must never load anything from outside itself.

## Commands

| Task | Command |
| --- | --- |
| Install | none, there are no dependencies |
| Dev server | none, open `index.html` in a browser |
| Test (all) | `node --test` (Node 22 or later) |
| Test (single file) | `node --test test/index.test.mjs` |
| Lint | none |
| Typecheck | none |
| Build | none |

Prefer running a single test file over the whole suite while iterating.

## Decisions and invariants

- The page is self-contained: no external requests, trackers or dependencies.
- Tests use `node:test` so that nothing has to be installed.
- The page has no JavaScript. The tests reject it, because their text checks cannot tell
  what a script would load. Adding some means changing the policy tag and the tests on
  purpose.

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
