#!/usr/bin/env node

/**
 * Pre-release check script.
 *
 * Runs:
 *   1. npm run check   (build + pack dry-run)
 *   2. Validates pack contents against an expected file list
 *
 * Exit code 0 = all checks passed.
 */

import { execSync } from "node:child_process";
import { writeFileSync, readFileSync } from "node:fs";

// --- Expected pack files (relative paths inside the tarball) ---
const EXPECTED_FILES = [
  "CHANGELOG.md",
  "LICENSE",
  "OPERATIONS.md",
  "README.md",
  "dist/extensions/index.d.ts",
  "dist/extensions/index.js",
  "dist/extensions/index.js.map",
  "docs/examples.md",
  "docs/release.md",
  "docs/usage.md",
  "extensions/index.ts",
  "package.json",
];

// docs/verification/pi-sdk-smoke.json is test-only data: the smoke script and
// tests/pi-sdk-smoke-capture.test.mjs read it from the repository, never from
// the installed package. package.json "files" excludes docs/verification/ so
// it must not appear in the tarball.
const EXCLUDED_FILES = ["docs/verification/pi-sdk-smoke.json"];

function run(cmd) {
  console.log(`\n▶ ${cmd}`);
  const out = execSync(cmd, { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] });
  console.log(out);
  return out;
}

function check(label, fn) {
  try {
    fn();
    console.log(`✅ ${label}`);
  } catch (e) {
    console.error(`❌ ${label}`);
    console.error(e.stderr || e.message);
    process.exitCode = 1;
  }
}

// --- Step 1: build + basic pack ---
check("npm run check", () => {
  run("npm run check");
});

// --- Step 2: pack file validation ---
check("Pack file list matches expected", () => {
  // No shell stderr redirect: execSync already pipes stdio, and `2>/dev/null`
  // breaks the check on Windows (npm scripts run under cmd.exe there).
  const json = run("npm pack --dry-run --json");
  const files = JSON.parse(json)[0].files.map((f) => f.path);
  const missing = EXPECTED_FILES.filter((f) => !files.includes(f));
  const extra = files.filter((f) => !EXPECTED_FILES.includes(f));
  const leaked = files.filter((f) => EXCLUDED_FILES.includes(f));

  if (missing.length) throw new Error(`Missing files: ${missing.join(", ")}`);
  if (leaked.length) throw new Error(`Test-only files must not ship: ${leaked.join(", ")}`);
  if (extra.length) console.warn(`⚠  Extra files (not in expected list): ${extra.join(", ")}`);
});

// A failed check() sets process.exitCode; never report success in that case.
if (process.exitCode) {
  console.error("\n❌ Release checks failed.");
} else {
  console.log("\n🎉 All release checks passed.");
}
