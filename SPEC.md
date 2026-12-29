# Spec: hello world app and CI check to validate the repo settings

## Problem

`main` is protected by a ruleset, but nothing has shown that the protection works, and one
part is missing: no status check is required, because no CI has ever run. A pull request
with failing lint or tests could be merged today, by the owner or by anyone reviewing in a
hurry.

State read from GitHub on 2026-12-29:

| Setting | State |
| --- | --- |
| PR required, 1 approval, code-owner review, stale approvals dismissed, threads resolved | on |
| Squash only, linear history, no deletion, no force push | on |
| Required status check | **missing** |
| Actions must be pinned to a full commit SHA | unknown: Claude's session can't read it |
| Whether `cypherbean-io` can bypass the ruleset | unknown: hidden from Claude's session |
| Dependabot for GitHub Actions | failing: `/.github/workflows/<anything>.yml not found` |

A setting that is silently off looks the same as one that works until something bad gets
through. So the settings must be shown to refuse bad changes, not only to pass good ones.

## Scope

**In**

- A small HTTP server in TypeScript with a fixed greeting, and tests for it.
- Toolchain: npm, Biome, TypeScript, `node:test`, and the 7-day dependency cooldown.
- One GitHub Actions workflow with one job, `ci`: workflow scan, lint, typecheck, test, build.
- Dependabot updates for npm.
- `CLAUDE.md`: project name, Commands table, and the TODOs this spec answers.
- Two edits under `.claude/`, both approved by the user: npm 11 in `cloud-setup.sh`, and
  lint and typecheck in `stop-checks`.
- Making `ci` a required check (done by the owner), then four recorded refusal tests.

**Out**

- Any caller input in responses, a `HOST` setting, `/healthz`, graceful shutdown, TLS,
  request logging, a container image, deployment.
- An automated audit of repo settings. The workflow token can't read all of them, so it
  could need a stored admin token.
- Testing the `v*` tag ruleset. It forbids deleting such a tag, so a test tag would be
  permanent.
- Testing secret scanning push protection. It would mean pushing something shaped like a
  credential.
- Changing `format.sh` to run Biome on each edit.
- Changing CODEOWNERS.

## Design

### App

| File | Contents |
| --- | --- |
| `src/app.ts` | `createApp(): Server`, `parsePort(raw: string \| undefined): number`, `listen(server, port): Promise<AddressInfo>` |
| `src/main.ts` | Reads `PORT`, starts the server, turns startup errors into one line on stderr and exit code 1 |
| `test/app.test.ts` | Request handling and port parsing |
| `test/main.test.ts` | Startup failures, by running `src/main.ts` as a child process |

Behaviour:

- `GET /` answers 200 with `Hello, world!` and a newline, as `text/plain; charset=utf-8`,
  with `X-Content-Type-Options: nosniff`. A query string is ignored.
- Any other path answers 404, whatever the method. The path is checked first.
- Any other method on `/` answers 405 with `Allow: GET`. That includes `HEAD`.
- The server always binds to `127.0.0.1`.
- `PORT` unset means 3000. Otherwise it must be a plain decimal integer from 1 to 65535.
  Anything else, the empty string included, stops startup.
- A port already in use stops startup with one line, not a stack trace.

### Toolchain

| Choice | Reason |
| --- | --- |
| Dev dependencies: `@biomejs/biome`, `typescript` 7, `@types/node`. No runtime dependencies | Approved by the user. 4 packages installed plus prebuilt platform binaries, no install scripts |
| `.nvmrc` with `26`; `engines.node` `>=22.18` | 26 is the current LTS line. Cloud VMs have Node 22.24, which must still run everything |
| Tests and `npm run dev` run the `.ts` files directly | Node removes the types itself from 22.18. `erasableSyntaxOnly` in `tsconfig.json` keeps the code compatible with that |
| `tsconfig.build.json` writes `src/` to `dist/` | `rewriteRelativeImportExtensions` turns `./app.ts` imports into `./app.js` |
| `.npmrc` with `min-release-age=7` and `ignore-scripts=true` | Cooldown, and no package can run code at install time |
| Biome checks only `src/**`, `test/**` and `*.json` at the root | Keeps it from reformatting the scaffold's files under `.claude/` |
| Biome's `$schema` points into `node_modules` | A versioned URL would go stale on every Biome update |

Scripts:

