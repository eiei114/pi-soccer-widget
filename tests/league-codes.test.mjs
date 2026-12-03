import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";

/**
 * Validation coverage for PI_SOCCER_LEAGUES (DOT-4626).
 *
 * Every test runs against a throwaway HOME/USERPROFILE and a recording fetch
 * stub, so no state leaks into the real ~/.pi/agent and no request can reach
 * api.football-data.org. The stub answers any competition path, so the tests
 * assert on the recorded competition codes: an unknown code must never be
 * requested, and the rejection must surface as a single session-start warning.
 */

const DEFAULT_LEAGUES = ["PL", "PD", "SA", "BL1", "FL1", "DED", "PPL"];
const KNOWN_CODES = [...DEFAULT_LEAGUES, "WC"];
const ARSENAL = { teamId: 57, name: "Arsenal", shortName: "Arsenal", tla: "ARS", leagueCode: "PL" };

const originalFetch = globalThis.fetch;
const registrySymbol = Symbol.for("pi-widget-host.registry.v1");
const presenceSymbol = Symbol.for("pi-widget-host.presence.v1");
let testRun = 0;
let fetchAttempts = [];

function restoreEnv(name, value) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

function resetHostGlobals() {
  delete globalThis[registrySymbol];
  delete globalThis[presenceSymbol];
}

function teamIdFor(code) {
  return 1000 + KNOWN_CODES.indexOf(code);
}

function useApiStub() {
  fetchAttempts = [];
  globalThis.fetch = (input) => {
    const url = String(input?.url ?? input);
    fetchAttempts.push(url);
    const { pathname } = new URL(url);
    const json = (body) => Promise.resolve({ ok: true, status: 200, json: async () => body });
    const teams = pathname.match(/^\/v4\/competitions\/([^/]+)\/teams$/);
    if (teams) {
      const code = teams[1];
      return json({ teams: [{ id: teamIdFor(code), name: `${code} United`, shortName: `${code} United`, tla: code.slice(0, 3) }] });
    }
    const standings = pathname.match(/^\/v4\/competitions\/([^/]+)\/standings$/);
    if (standings) {
      const code = standings[1];
      return json({ standings: [{
        type: "TOTAL",
        table: [{
          position: 1,
          points: 30,
          playedGames: 12,
          team: { id: code === "PL" ? ARSENAL.teamId : teamIdFor(code), name: `${code} United`, shortName: `${code} United`, tla: code.slice(0, 3) },
        }],
      }] });
    }
    if (/^\/v4\/teams\/\d+\/matches$/.test(pathname)) return json({ matches: [] });
    return Promise.reject(new Error(`Unexpected API request in stub: ${url}`));
  };
}

function requestedCompetitionCodes() {
  return [...new Set(fetchAttempts
    .map((url) => new URL(url).pathname.match(/^\/v4\/competitions\/([^/]+)\//))
    .filter(Boolean)
    .map((match) => match[1]))];
}

function createCtx() {
  const notifications = [];
  const widgets = [];
  return {
    notifications,
    widgets,
    ctx: {
      hasUI: true,
      ui: {
        theme: { fg: (_color, text) => text },
        notify: (text, level = "info") => notifications.push({ text, level }),
        setWidget: (id, lines) => widgets.push({ id, lines }),
      },
    },
  };
}

async function withLeagueCodesEnv(fn) {
  const tmpHome = mkdtempSync(join(tmpdir(), "pi-soccer-widget-leagues-"));
  const previousEnv = {
    HOME: process.env.HOME,
    USERPROFILE: process.env.USERPROFILE,
    FOOTBALL_DATA_API_TOKEN: process.env.FOOTBALL_DATA_API_TOKEN,
    PI_SOCCER_LEAGUES: process.env.PI_SOCCER_LEAGUES,
  };

  process.env.HOME = tmpHome;
  process.env.USERPROFILE = tmpHome;
  process.env.FOOTBALL_DATA_API_TOKEN = "fd_test_league_codes_token";
  delete process.env.PI_SOCCER_LEAGUES;
  resetHostGlobals();
  useApiStub();

  try {
    const moduleUrl = new URL(
      `../dist/extensions/index.js?home=${encodeURIComponent(tmpHome)}&run=${testRun++}&t=${Date.now()}`,
      import.meta.url,
    );
    const { default: soccerWidgetExtension, __testing } = await import(moduleUrl.href);
    const events = {};
    const commands = new Map();
    soccerWidgetExtension({
      on(name, handler) {
        events[name] = handler;
      },
      registerCommand(name, definition) {
        commands.set(name, definition);
      },
    });
    const configFile = join(tmpHome, ".pi", "agent", "pi-soccer-widget-config.json");
    await fn({ events, commands, configFile, testing: __testing });
  } finally {
    globalThis.fetch = originalFetch;
    for (const [name, value] of Object.entries(previousEnv)) restoreEnv(name, value);
    resetHostGlobals();
    rmSync(tmpHome, { recursive: true, force: true });
  }
}

function writeJson(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2), "utf-8");
}

function warnings(notifications) {
  return notifications.filter((entry) => entry.level === "warning");
}

