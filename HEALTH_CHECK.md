# pi-soccer-widget: Maintenance Health Check Report (dated snapshot)

**Status**: Historical snapshot, not a live health report. Every finding below carries the date it was observed, and any finding dated before the 2026-12-08 refresh is history rather than today's state. The live check contract is `OPERATIONS.md` §2.3「確認コマンド」(`npm run ci`).
**Snapshot dates**: 2026-07-02 (initial), 2026-07-03 (DOT-521 re-verification), 2026-12-08 (DOT-5052 refresh)
**Repository**: https://github.com/eiei114/pi-soccer-widget
**Version described**: 1.1.0 for the 2026-07 sections; 1.1.23 (`package.json` at the 2026-12-08 refresh). The PR that records this refresh then bumps to 1.1.24 because `README.md` is a shipped path; no code changed.
**Multica Issues**: DOT-521 (this report), DOT-5052 (this snapshot refresh)

## Snapshot refresh (2026-12-08, DOT-5052)

Documentation-only pass over `origin/main` at `714dc20`. No code, test or workflow change, and the only `package.json` change is the patch bump this documentation PR takes (see the version note above); the July sections below are kept as written, with their dates made explicit and their open items resolved.

### State observed at the refresh date (2026-12-08)

| Check | Result (2026-12-08) |
|-------|--------------------|
| `package.json` version | 1.1.23 (the 2026-07 sections describe 1.1.0) |
| `npm test` | ✅ 127/127 passing, 0 failed (2026-07-03 recorded 26/26) |
| `npm run ci` | ✅ Passes locally (`typecheck` + `test` + `smoke:pi` + `release:check`) |
| `npm audit` | ⚠️ 2 low severity, 0 moderate/high/critical (`minimatch` `>=11.0.6 <=11.0.9`, GHSA-3924-r96c-gp9w, through `@earendil-works/pi-coding-agent`), observed 2026-12-08, exit 1. `npm audit fix --force` would resolve them only by installing `@earendil-works/pi-coding-agent@1.7.0`, a breaking downgrade from the pinned 1.8.0, so no fix was applied |

Test files at the refresh date (127 tests total):

| Test file | Tests | Coverage area |
|-----------|-------|---------------|
| `tests/auth-status.test.mjs` | 13 | API key status hiding, env priority, canonical command registration |
| `tests/ci-workflow.test.mjs` | 11 | CI/release workflow and documentation contract |
| `tests/config-migration.test.mjs` | 9 | Legacy `soccer-team.json` / `soccer-teams-cache.json` migration and malformed-config fallback |
| `tests/env-surface.test.mjs` | 4 | Documented environment variables equal the read set |
| `tests/fallback.test.mjs` | 21 | Widget Host provider, stale snapshot rendering, per-team failure isolation, refresh cadence, sync lock release, snapshot selection from cache |
| `tests/fuzzy-search.test.mjs` | 9 | Fuzzy matching internals, numeric rejection, tie handling, bounded edit distance |
| `tests/league-codes.test.mjs` | 9 | `PI_SOCCER_LEAGUES` validation and unknown-code warnings |
| `tests/operations-ci-alignment.test.mjs` | 2 | `OPERATIONS.md` documents the real `scripts.ci` chain |
| `tests/pi-sdk-smoke-capture.test.mjs` | 4 | Committed smoke capture matches the pinned Pi SDK |
| `tests/pi-sdk-smoke-contract.test.mjs` | 4 | Smoke script contract |
| `tests/release-trigger-contract.test.mjs` | 3 | Release/publish trigger contract |
| `tests/soccer-commands.test.mjs` | 22 | `/soccer:*` command handlers, including the no-UI guard |
| `tests/worldcup.test.mjs` | 16 | World Cup command registration, menu flow, country setup, widget rendering, mode switching, cache fallback |

### "Remaining gaps" from 2026-07-03, resolved against `origin/main` (2026-12-08)

