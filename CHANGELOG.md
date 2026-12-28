# Changelog

## Unreleased

### Changed

- `tests/pi-sdk-smoke-capture.test.mjs` now guards the committed `docs/verification/pi-sdk-smoke.json` against the pinned SDK: the capture must use the current verification contract, record the exact `package.json` dev/test pin for all four Pi SDK packages, keep every case passed with exit code 0 and no unhandled or extension-load errors, and show the pinned version in the `host_shell` observation. A stale capture (previously recorded on Pi 1.5.2 while the pin is 1.7.0) now fails CI with the field, recorded value and pinned value named. The capture was re-recorded with `npm run smoke:pi -- --update-curated-report` on the 1.7.0 pin. No runtime behaviour changed.

## [1.1.26] - 2026-12-29

### Changed

- Dependabot: bump the `pi-sdk` group (`@earendil-works/pi-agent-core`, `@earendil-works/pi-ai`, `@earendil-works/pi-coding-agent`, `@earendil-works/pi-tui`) from 1.8.0 to 1.10.0 (#112). The committed smoke capture in `docs/verification/pi-sdk-smoke.json` was re-recorded with `npm run smoke:pi -- --update-curated-report` on the 1.10.0 pin: all six cases pass with exit code 0, `host_shell` observes `1.10.0`, and all four SDK packages record `1.10.0`. The 1.10.0 breaking change (`codemode` `reachesTools`) does not touch this extension, which uses only the `ExtensionAPI` type and `ctx.ui.*`/`ctx.hasUI`. No runtime behaviour changed.

## [1.1.25] - 2026-12-22

### Changed

- Dependabot: chore(deps): bump the npm-dependencies group across 1 directory with 3 updates (#114).

## 1.1.24 - 2026-12-08

### Changed

- `HEALTH_CHECK.md` is now an explicitly dated snapshot (`2026-07-02`, `2026-07-03`, `2026-12-08`) instead of a report that read like a live claim: the header names the version each part describes (`1.1.0` for the July sections, `1.1.23` at the refresh), a new `## Snapshot refresh (2026-12-08, DOT-5052)` section records what was actually run locally (`npm test` 127/127 across 13 files, `npm run ci`, `npm audit` 2 low severity with no non-breaking fix), every dated finding carries its date, and each 2026-07 item under "remaining gaps" is marked shipped with the issue/PR that shipped it (`#23`, `#83`, `#84`, `#87`, `#88`, `#95`) or listed as still open. The July sections themselves are kept as the historical record. `README.md`'s maintainer `## Links` list gains one line marking the snapshot historical, using the GitHub blob URL because `HEALTH_CHECK.md` is not in `package.json` `files` while `README.md` is. `OPERATIONS.md` is deliberately untouched. Review repair: the snapshot no longer claims a future `protobufjs` advisory would arrive as a grouped Dependabot update PR (Dependabot alerts and security updates are disabled for this repository at 2026-12-08, and `dependabot.yml` covers weekly version updates only), and the `FOOTBALL_DATA_API_TOKEN` note now matches `resolveApiTokenSetting`: an explicitly empty or unset value falls back to the saved login key without a warning, and only a non-empty value that normalises to empty is ignored with one session-start warning. Second review repair: the snapshot no longer says a future advisory would surface only through a local `npm audit` (a public advisory database such as the GitHub Advisory Database reports the same advisory), and it no longer concludes that no update PR arrives on its own — the weekly grouped version-update PRs from `dependabot.yml` do arrive (#98/#99 on 2026-11-30, #108 on 2026-12-07) and only raise declared dependencies, so what does not arrive is a security-update PR, because Dependabot security updates are disabled for this repository. No runtime behaviour changed.

## 1.1.23 - 2026-12-08

### Changed

- `OPERATIONS.md` §2.3 「確認コマンド」 and §7 「動作確認観点」 now name every step of the real `npm run ci` chain (`typecheck` + `test` + `smoke:pi` + `release:check`). Both descriptions omitted `smoke:pi` (`scripts/pi-sdk-smoke.mjs`, the Pi SDK smoke capture), and `OPERATIONS.md` ships in the npm tarball, so contributors were told to run a shorter chain than GitHub Actions CI runs before accepting a PR. `tests/operations-ci-alignment.test.mjs` derives both sides from source — the chain from `package.json` `scripts.ci` and the documented steps from every `npm run ci`（…） description in `OPERATIONS.md` — so a step added to or removed from the chain without the same documentation edit fails CI. No runtime behaviour changed.

## 1.1.22 - 2026-12-08

### Fixed

- The npm tarball now ships `docs/usage.md`, `docs/examples.md` and `docs/release.md` (`"docs/"` added to `package.json` `files`), so the shipped README's usage, examples and release-checklist links resolve for users who installed from npm instead of 404ing. `docs/usage.md` is the only place the environment table and `~/.pi/agent/` file layout are documented. The test-only smoke capture `docs/verification/pi-sdk-smoke.json` stays out of the tarball via `!docs/verification/`; `scripts/release-check.mjs` now asserts the three doc paths in `EXPECTED_FILES`, fails if the test-only capture leaks in, and `OPERATIONS.md` / `docs/release.md` list the new shipped paths. No runtime behaviour changed.

## 1.1.21 - 2026-12-05

### Fixed

- A `/soccer:*` command invoked from a non-interactive host (`ctx.hasUI` false, such as an RPC/headless session) now warns `Soccer commands require an interactive Pi session.` and returns without reading or writing configuration, instead of being accepted silently. One shared `requireUi` guard replaces the eleven bare early returns in the command registration loop, so a future command cannot ship without the same behaviour. With a UI present the prompts, notifications and widget output are unchanged, and the `session_start` hook still returns early without a UI because there is no widget to draw.

## 1.1.20 - 2026-12-05

### Changed

- README "Development" now documents the real CI gate (`npm run ci` = typecheck + test + `smoke:pi` + `release:check`) and the `npm run build` step whose `dist/extensions/` output ships in the npm tarball. README "Release" and `docs/release.md` "GitHub Actions flow" no longer claim a merged version bump auto-tags a release: `auto-release.yml` is `workflow_dispatch`-only on `main`, and publishing happens via that manual dispatch or a pushed `v*.*.*` tag with npm Trusted Publishing (OIDC). `HEALTH_CHECK.md` no longer reports floating `@v4` action tags for `publish.yml`/`auto-release.yml`; both are SHA-pinned. No runtime behaviour changed.

## 1.1.19 - 2026-12-04

### Changed

- `docs/usage.md` "Optional environment" and the `extensions/index.ts` header comment no longer list `PI_SOCCER_TEAM`. The variable was never read, and its documented `"Real Madrid"` default never existed: `readConfig` returns no favorite team when there is no config and no legacy file, so the widget renders the no-teams state. The documented set now equals the read set (`FOOTBALL_DATA_API_TOKEN`, `PI_SOCCER_COUNTRY`, `PI_SOCCER_REFRESH_MIN`, `PI_SOCCER_LEAGUES`), and `tests/env-surface.test.mjs` derives both sides from source so they cannot drift apart again. No runtime behaviour changed.

## 1.1.18 - 2026-12-04

### Changed

- `docs/usage.md` "Local files" now names every file the extension reads or writes, including the two read-only legacy fallbacks (`soccer-team.json` for config and `soccer-teams-cache.json` for cached team search results), and states that current versions never write them. `tests/config-migration.test.mjs` pins that a legacy-only teams cache still serves `/soccer:search` and that `pi-soccer-widget-teams-cache.json` wins when both exist. No runtime behaviour changed.

## 1.1.17 - 2026-12-04

### Fixed

- A club sync that fails before writing a new snapshot timestamp now releases its `lastSyncStartedAt` lock immediately, so the next automatic refresh tick retries instead of silently returning the cached snapshot for up to five minutes. Concurrent non-forced syncs still coalesce while an attempt is in flight, and `/soccer:sync` (forced) behaviour is unchanged.

## 1.1.16 - 2026-12-03

### Changed

- `FOOTBALL_DATA_API_TOKEN` is normalized before it is used: surrounding whitespace and one pair of surrounding single or double quotes are trimmed, and a value that is blank afterwards counts as unset. The extension then falls back to the saved login key instead of sending an empty `X-Auth-Token`, `/soccer:status` no longer reports the environment variable as configured, and one session-start warning reports that the blank value was ignored without ever echoing the key.

## 1.1.15 - 2026-12-03

### Changed

- `PI_SOCCER_LEAGUES` is now validated against the known codes (`PL`, `PD`, `SA`, `BL1`, `FL1`, `DED`, `PPL`, plus `WC`). Unknown codes are dropped before they reach the API and reported in a single session-start warning; when every supplied code is unknown (or the value is empty), the documented default leagues are used.
- `PI_SOCCER_REFRESH_MIN` now drives the club-mode widget refresh interval instead of being ignored. Values are whole minutes bounded to 1-1440; unset keeps the previous 6-hour cadence, and invalid values fall back to that default with one warning at session start. World Cup mode keeps its 10-minute matchday cadence. A shorter interval re-renders the cached snapshot; the API is still fetched at most every 6 hours unless `/soccer:sync` is used.

## 1.1.14 - 2026-11-18

### Changed

- Bump the Pi SDK development/smoke verification pin from 1.5.0 to 1.5.2 (dependabot pi-sdk group) and read the smoke contract pin from `package.json` instead of hard-coding it. No runtime behaviour changed.

## 1.1.13 - 2026-11-15

### Changed

- Add `tests/config-migration.test.mjs` covering legacy `soccer-team.json` migration, new-config precedence, team de-duplication, malformed-input fallbacks and World Cup normalization. No runtime behaviour changed.

## 1.1.12 - 2026-11-07

### Changed

- Pin the development and smoke-verification Pi SDK to 1.5.0 and validate the extension against the actual host.

## 1.1.11 - 2026-10-24

### Changed

- Bound fuzzy team matching to the maximum edit distance used for ranking, reducing work during broad team searches without changing results.

## 1.1.10 - 2026-10-17

### Changed

- Pin development and smoke verification to Pi SDK 1.2.0 and confirm the soccer extension against the actual Pi host.

## 1.1.9 - 2026-10-17

### Changed

- Extract team-name normalization and fuzzy matching into a focused internal module without changing selection behavior.

## 1.1.7 - 2026-10-12

### Changed

- Declare the host-provided Pi AI SDK as a wildcard peer dependency and pin the frozen Pi SDK wave for development verification.
- Add an actual Pi 1.1.0 RPC smoke covering soccer command registration, success/error responses, reload cleanup, and the native shell.

## 1.1.5 - 2026-09-27

- chore: periodic patch bump after 7+ days without npm publish

## 1.1.4 - 2026-08-22

### Changed

- Merge the 2026-08-22 managed OSS dependency and maintenance PR batch.

## 1.1.1 - 2026-07-04

### Changed

- Bumped `@earendil-works/pi-ai` from 0.78.0 to 0.80.3.
- Bumped `@types/node` from 25.9.1 to 26.1.0.
- Bumped GitHub Actions `actions/checkout` from v4/v6 to v7 and `actions/setup-node` from v4 to v6.
- Removed `/soccer:champions`, `/soccer:ucl`, and `/ucl:prediction-ai` commands after the Champions League final event window to simplify widget refresh behavior.

## 1.1.0 - 2026-06-28

### Added

- Added optional `pi-widget-core` provider integration so `pi-widget-host` can discover Soccer rendered lines through the shared provider registry.
- Added Host-aware display switching: Soccer suppresses its standalone top-level widget while Host is active and restores it when Host presence disappears.
- Published sports metadata (`sports` + `matchday`/`idle`, priority, TTL, updated time, mode) alongside club and World Cup rendered state.

### Changed

- Added `npm run ci` for the project acceptance check path.

## 1.0.1 - 2026-06-03

### Changed

- Restructured README to Pi OSS minimal-docs entrypoints (badges, quick start, usage summary, release/security links).
- Added `docs/usage.md`, `docs/examples.md`, and `docs/release.md` for detailed user and maintainer docs.
- Updated `SECURITY.md` command examples to canonical `/soccer:*` names.

## 1.0.0 - 2026-06-02

### Breaking changes

- Command surface is now 11 canonical `/soccer:*` commands only.
- Removed legacy `/soccer` space-separated subcommands, aliases (`soccer:wc`, `soccer:fav`, `soccer:rm`, `soccer:get-key`, `soccer:pick`), team shorthand (`/soccer Arsenal`), and numeric/cache-index team selection.
- `/soccer:add`, `/soccer:favorite`, and `/soccer:remove` without arguments open a Pi UI picker; pass a team name for fuzzy match instead of a number.
- Removed search-result cache file (`pi-soccer-widget-search.json`) and tab completion for cached numeric picks.

## Unreleased

- Add Buy Me a Coffee sponsor button to README and native GitHub funding link via `.github/FUNDING.yml`.

### Changed

- Bumped `@earendil-works/pi-ai` from 0.78.0 to 0.80.3.
- Bumped `@types/node` from 25.9.1 to 26.1.0.
- Bumped GitHub Actions `actions/checkout` from v4/v6 to v7 and `actions/setup-node` from v4 to v6.

- Removed `/soccer:champions`, `/soccer:ucl`, and `/ucl:prediction-ai` commands after the Champions League final event window to simplify widget refresh behavior.
- Bump package version to `1.1.2` for the next patch release.

## 0.4.0 - 2026-05-30

- Added `/soccer:champions` and `/soccer:ucl` for a Champions League final matchday widget with football-data.org `CL` data when configured and a screenshotable scheduled fallback.
- Added forced Champions final display and adaptive refresh cadence for scheduled, live, paused, finished, and rate-limited match states.
- Added `/ucl:prediction-ai` for a post-ready user-vs-AI prediction flow: enter your score, provide a method prompt, let the active Pi model analyze matchup factors and choose a score, then open X compose with the comparison, basis, provider, and model metadata.

## 0.3.1 - 2026-05-30

- Fixed automatic widget refresh timers to stop on Pi session shutdown/reload, preventing stale extension context crashes after session replacement.

## 0.3.0 - 2026-05-29

- Added `/soccer:worldcup` and `/soccer:wc` World Cup menu entry points.
- Added first-run followed country setup with environment/locale guesses, confirmation, manual search, and backward-compatible config persistence.
- Added World Cup data views for today's matches, followed-country group table, match detail, and top scorers with graceful fallbacks.
- Added optional World Cup default widget rendering with matchday-oriented refresh hints, goal/event strips, and group-rank context.
- Fixed World Cup widget mode changes to reset the automatic refresh cadence immediately.

## 0.2.0 - 2026-05-29

- Added top-level `/soccer:*` command aliases such as `/soccer:status`, `/soccer:setup`, and `/soccer:search` while keeping `/soccer status` compatibility.

## 0.1.2 - 2026-05-28

- Added `npm run release:check` script for one-command pre-release validation.
- Added pack file list validation against an expected manifest.
- Documented release checklist, pack verification steps, and README/CHANGELOG update criteria in README.
- Added an issue acceptance-criteria template and clarified priority (high/medium/low) judgment in OPERATIONS.
- Added regression coverage to keep `/soccer status` from exposing saved or environment API keys.
- Documented local API key storage and secret-safe issue/log handling in README and OPERATIONS.

## 0.1.1

### Changed
- Updated README with Pi extension install method.
- Restored operations guide documentation.
- Set public npm publish config.
- Added package publish CI workflow.

## 0.1.0

- Initial Pi soccer widget package scaffold.
- Added favorite team + watchlist config.
- Added candidate search flow for typo-resistant team selection.
- Added `/soccer search/add/favorite/list/remove` commands.
- Focused widget display on last result and next opponent.
- Added off-season fallback from favorite team to watchlist teams.
- Added `PI_SOCCER_LEAGUES` support.
- Added `/soccer login/status/logout` for Pi-UI API key setup without sending keys to the model.
- Added `/soccer setup`, `/soccer pick`, `/soccer get-key`, and `/soccer sync`.
- Added Tab completion for soccer subcommands and cached numeric selections.
- Added 6-hour snapshot cache plus watchlist/discovery sync to reduce API requests.

## [1.1.6] - 2026-09-30

### Changed

- Update `@earendil-works/pi-*` dependencies to `0.99.1`.

## [1.1.3] - 2026-08-04

### Changed

- Bump package version for the Discord release webhook verification.