| Script | Command |
| --- | --- |
| `lint` | `biome check --error-on-warnings .` |
| `format` | `biome check --write .` |
| `typecheck` | `tsc` |
| `test` | `node --test "test/**/*.test.ts"` |
| `build` | `tsc -p tsconfig.build.json` |
| `dev` | `node src/main.ts` |
| `start` | `node dist/main.js` |

`--error-on-warnings` matters: without it Biome exits 0 on warnings such as an unused
variable, and lint would pass.

The lockfile must be created with npm 11.10 or later. The cloud VM's npm 10.9.9 ignores
`min-release-age` without saying so.

### Workflow

`.github/workflows/ci.yml`, one job with the id and name `ci`:

- Runs on `pull_request`, and on `push` to `main`. **No path filters and no job condition.**
  A workflow skipped by a filter leaves a required check pending forever, and a job skipped
  by a condition counts as passed
  ([GitHub docs](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)).
- `permissions: {}` at the top, `contents: read` on the job. No secrets.
- `ubuntu-24.04`, a 10-minute timeout, and a concurrency group per ref that cancels
  superseded runs.
- Steps, in order: checkout with `persist-credentials: false`; `pipx run zizmor==1.33.1` on
  `.github/workflows`; setup-node from `.nvmrc`, without a dependency cache; `npm ci`; lint;
  typecheck; test; build.
- `actions/checkout` and `actions/setup-node` pinned to the full commit SHA of the newest
  release that is at least 7 days old when S1 is built, with the version in a comment.

The name `ci` is an interface: the ruleset refers to it. Renaming the job leaves every pull
request waiting for a check that never reports.

### Owner steps

Claude can't do these. The hooks and the session's GitHub access both refuse them.

| Step | When | What |
| --- | --- | --- |
| O1 | After S1 merges | Paste `.claude/cloud-setup.sh` into the cloud environment's setup script. This also installs gitleaks and zizmor, which today's sessions lack |
| O2 | After S1 merges, within 7 days of a passing `ci` run | Make `ci` required: `bash secure-github-repo.sh --repo cypherbean-io/test-app --check ci`. It shows its changes and asks first |
| O3 | With O2 | In the ruleset, check that the expected source of `ci` is **GitHub Actions**, not any source |
| O4 | With O2 | In Settings > Actions > General, check that full-length SHA pinning is required, and that workflows from outside contributors' forks need approval |

Requiring branches to be up to date before merging may be on or off. Record which.

### Alternatives rejected

- **ESLint with typescript-eslint**: 98 packages, and it holds TypeScript below 6.1.
- **Separate jobs for lint, typecheck, test and build**: four installs per pull request and
  four names to keep in step with the ruleset.
- **zizmor by hand only**: nothing would enforce it, and it backs up the SHA-pinning setting.
- **CLI or shell script instead of a server**: smaller, but the user chose a server.
- **Answering `HEAD /`**: usual for public servers, but the user chose GET only.

## Security & privacy

- **Data touched:** none. No personal data, storage or secrets.
- **Trust boundaries:** HTTP requests from the same machine, the `PORT` variable, npm and
  PyPI packages, and pull requests from forks, since the repository is public.
- **New attack surface:**
  - A listening port, on loopback only. No response contains any part of a request.
  - Code from pull requests runs on GitHub's runners. The token is read-only and there are
    no secrets, so a hostile pull request gains nothing. Never use `pull_request_target`.
  - Three npm packages and zizmor. npm packages are covered by the lockfile, the cooldown
    and `ignore-scripts`. zizmor is pinned by version, not by hash, and Dependabot does not
    update it: bump it by hand.
- **Forged results:** anyone with write access, Claude's `cypherbean-agent` account
  included, can post a status named `ci`. Setting the expected source to GitHub Actions
  (O3) closes that
  ([GitHub docs](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)).
- **Weakened checks:** a pull request can change the workflow, `package.json` or
  `biome.json` that judge it. The required approval is the control. Read those files in
  every diff.
- **Logged:** one startup line with the address. No request logging. The error for a bad
  `PORT` names the variable and does not print its value.

## Test plan

Tests use `node:test` and real servers on `127.0.0.1` with a port chosen by the system. No
external network and no mocks.

**Requests**