- Command handler and integration test coverage (tracked in #23) — **Shipped.** #23 closed as completed on 2026-11-18, delivered by DOT-3704 (#83, 2026-11-15: login, logout, list, remove handlers), DOT-3705 (#84, 2026-11-16: config migration and normalization) and DOT-3960 (#88, 2026-11-19: setup, add, sync handlers). Nothing to re-file.
- GitHub Actions in `publish.yml` and `auto-release.yml` pinned to commit SHAs — **Shipped** in #87 (2026-11-18) and still pinned at the refresh date (`actions/checkout` `3d3c42e… # v7.0.1` in both, `actions/setup-node` `949feb2… # v7.1.0` in `publish.yml`).
- npm `protobufjs` moderate advisory — **Fixed on 2026-07-03** by `npm audit fix` in DOT-521 (#24), and re-verified on 2026-12-08: `npm audit` reports no `protobufjs` advisory. `protobufjs@7.6.6` remains a transitive dependency through `@earendil-works/pi-ai` → `@google/genai`, so a future advisory on it would not appear in this snapshot as a claim and would not arrive as an automated security-update PR: Dependabot alerts and security updates were both disabled for this repository at 2026-12-08. The weekly grouped version-update PRs from `.github/dependabot.yml` do arrive on their own (for example #98/#99 on 2026-11-30 and #108 on 2026-12-07), but they only raise the dependencies declared in `package.json`; they are not advisory notifications. Such an advisory becomes visible when someone runs `npm audit` or reads a public advisory database such as the GitHub Advisory Database. The advisory that `npm audit` does report at the refresh date is a different, low-severity one (see the audit row above).

### The 2026-07-02 coverage gaps (§3 below)

All five coverage gaps recorded on 2026-07-02 have shipped on `origin/main`. Each item under "Coverage gaps" in §3 carries the date and the issue/PR that shipped it, so none of them should be re-filed.

### Still open at the refresh date (2026-12-08)

Named follow-ups only; no new issues are filed from this snapshot.

- `.github/workflows/ci.yml` still uses floating `actions/checkout@v7` and `actions/setup-node@v7` tags while `publish.yml` and `auto-release.yml` are SHA-pinned (supply-chain hardening, first noted 2026-07-02).
- API response shapes are still asserted via `as` casts rather than runtime validation (first noted 2026-07-02).
- `FOOTBALL_DATA_API_TOKEN` is normalized before use — surrounding whitespace and one pair of surrounding quotes trimmed, a value that is blank or normalizes to empty treated as unset — by DOT-4666 (#101, 2026-12-04), but its format is still not validated before the API call.
- Two low severity `npm audit` findings (first observed 2026-12-08): `minimatch` `>=11.0.6 <=11.0.9` (GHSA-3924-r96c-gp9w) via `@earendil-works/pi-coding-agent`. `npm audit fix --force` would resolve them only by downgrading that package to 1.7.0, so no fix was applied; Dependabot security updates are disabled for this repository, so no security-update PR for these findings arrives on its own (the weekly version-update PRs only raise declared dependencies).

## DOT-521 Re-verification Summary (2026-07-03)

Follow-up maintenance pass after PR #22 landed. Confirms the baseline is healthy and closes remaining low-risk gaps. Every row below was observed on 2026-07-03 against version 1.1.0; the 2026-12-08 refresh above is the current statement of these items.

| Check | Result (observed 2026-07-03) |
|-------|------------------------------|
| `npm test` | ✅ 26/26 passing on 2026-07-03 (127/127 at the 2026-12-08 refresh) |
| `npm run ci` | ✅ Passed locally on 2026-07-03 |
| Package completeness | ✅ All template files present (added in PR #22) |
| Branch `feat/ucl-prediction-ai` | ✅ Merged to `main` via PR #15 (2026-05-30); no abandoned work |
| Dependabot | ⚠️ Missing on 2026-07-03 → `.github/dependabot.yml` added in DOT-521 (#24) |
| npm audit | ⚠️ 1 moderate (`protobufjs`) on 2026-07-03 → `npm audit fix` in DOT-521 (#24); re-verified 2026-12-08: no `protobufjs` advisory, 2 low (`minimatch`) instead |
| Follow-up issue #23 | ✅ Open at this 2026-07-03 re-verification (filed 2026-07-02 for command-handler and config-migration test coverage) → closed as completed 2026-11-18 |

### Fixes in DOT-521 (2026-07-03, PR #24)

- Add `.github/dependabot.yml` for npm and GitHub Actions
- Run `npm audit fix` to resolve transitive `protobufjs` advisory

### Remaining gaps as of 2026-07-03 (resolved in the 2026-12-08 refresh above)

- GitHub Actions in `publish.yml` and `auto-release.yml` used floating `@v4` tags instead of commit SHAs (supply-chain hardening) — **Shipped** in #87 (2026-11-18): both workflows now pin every Action to a commit SHA (`actions/checkout` `3d3c42e… # v7.0.1` in each, plus `actions/setup-node` `949feb2… # v7.1.0` in `publish.yml`). `ci.yml` itself is still floating at 2026-12-08.
- Command handler and integration test coverage (tracked in #23) — **Shipped**: DOT-3704 (#83), DOT-3705 (#84), DOT-3960 (#88); #23 closed as completed 2026-11-18.

---

## Original Health Check (2026-07-02)

Sections 1-6 below were written against version 1.1.0 and are kept as the historical record. Rows and lists that a later pass updated carry their own date. Where an item has since moved on `origin/main`, the 2026-12-08 refresh above states the current position.

**Last commit at time of initial check**: 2026-05-31 (33 days without activity)

## 1. Package Completeness

Checked against pi-extension-template policy expectations on 2026-07-02:

| File | Status (2026-07-02) | Notes |
|------|--------|-------|
| `SECURITY.md` | ✅ Present | Well-documented security policy |
| `CODE_OF_CONDUCT.md` | ✅ Added | Contributor Covenant v2.0 |
| `CONTRIBUTING.md` | ✅ Added | Development workflow guide |
| `LICENSE` | ✅ Present | MIT License |
| `CHANGELOG.md` | ✅ Present | Detailed, up-to-date |
| `README.md` | ✅ Present | Comprehensive with badges |
| Badges in README | ✅ All present | CI, Publish, Auto Release, npm version, downloads, License, Pi package, Trusted Publishing |

**Gap found**: `CODE_OF_CONDUCT.md` and `CONTRIBUTING.md` were missing. Added 2026-07-02 in PR #22.

## 2. CI Pipeline

| Workflow | Status | Notes |
|----------|--------|-------|
| `.github/workflows/ci.yml` | ✅ Verified 2026-07-02 | Runs on PR and push to main. As read on 2026-07-02 the steps were typecheck → test → pack dry-run → version bump check (PR only). **Superseded 2026-07-18 (#37)**: CI now runs `npm ci` → `npm run ci` (`typecheck` + `test` + `smoke:pi` + `release:check`) → `npm run version:check` (PR only), re-read at the 2026-12-08 refresh. Uses `actions/checkout@v7`, `setup-node@v7` (raised from `@v6` by #27 on 2026-07-04 and #35 on 2026-08-03). |
| `.github/workflows/publish.yml` | ✅ Verified 2026-07-02, re-read 2026-12-08 | Trusted Publishing (OIDC `id-token: write`). Validates package before publishing (`npm run check`). Checks for already-published version to skip. |
| `.github/workflows/auto-release.yml` | ✅ Verified 2026-07-02, re-read 2026-12-08 | Manual only (`workflow_dispatch`, guarded to `refs/heads/main`). Tags `vX.Y.Z` for the current version, creates a GitHub Release, and triggers the publish workflow. |
| Supply-chain hardening | ✅ Note (row updated 2026-12-05 in DOT-4782, #105) | `publish.yml` pins `actions/checkout` (`3d3c42e… # v7.0.1`) and `actions/setup-node` (`949feb2… # v7.1.0`); `auto-release.yml` pins `actions/checkout` (`3d3c42e… # v7.0.1`) and has no other Action. `ci.yml` still uses floating `@v7` tags at 2026-12-08. |

## 3. Test Coverage

**26 tests total, 26 passing (100% pass rate), observed 2026-07-02 against version 1.1.0.** The suite below is the 2026-07-02 suite; the 2026-12-08 refresh records 127 passing tests across 13 files (table in the refresh section above).

| Test file | Tests (2026-07-02) | Coverage area |
|-----------|-------|---------------|
| `tests/auth-status.test.mjs` | 3 | API key status hiding, env priority, canonical command registration |
| `tests/fallback.test.mjs` | 9 | Widget Host provider, stale snapshot rendering, per-team failure isolation, timer cleanup, session shutdown race |
| `tests/fuzzy-search.test.mjs` | 6 | Fuzzy matching internals, numeric rejection, tie handling, edge cases |
| `tests/worldcup.test.mjs` | 8 | World Cup command registration, menu flow, country setup, widget rendering, mode switching |

### Coverage gaps as observed 2026-07-02 (all shipped by 2026-12-08 — do not re-file)

- No tests for `/soccer:setup` full guided flow — **Shipped** 2026-11-19, DOT-3960 (#88), `tests/soccer-commands.test.mjs`
- No tests for `/soccer:add`, `/soccer:list`, `/soccer:remove` command handlers — **Shipped**: list/remove 2026-11-15, DOT-3704 (#83); add 2026-11-19, DOT-3960 (#88)
- No tests for `/soccer:logout` and `/soccer:sync` commands — **Shipped**: logout 2026-11-15, DOT-3704 (#83); sync 2026-11-19, DOT-3960 (#88)
- No integration tests for config migration from legacy `soccer-team.json` — **Shipped** 2026-11-16, DOT-3705 (#84), `tests/config-migration.test.mjs`
- No tests for `chooseSnapshot` fallback logic at integration level — **Shipped** 2026-11-25, DOT-4288 (#95), `tests/fallback.test.mjs` (renders from a seeded snapshot cache with `fetch` failing the test)

## 4. Edge Case Review

| Edge case | Handled? (2026-07-02 unless the row is dated) | Mechanism |
|-----------|----------|-----------|
| API rate limiting (429) | ✅ | Falls back to stale snapshot |
| API timeout/abort | ✅ | 8s timeout per request, AbortError caught |
| Individual team fetch failure | ✅ | Per-team try/catch with old snapshot preserved |
| Missing API key | ✅ | Shows guidance message |
| Empty watchlist | ✅ | Shows "no favorite team yet" |
| Off-season thin data | ✅ | Fallback to watchlist/discovery teams |
| Numeric team IDs | ✅ | Cleanly rejected with message |
| Multiple fuzzy matches (ties) | ✅ | Returns candidates for user selection |
| Short queries (≤3 chars) | ✅ | Returns 0 score to prevent noise |
| Legacy config migration | ✅ | `soccer-team.json` auto-migrated |
| Session shutdown / stale context | ✅ | Timer cleared, stale ctx error caught |
| World Cup no followed country | ✅ | Guided first-run setup |
| World Cup API partial failure | ✅ | Falls back to cached data per endpoint |
| `PI_SOCCER_REFRESH_MIN` bounds (row added 2026-12-01, DOT-4449/#97) | ✅ | Club-mode interval parsed once per session start; invalid values fall back to 6h with a single warning |
| `PI_SOCCER_LEAGUES` codes (row added 2026-12-03, DOT-4626/#100) | ✅ | Validated against the known codes (PL, PD, SA, BL1, FL1, DED, PPL, WC); unknown codes are dropped with a single session-start warning, all-unknown falls back to the defaults |

### Validation gaps as observed 2026-07-02

- `FOOTBALL_DATA_API_TOKEN` format is not validated before API calls (only fails at HTTP call time) — **Partly shipped** 2026-12-04 in DOT-4666 (#101): the value is now normalized (surrounding whitespace and one pair of surrounding quotes trimmed) and a blank value counts as unset, so an empty token never reaches the API. An explicitly empty `FOOTBALL_DATA_API_TOKEN=` (or an unset one) is not a warning case: resolution falls back silently to the key saved by `/soccer:login`, or to "not configured". The single session-start warning is reserved for a non-empty value that normalizes to empty — whitespace only (`"   "`) or one pair of quotes around nothing (`""`) — which is ignored and never sent. A non-empty but malformed token still only fails at HTTP call time, so format validation is **still open** at 2026-12-08.
- API response shapes are asserted via `as` casts rather than runtime validation — **Still open** at 2026-12-08.

## 5. Documentation Freshness

| Document | Status (2026-07-02) | Notes |
|----------|--------|-------|
| `README.md` | ✅ Consistent | Matches code, commands, and env vars |
| `CHANGELOG.md` | ✅ Up-to-date | Version 1.1.0 entry present |
| `OPERATIONS.md` | ✅ Consistent | Detailed maintainer guide |
| `docs/usage.md` | ✅ Consistent | Matches command surface |
| `docs/examples.md` | ✅ Consistent | Sample output matches code |
| `docs/release.md` | ✅ Consistent | Release checklist matches CI |

No inconsistencies found between documentation and code behavior as of 2026-07-02. This table has not been re-audited as a whole since that date: the documents themselves have moved with later releases (`CHANGELOG.md` now runs to 1.1.23, and `docs/` ships in the npm tarball since DOT-5050/#109), and individual doc claims were corrected by DOT-4741 (#104), DOT-4782 (#105) and DOT-5051 (#110).

## 6. Summary

### ✅ All acceptance criteria met (2026-07-02)

- Package completeness checklist itemized above
- CI verified passing (`npm run ci` passed locally on 2026-07-02)
- 26/26 tests passing on 2026-07-02 (127/127 at the 2026-12-08 refresh)
- Follow-up issues filed for gaps (#23 closed as completed 2026-11-18)
- No behavioral change to core library
- `npm test` passed on 2026-07-02

### Files added in PR #22 (2026-07-02)

- `CODE_OF_CONDUCT.md` — Contributor Covenant v2.0
- `CONTRIBUTING.md` — Contribution guide
- `HEALTH_CHECK.md` — this report
