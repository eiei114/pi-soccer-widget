import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

/**
 * `npm run ci` documentation coverage in OPERATIONS.md.
 *
 * Both sides of the contract are derived from source instead of a hand-copied
 * list: the chain comes from `package.json` `scripts.ci` and the documented
 * steps come from every OPERATIONS.md bullet that describes `npm run ci`（…）.
 * A step added to or removed from `scripts.ci` without the same edit to §2.3
 * "確認コマンド" and §7 "動作確認観点" fails here instead of shipping as docs
 * drift: OPERATIONS.md is in `package.json` `files`, so the tarball tells
 * contributors which command they must pass before a PR (DOT-5051: both
 * descriptions omitted `smoke:pi`, the Pi SDK smoke capture).
 *
 * Only `npm run <step>` and `npm test` segments joined by `&&` are derivable,
 * so an unrecognised segment fails loudly rather than escaping the comparison.
 * Likewise the documented side is every backticked token of the description's
 * （…） list, so a step renamed in the doc cannot pass as a mention of the old
 * name and a step dropped from the chain cannot stay documented.
 */

const PACKAGE_FILE = "package.json";
const OPERATIONS_FILE = "OPERATIONS.md";

const DESCRIBED_SECTIONS = [
  { label: "§2.3 確認コマンド", pattern: /^### 2\.3 確認コマンド\n([\s\S]*?)(?=\n#)/m },
  { label: "§7 動作確認観点", pattern: /^## 7\. 動作確認観点\n([\s\S]*?)(?=\n#)/m },
];

function ciChainSteps() {
  const { scripts } = JSON.parse(readFileSync(PACKAGE_FILE, "utf8"));
  return String(scripts.ci)
    .split("&&")
    .map((segment) => segment.trim())
    .map((segment) => {
      const step = /^npm (?:run )?([A-Za-z0-9:_-]+)$/.exec(segment)?.[1];
      assert.ok(
        step,
        `${PACKAGE_FILE} scripts.ci segment "${segment}" is not "npm run <step>" or "npm test", so this test cannot derive it`,
      );
      return step;
    });
}

function sectionBody(operations, { label, pattern }) {
  const body = operations.match(pattern)?.[1];
  assert.ok(body, `${OPERATIONS_FILE} must keep a "${label}" section`);
  return body;
}

function ciDescriptionStepLists(text) {
  return [...text.matchAll(/^- .*`npm run ci`[^（\n]*（([^）]*)）.*$/gm)].map((match) => match[1]);
}

function documentedSteps(stepList) {
  return [...stepList.matchAll(/`([^`\n]+)`/g)]
    .map((match) => match[1])
    .filter((token) => token !== "npm run ci");
}

test("OPERATIONS.md §2.3 and §7 each list exactly the package.json scripts.ci chain", () => {
  const operations = readFileSync(OPERATIONS_FILE, "utf8");
  const steps = ciChainSteps();

  for (const section of DESCRIBED_SECTIONS) {
    const stepLists = ciDescriptionStepLists(sectionBody(operations, section));
    assert.equal(
      stepLists.length,
      1,
      `${OPERATIONS_FILE} ${section.label} must describe \`npm run ci\`（…） exactly once`,
    );
    assert.deepEqual(
      documentedSteps(stepLists[0]),
      steps,
      `${OPERATIONS_FILE} ${section.label} describes a different chain than ${PACKAGE_FILE} scripts.ci`,
    );
  }
});

test("every OPERATIONS.md npm run ci description lists the same chain as scripts.ci", () => {
  const operations = readFileSync(OPERATIONS_FILE, "utf8");
  const steps = ciChainSteps();
  const stepLists = ciDescriptionStepLists(operations);

  assert.ok(
    stepLists.length >= DESCRIBED_SECTIONS.length,
    `${OPERATIONS_FILE} must keep a \`npm run ci\`（…） description in every section that states the check command`,
  );
  for (const stepList of stepLists) {
    assert.deepEqual(
      documentedSteps(stepList),
      steps,
      `${OPERATIONS_FILE} drifts from ${PACKAGE_FILE} scripts.ci: （${stepList}）`,
    );
  }
});