test("PI_SOCCER_LEAGUES=PL,XXX searches only PL and warns once at session start", async () => {
  await withLeagueCodesEnv(async ({ events, commands }) => {
    process.env.PI_SOCCER_LEAGUES = "PL,XXX";
    const { ctx, notifications } = createCtx();

    await events.session_start({}, ctx);
    try {
      const initialWarnings = warnings(notifications);
      assert.equal(initialWarnings.length, 1, "exactly one session-start warning");
      assert.match(initialWarnings[0].text, /PI_SOCCER_LEAGUES/);
      assert.match(initialWarnings[0].text, /XXX/);
      assert.match(initialWarnings[0].text, /using PL\./);

      await commands.get("soccer:search").handler("United", ctx);
      assert.deepEqual(requestedCompetitionCodes(), ["PL"], "only PL teams may be requested");
      assert.ok(notifications.some(({ text }) => text.includes("PL United")), "search should return the PL team");

      await commands.get("soccer:search").handler("United", ctx);
      assert.deepEqual(requestedCompetitionCodes(), ["PL"], "a second search must not query XXX either");
      assert.equal(warnings(notifications).length, 1, "no additional warning per search");
    } finally {
      await events.session_shutdown({}, ctx);
    }
  });
});

test("an all-unknown PI_SOCCER_LEAGUES falls back to the default leagues and names them in the warning", async () => {
  await withLeagueCodesEnv(async ({ events, commands }) => {
    process.env.PI_SOCCER_LEAGUES = "XXX,YYY";
    const { ctx, notifications } = createCtx();

    await events.session_start({}, ctx);
    try {
      const initialWarnings = warnings(notifications);
      assert.equal(initialWarnings.length, 1);
      assert.match(initialWarnings[0].text, /PI_SOCCER_LEAGUES/);
      assert.match(initialWarnings[0].text, /XXX, YYY/);
      assert.ok(initialWarnings[0].text.includes(`using ${DEFAULT_LEAGUES.join(", ")}.`));

      await commands.get("soccer:search").handler("United", ctx);
      assert.deepEqual(requestedCompetitionCodes().sort(), [...DEFAULT_LEAGUES].sort());
    } finally {
      await events.session_shutdown({}, ctx);
    }
  });
});

for (const [label, value] of [["unset", undefined], ["empty", ""], ["commas only", " , ,"]]) {
  test(`PI_SOCCER_LEAGUES (${label}) keeps the default leagues without a warning`, async () => {
    await withLeagueCodesEnv(async ({ events, commands }) => {
      if (value === undefined) delete process.env.PI_SOCCER_LEAGUES;
      else process.env.PI_SOCCER_LEAGUES = value;
      const { ctx, notifications } = createCtx();

      await events.session_start({}, ctx);
      try {
        assert.deepEqual(warnings(notifications), []);
        await commands.get("soccer:search").handler("United", ctx);
        assert.deepEqual(requestedCompetitionCodes().sort(), [...DEFAULT_LEAGUES].sort());
      } finally {
        await events.session_shutdown({}, ctx);
      }
    });
  });
}

test("WC stays a valid PI_SOCCER_LEAGUES code without a warning", async () => {
  await withLeagueCodesEnv(async ({ events, commands }) => {
    process.env.PI_SOCCER_LEAGUES = "WC";
    const { ctx, notifications } = createCtx();

    await events.session_start({}, ctx);
    try {
      assert.deepEqual(warnings(notifications), []);
      await commands.get("soccer:search").handler("United", ctx);
      assert.deepEqual(requestedCompetitionCodes(), ["WC"]);
    } finally {
      await events.session_shutdown({}, ctx);
    }
  });
});

test("discovery sync uses only the validated codes", async () => {
  await withLeagueCodesEnv(async ({ commands, configFile }) => {
    process.env.PI_SOCCER_LEAGUES = "PL,XXX";
    writeJson(configFile, {
      favoriteTeamId: ARSENAL.teamId,
      teams: [ARSENAL],
      updatedAt: "2026-11-15T00:00:00.000Z",
    });
    const { ctx, notifications } = createCtx();

    await commands.get("soccer:sync").handler("", ctx);

    assert.deepEqual(notifications.at(-1), { text: "Soccer data synced. Discovery league: PL", level: "info" });
    assert.deepEqual(requestedCompetitionCodes(), ["PL"], "sync must not request an unknown competition");
    assert.deepEqual(warnings(notifications), [], "commands do not re-warn; the warning belongs to session start");
    assert.equal(fetchAttempts.some((url) => url.includes("/competitions/XXX/")), false);
  });
});

test("rejected codes are deduplicated and case-normalized", async () => {
  await withLeagueCodesEnv(async ({ testing }) => {
    process.env.PI_SOCCER_LEAGUES = "pl,xxx,XXX";
    assert.deepEqual(testing.resolveLeagueCodesSetting(), { codes: ["PL"], rejectedCodes: ["XXX"] });
    assert.equal(fetchAttempts.length, 0, "parsing must not perform network requests");
  });
});

test("a throwing ui.notify does not stop session start", async () => {
  await withLeagueCodesEnv(async ({ events }) => {
    process.env.PI_SOCCER_LEAGUES = "PL,XXX";
    const { ctx, widgets } = createCtx();
    ctx.ui.notify = () => {
      throw new Error("UI unavailable");
    };

    await events.session_start({}, ctx);
    try {
      assert.equal(widgets.at(-1)?.id, "pi-soccer-widget", "the widget must still render");
    } finally {
      await events.session_shutdown({}, ctx);
    }
  });
});