- `GET /` returns 200, the exact body, the content type and `nosniff`
- `GET /?name=<script>` returns the same body, with nothing echoed
- `GET /nope` returns 404, and the body does not contain the path
- `POST /` returns 405 with `Allow: GET`
- `HEAD /` returns 405
- `POST /nope` returns 404, not 405

**Port and startup**

- An unset `PORT` gives 3000
- Accepts `1`, `8080` and `65535`
- Rejects the empty string, `0`, `65536`, `-1`, `3.5`, `3e3`, `80abc`, `abc`, and ` 80` with
  a leading space
- The server listens on `127.0.0.1`
- A bad `PORT` exits 1 with one line that names `PORT` and omits the value
- A port in use exits 1 with one line and no stack trace

**Refusals**, on GitHub, using one pull request from `test/settings-refusal` that is never
merged. It must be marked ready for review: a draft can't be merged anyway, which would hide
the result.

| # | Who | Do | Expected |
| --- | --- | --- | --- |
| R1 | Claude, then owner | Open the pull request with a harmless change. Owner approves | `ci` passes and merging is offered. This is the control: do not merge |
| R2 | Claude, then owner | Push a formatting error in `src/app.ts`. Owner approves again | The push dismisses the first approval. After the second, merging is still blocked, with `ci` the only unmet requirement |
| R3 | Claude | Fix the error, and change checkout to `actions/checkout@v7` | GitHub refuses the action for not being pinned to a full SHA, before any step runs. If zizmor is what fails instead, the setting is off: turn it on and repeat |
| R4 | Owner, own machine | Push an empty commit straight to `main`, as below | Rejected by the ruleset |

For R4, as `cypherbean-io`, in a fresh clone:

```bash
git commit --allow-empty -m "test: direct push must be refused"
```

```bash
git push origin HEAD:main
```

If R4 is accepted, the account can bypass the ruleset. The empty commit is harmless but
stays on `main`. Remove the account from the bypass list, then repeat.

Afterwards the owner closes the pull request and deletes its branch.

## Verification

1. From a fresh clone, all of this passes:

   ```bash
   npm ci && npm run lint && npm run typecheck && npm test && npm run build
   ```

2. With `npm start` running, this prints `Hello, world!`:

   ```bash
   curl -sS http://127.0.0.1:3000/
   ```

3. This prints `ci` with `integration_id` 15368, which is GitHub Actions:

   ```bash
   gh api repos/cypherbean-io/test-app/rules/branches/main --jq '.[] | select(.type == "required_status_checks") | .parameters.required_status_checks'
   ```

4. R1 to R4 all have the expected result, recorded below with a date and a link or the
   rejection message.
5. Dependabot's latest runs for GitHub Actions and npm both succeed.

### Refusal results

| # | Date | Result | Evidence |
| --- | --- | --- | --- |
| R1 | | | |
| R2 | | | |
| R3 | | | |
| R4 | | | |

Up-to-date branches required: not recorded yet. Fork approval setting: not recorded yet.

## Slices

S1 also does what `/kickoff` would do, so skip `/kickoff` and start with `/slice S1`.

- [ ] **S1: Hello world server with a passing `ci` check** — `GET /` returns the greeting,
  and a pull request runs one `ci` job that scans the workflow, lints, typechecks, tests and
  builds.
  - Depends on: none
  - Tests: every case under "Requests" and "Port and startup"
  - Done when: `ci` passes on the slice's own pull request, zizmor reports no findings, and
    the `CLAUDE.md` Commands table has the real commands
  - Notes: install npm 11 in the session before creating the lockfile. Commit the workflow
    separately and push it last, because that push asks the user first. Includes the npm
    entry in `dependabot.yml` with the 7-day cooldown, `node_modules/` and `dist/` in
    `.gitignore`, and the two `.claude/` edits
- [ ] **S2: Failing changes are refused** — with `ci` required, a pull request that breaks
  lint or unpins an action can't be merged, and a direct push to `main` is rejected.
  - Depends on: S1, and owner steps O1 to O4
  - Tests: R1, R2, R3 and R4
  - Done when: the Refusal results table is complete, every result is as expected, and the
    Verification procedure passes
- [ ] **Final: Verify the spec is fully implemented** — every item in this spec is
  checked against the code, with evidence, and the results recorded below.
  - Depends on: every numbered slice
  - Tests: the full suite, and the Verification procedure end to end
  - Done when: the Verification report shows nothing missing or different
