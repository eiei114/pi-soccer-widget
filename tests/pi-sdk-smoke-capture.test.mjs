import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SDK_NAMES, SDK_VERSION, VERIFICATION_CONTRACT } from "../scripts/pi-sdk-smoke-contract.mjs";

// The committed capture is the only "we ran the real Pi host" evidence in the
// tree, so it must describe exactly the SDK pin in package.json. Re-record it
// with `npm run smoke:pi -- --update-curated-report` after any SDK bump.
const capture = JSON.parse(readFileSync(new URL("../docs/verification/pi-sdk-smoke.json", import.meta.url), "utf8"));

test("the committed smoke capture matches the verification contract schema", () => {
  assert.equal(capture.schema_version, 1,
    `schema_version: recorded ${JSON.stringify(capture.schema_version)}, expected 1`);
  assert.equal(capture.verification_contract, VERIFICATION_CONTRACT,
    `verification_contract: recorded ${JSON.stringify(capture.verification_contract)}, pinned ${JSON.stringify(VERIFICATION_CONTRACT)}`);
});

test("the committed smoke capture records the pinned SDK version for every SDK package", () => {
  assert.deepEqual(Object.keys(capture.sdk_versions ?? {}).sort(), [...SDK_NAMES].sort(),
    `sdk_versions: recorded packages ${JSON.stringify(Object.keys(capture.sdk_versions ?? {}))}, expected ${JSON.stringify(SDK_NAMES)}`);
  for (const [name, recorded] of Object.entries(capture.sdk_versions)) {
    assert.equal(recorded, SDK_VERSION,
      `sdk_versions["${name}"]: recorded ${JSON.stringify(recorded)}, pinned ${JSON.stringify(SDK_VERSION)}; re-record with npm run smoke:pi -- --update-curated-report`);
  }
});

test("every committed smoke case passed with a zero exit code and no host errors", () => {
  assert.equal(capture.unhandled_errors, 0,
    `unhandled_errors: recorded ${JSON.stringify(capture.unhandled_errors)}, expected 0`);
  assert.equal(capture.extension_load_errors, 0,
    `extension_load_errors: recorded ${JSON.stringify(capture.extension_load_errors)}, expected 0`);
  assert.ok(Array.isArray(capture.cases) && capture.cases.length > 0, "cases: expected a non-empty array");
  for (const item of capture.cases) {
    assert.equal(item.passed, true,
      `cases[${item.name}].passed: recorded ${JSON.stringify(item.passed)}, expected true`);
    assert.equal(item.exit_code, 0,
      `cases[${item.name}].exit_code: recorded ${JSON.stringify(item.exit_code)}, expected 0`);
  }
});

test("the committed host_shell case observed the pinned SDK version from the real CLI", () => {
  const hostShell = capture.cases.find((item) => item.name === "host_shell");
  assert.ok(hostShell, "cases: missing the host_shell case");
  const boundary = hostShell.assertions.find((item) => item.id === "native_shell_boundary");
  assert.ok(boundary, "cases[host_shell].assertions: missing the native_shell_boundary assertion");
  const observed = JSON.parse(boundary.observed);
  assert.equal(observed.output, SDK_VERSION,
    `cases[host_shell].assertions[native_shell_boundary].observed.output: recorded ${JSON.stringify(observed.output)}, pinned ${JSON.stringify(SDK_VERSION)}`);
  assert.equal(observed.expected_version, SDK_VERSION,
    `cases[host_shell].assertions[native_shell_boundary].observed.expected_version: recorded ${JSON.stringify(observed.expected_version)}, pinned ${JSON.stringify(SDK_VERSION)}`);
  assert.equal(boundary.passed, true,
    `cases[host_shell].assertions[native_shell_boundary].passed: recorded ${JSON.stringify(boundary.passed)}, expected true`);
});
