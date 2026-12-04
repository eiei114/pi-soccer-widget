import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

/**
 * Environment-surface coverage for the documented configuration variables.
 *
 * Both sides of the contract are derived from source instead of a hand-copied
 * list: the documented names come from the `docs/usage.md` "Optional
 * environment" block and the `extensions/index.ts` header comment, and the read
 * names come from the `process.env.*` references in `extensions/index.ts`. A
 * documented variable nobody reads, or a reader nobody documents, fails here
 * instead of shipping as docs drift (DOT-4741 removed `PI_SOCCER_TEAM`, which
 * was documented with a default team that never existed).
 *
 * `LC_ALL`/`LC_MESSAGES`/`LANG`/`TZ` are read without being documented as
 * configuration: they are locale/timezone probes, identified by the `Intl.`
 * fallback on the same line, and are the only undocumented reads allowed.
 *
 * `readConfig()` is module-private, so the empty-config default is asserted
 * through `__testing.readConfig` against a throwaway HOME with no config and no
 * legacy file. The extension is never registered and `fetch` is never reached.
 */

const USAGE_FILE = "docs/usage.md";
const README_FILE = "README.md";
const EXTENSION_FILE = "extensions/index.ts";
const REMOVED_VARIABLE = "PI_SOCCER_TEAM";

let testRun = 0;

function restoreEnv(name, value) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

function usageOptionalEnvironment(usage) {
  const section = usage.match(/## Optional environment\n\n```bash\n([\s\S]*?)```/)?.[1];
  assert.ok(section, `${USAGE_FILE} must keep an "## Optional environment" bash block`);
  return section;
}

function headerEnvSections(extension) {
  const sections = [];
  for (const heading of ["Required env", "Optional env"]) {
    const section = extension.match(new RegExp(`\\* ${heading}:\\n([\\s\\S]*?)\\n \\*\\n`))?.[1];
    assert.ok(section, `${EXTENSION_FILE} header comment must keep a "${heading}:" section`);
    sections.push(section);
  }
  return sections.join("\n");
}

function documentedVariableNames(text) {
  return [...new Set([
    ...[...text.matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((match) => match[1]),
    ...[...text.matchAll(/^[ \t]*\*[ \t]+([A-Z][A-Z0-9_]*)[ \t]+-/gm)].map((match) => match[1]),
  ])].sort();
}

function envReads(extension) {
  assert.doesNotMatch(
    extension,
    /process\.env[ \t]*\[/,
    "bracket-form process.env reads would escape this test's derivation",
  );
  const reads = [];
  for (const line of extension.split("\n")) {
    for (const match of line.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) {
      reads.push({ name: match[1], localeProbe: line.includes("Intl.") });
    }
  }
  assert.ok(reads.length > 0, `${EXTENSION_FILE} must read process.env`);
  return reads;
}

function documentedDefaultTeamClaims(usage, extension) {
  const sources = [
    { label: `${USAGE_FILE} "Optional environment"`, text: usageOptionalEnvironment(usage) },
    { label: `${EXTENSION_FILE} header comment`, text: headerEnvSections(extension) },
  ];
  const claims = [];
  for (const { label, text } of sources) {
    for (const match of text.matchAll(/\bdefault (?:team|favourite|favorite)\b[^\n]*/gi)) {
      claims.push(`${label}: ${match[0].trim()}`);
    }
    for (const match of text.matchAll(new RegExp(`${REMOVED_VARIABLE}[^\\n]*`, "g"))) {
      claims.push(`${label}: ${match[0].trim()}`);
    }
  }
  return claims;
}

async function readConfigWithEmptyHome() {
  const tmpHome = mkdtempSync(join(tmpdir(), "pi-soccer-widget-env-surface-"));
  const previousEnv = {
    HOME: process.env.HOME,
    USERPROFILE: process.env.USERPROFILE,
    FOOTBALL_DATA_API_TOKEN: process.env.FOOTBALL_DATA_API_TOKEN,
  };

  process.env.HOME = tmpHome;
  process.env.USERPROFILE = tmpHome;
  delete process.env.FOOTBALL_DATA_API_TOKEN;

  try {
    // A fresh module instance so module-level paths and currentConfig cannot leak.
    const extensionUrl = pathToFileURL(join(process.cwd(), "dist", "extensions", "index.js"));
    extensionUrl.searchParams.set("envSurfaceRun", String(testRun++));
    const { __testing } = await import(extensionUrl.href);
    return __testing.readConfig();
  } finally {
    for (const [name, value] of Object.entries(previousEnv)) restoreEnv(name, value);
    rmSync(tmpHome, { recursive: true, force: true });
  }
}

test("docs/usage.md and the extension header comment document the same environment variables", () => {
  const usage = readFileSync(USAGE_FILE, "utf8");
  const extension = readFileSync(EXTENSION_FILE, "utf8");

  const documentedInUsage = documentedVariableNames(usageOptionalEnvironment(usage));
  const documentedInHeader = documentedVariableNames(headerEnvSections(extension));

  assert.deepEqual(
    documentedInUsage,
    documentedInHeader,
    `${USAGE_FILE} "Optional environment" and the ${EXTENSION_FILE} header comment list different variables`,
  );
  assert.ok(
    documentedInUsage.includes("FOOTBALL_DATA_API_TOKEN"),
    "the documented set must keep FOOTBALL_DATA_API_TOKEN",
  );
});

test("every documented environment variable is read, and every read variable is documented or a locale probe", () => {
  const usage = readFileSync(USAGE_FILE, "utf8");
  const extension = readFileSync(EXTENSION_FILE, "utf8");

  const documented = documentedVariableNames(usageOptionalEnvironment(usage));
  const reads = envReads(extension);
  const readNames = [...new Set(reads.map((read) => read.name))];

  assert.deepEqual(
    documented.filter((name) => !readNames.includes(name)),
    [],
    "documented variables with no process.env reader in extensions/index.ts",
  );

  const undocumented = reads.filter((read) => !documented.includes(read.name));
  assert.deepEqual(
    undocumented.filter((read) => !read.localeProbe).map((read) => read.name),
    [],
    "process.env reads that are neither documented nor locale/timezone probes with an Intl. fallback",
  );
});

test("the removed PI_SOCCER_TEAM stays undocumented and unread", () => {
  const extension = readFileSync(EXTENSION_FILE, "utf8");

  for (const file of [USAGE_FILE, README_FILE, EXTENSION_FILE]) {
    assert.ok(
      !readFileSync(file, "utf8").includes(REMOVED_VARIABLE),
      `${file} still mentions ${REMOVED_VARIABLE}, which nothing reads`,
    );
  }
  assert.ok(!envReads(extension).some((read) => read.name === REMOVED_VARIABLE));
});

test("no documented default team contradicts readConfig()'s empty-config return", async () => {
  const usage = readFileSync(USAGE_FILE, "utf8");
  const extension = readFileSync(EXTENSION_FILE, "utf8");

  const config = await readConfigWithEmptyHome();
  assert.equal(
    config.favoriteTeamId,
    null,
    "an empty config must have no favorite team, so no documented default team can exist",
  );
  assert.deepEqual(config.teams, []);

  assert.deepEqual(
    documentedDefaultTeamClaims(usage, extension),
    [],
    "documented default team claims contradicted by readConfig()'s empty-config return",
  );
});
