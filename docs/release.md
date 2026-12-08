# Release checklist

Run one command before publishing:

```bash
npm run release:check
```

This runs `npm run check` (build + dry-run pack) and validates tarball contents against `scripts/release-check.mjs`.

## Pre-release verification

1. `npm run check` passes (TypeScript compiles, tests pass, pack dry-run succeeds)
2. `npm run release:check` passes (expected file list matches tarball)
3. No unintended files (source maps beyond expected set, test fixtures) leak into the tarball
4. `package.json` version is bumped
5. `CHANGELOG.md` has an entry for the new version

## Expected tarball files

`scripts/release-check.mjs` validates:

- `CHANGELOG.md`
- `LICENSE`
- `OPERATIONS.md`
- `README.md`
- `dist/extensions/index.d.ts`
- `dist/extensions/index.js`
- `dist/extensions/index.js.map`
- `docs/examples.md`
- `docs/release.md`
- `docs/usage.md`
- `extensions/index.ts`
- `package.json`

`docs/verification/pi-sdk-smoke.json` is test-only data (read by the smoke script and CI tests from the repository) and is excluded from the tarball via `!docs/verification/` in `package.json` `files`; `release:check` fails if it leaks in.

## When to update docs

Update **CHANGELOG.md** for user-visible changes: new/changed commands, behavior fixes, breaking changes, or dependency bumps that affect runtime.

Update **README.md** when install/setup, command surface, or environment variables change. Route long-form detail to `docs/usage.md`, `docs/examples.md`, or this file instead of expanding README indefinitely.

## GitHub Actions flow

1. Merge a version bump to `main`. CI runs; nothing is tagged or published automatically.
2. An authorized maintainer manually dispatches **Release (manual)** (`auto-release.yml`, `workflow_dispatch` only, guarded by `github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main'`). It creates tag `vX.Y.Z` and a GitHub release, then triggers **Publish to npm**. Pushing a `v*.*.*` tag also triggers Publish directly.
3. **Publish to npm** runs `npm run check` and publishes with npm Trusted Publishing (OIDC `id-token: write`).

Routine refactors, test-only changes, or internal tooling updates generally do not need a README or CHANGELOG update unless they change user-facing behavior.
