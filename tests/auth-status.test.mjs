import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const originalFetch = globalThis.fetch;
let fetchRequests = [];

/** Records every request instead of reaching api.football-data.org. */
function useFetchStub() {
  fetchRequests = [];
  globalThis.fetch = (input, init) => {
    fetchRequests.push({ url: String(input?.url ?? input), headers: { ...(init?.headers ?? {}) } });
    return Promise.resolve({ ok: true, status: 200, json: async () => ({}) });
  };
}

function blankTokenRequests() {
  return fetchRequests.filter((request) => !String(request.headers["X-Auth-Token"] ?? "").trim());
}

async function withSoccerExtension(fn) {
  const tmpHome = await mkdtemp(join(tmpdir(), "pi-soccer-widget-home-"));
  const previousEnv = {
    HOME: process.env.HOME,
    USERPROFILE: process.env.USERPROFILE,
    FOOTBALL_DATA_API_TOKEN: process.env.FOOTBALL_DATA_API_TOKEN,
  };

  process.env.HOME = tmpHome;
  process.env.USERPROFILE = tmpHome;
  delete process.env.FOOTBALL_DATA_API_TOKEN;
  useFetchStub();

  try {
    const moduleUrl = new URL(`../dist/extensions/index.js?home=${encodeURIComponent(tmpHome)}&t=${Date.now()}`, import.meta.url);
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
    await fn({ commands, events, testing: __testing });
  } finally {
    globalThis.fetch = originalFetch;
    if (previousEnv.HOME === undefined) delete process.env.HOME;
    else process.env.HOME = previousEnv.HOME;
    if (previousEnv.USERPROFILE === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = previousEnv.USERPROFILE;
    if (previousEnv.FOOTBALL_DATA_API_TOKEN === undefined) delete process.env.FOOTBALL_DATA_API_TOKEN;
    else process.env.FOOTBALL_DATA_API_TOKEN = previousEnv.FOOTBALL_DATA_API_TOKEN;
    await rm(tmpHome, { recursive: true, force: true });
  }
}

async function withSoccerCommands(fn) {
  await withSoccerExtension(({ commands }) => fn(commands));
}

function createCtx(inputValue) {
  const notifications = [];
  return {
    notifications,
    ctx: {
      hasUI: true,
      ui: {
        theme: { fg: (_color, text) => text },
        input: async () => inputValue,
        notify: (text, level) => notifications.push({ text, level }),
        setWidget() {},
      },
    },
  };
}

test("/soccer:status reports stored API key without exposing its value", async () => {
  await withSoccerCommands(async (commands) => {
    const storedSecret = "fd_test_stored_should_not_appear_1234567890";
    const login = commands.get("soccer:login");
    const status = commands.get("soccer:status");
    assert.ok(login, "soccer:login should be registered");
    assert.ok(status, "soccer:status should be registered");
    const { ctx, notifications } = createCtx(storedSecret);

    await login.handler("", ctx);
    notifications.length = 0;
    await status.handler("", ctx);

    const statusText = notifications.at(-1)?.text ?? "";
    assert.match(statusText, /configured via pi-soccer-widget login/);
    assert.equal(statusText.includes(storedSecret), false, "status must not include stored API key value");
  });
});

test("FOOTBALL_DATA_API_TOKEN takes priority and /soccer:status still hides secrets", async () => {
  await withSoccerCommands(async (commands) => {
    const storedSecret = "fd_test_stored_should_not_appear_abcdefghij";
    const envSecret = "fd_test_env_should_not_appear_0987654321";
    const login = commands.get("soccer:login");
    const status = commands.get("soccer:status");
    const { ctx, notifications } = createCtx(storedSecret);

    await login.handler("", ctx);
    process.env.FOOTBALL_DATA_API_TOKEN = envSecret;
    notifications.length = 0;
    await status.handler("", ctx);

    const statusText = notifications.at(-1)?.text ?? "";
    assert.match(statusText, /FOOTBALL_DATA_API_TOKEN environment variable/);
    assert.equal(statusText.includes(envSecret), false, "status must not include environment API key value");
    assert.equal(statusText.includes(storedSecret), false, "status must not include stored API key value");
  });
});

const BLANK_ENV_VALUES = [
  ["a single space", " "],
  ["a newline", "\n"],
  ["empty double quotes", '""'],
  ["empty single quotes", "''"],
  ["quoted whitespace", '" "'],
];

test("a blank FOOTBALL_DATA_API_TOKEN falls back to the saved login key", async () => {
  for (const [label, value] of BLANK_ENV_VALUES) {
    await withSoccerExtension(async ({ commands, testing }) => {
      const storedSecret = "fd_test_stored_blank_env_should_not_appear";
      await commands.get("soccer:login").handler("", createCtx(storedSecret).ctx);
      process.env.FOOTBALL_DATA_API_TOKEN = value;

      assert.deepEqual(
        testing.resolveApiTokenSetting(),
        { token: storedSecret, source: "stored", ignoredEnvValue: true },
        `${label} must fall back to the stored key`,
      );
      assert.deepEqual(blankTokenRequests(), [], `${label} must not send a blank X-Auth-Token`);
    });
  }
});

test("a blank FOOTBALL_DATA_API_TOKEN without a saved key resolves to missing", async () => {
  for (const [label, value] of BLANK_ENV_VALUES) {
    await withSoccerExtension(async ({ testing }) => {
      process.env.FOOTBALL_DATA_API_TOKEN = value;

      assert.deepEqual(
        testing.resolveApiTokenSetting(),
        { token: undefined, source: "missing", ignoredEnvValue: true },
        label,
      );
    });
  }
});

test("FOOTBALL_DATA_API_TOKEN is trimmed and unquoted before use", async () => {
  await withSoccerExtension(async ({ testing }) => {
    for (const [raw, expected] of [
      ["  abc123  ", "abc123"],
      ["abc123\n", "abc123"],
      ['"abc123"', "abc123"],
      ["'abc123'", "abc123"],
      [' "abc123" ', "abc123"],
    ]) {
      process.env.FOOTBALL_DATA_API_TOKEN = raw;
      assert.deepEqual(
        testing.resolveApiTokenSetting(),
        { token: expected, source: "environment", ignoredEnvValue: false },
        JSON.stringify(raw),
      );
    }
    assert.deepEqual(blankTokenRequests(), [], "parsing must not perform network requests");
  });
});

test("an unset or empty FOOTBALL_DATA_API_TOKEN is not reported as ignored", async () => {
  await withSoccerExtension(async ({ testing }) => {
    for (const raw of [undefined, ""]) {
      if (raw === undefined) delete process.env.FOOTBALL_DATA_API_TOKEN;
      else process.env.FOOTBALL_DATA_API_TOKEN = raw;

      assert.deepEqual(
        testing.resolveApiTokenSetting(),
        { token: undefined, source: "missing", ignoredEnvValue: false },
        JSON.stringify(raw),
      );
    }
  });
});

test("/soccer:status does not claim a blank FOOTBALL_DATA_API_TOKEN is configured", async () => {
  await withSoccerCommands(async (commands) => {
    process.env.FOOTBALL_DATA_API_TOKEN = " ";
    const { ctx, notifications } = createCtx("unused");

    await commands.get("soccer:status").handler("", ctx);

    const statusText = notifications.at(-1)?.text ?? "";
    assert.match(statusText, /not configured\. Run \/soccer:setup\./);
    assert.equal(statusText.includes("FOOTBALL_DATA_API_TOKEN environment variable"), false);
  });
});

test("/soccer:status reports the saved login key when the environment value is blank", async () => {
  await withSoccerCommands(async (commands) => {
    const storedSecret = "fd_test_stored_blank_env_status_1234567890";
    await commands.get("soccer:login").handler("", createCtx(storedSecret).ctx);
    process.env.FOOTBALL_DATA_API_TOKEN = '""';
    const { ctx, notifications } = createCtx("unused");

    await commands.get("soccer:status").handler("", ctx);

    const statusText = notifications.at(-1)?.text ?? "";
    assert.match(statusText, /configured via pi-soccer-widget login/);
    assert.equal(statusText.includes(storedSecret), false, "status must not include stored API key value");
  });
});

test("a blank FOOTBALL_DATA_API_TOKEN warns once at session start without naming the key", async () => {
  await withSoccerExtension(async ({ commands, events }) => {
    const storedSecret = "fd_test_stored_blank_env_warning_1234567890";
    await commands.get("soccer:login").handler("", createCtx(storedSecret).ctx);
    process.env.FOOTBALL_DATA_API_TOKEN = " \n";
    const { ctx, notifications } = createCtx("unused");

    await events.session_start({}, ctx);
    try {
      const warned = notifications.filter((entry) => entry.level === "warning");
      assert.equal(warned.length, 1, "exactly one session-start warning");
      assert.match(warned[0].text, /ignoring blank FOOTBALL_DATA_API_TOKEN/);
      assert.match(warned[0].text, /using the saved login key/);
      assert.equal(warned[0].text.includes(storedSecret), false, "the warning must not include the key value");
      assert.deepEqual(blankTokenRequests(), [], "no request may carry a blank X-Auth-Token");

      await commands.get("soccer:status").handler("", ctx);
      assert.equal(notifications.filter((entry) => entry.level === "warning").length, 1, "commands must not warn again");
    } finally {
      await events.session_shutdown({}, ctx);
    }
  });
});

test("a blank FOOTBALL_DATA_API_TOKEN without a saved key points at /soccer:setup", async () => {
  await withSoccerExtension(async ({ events }) => {
    process.env.FOOTBALL_DATA_API_TOKEN = "''";
    const { ctx, notifications } = createCtx("unused");

    await events.session_start({}, ctx);
    try {
      const warned = notifications.filter((entry) => entry.level === "warning");
      assert.equal(warned.length, 1, "exactly one session-start warning");
      assert.match(warned[0].text, /ignoring blank FOOTBALL_DATA_API_TOKEN; it is not configured\. Run \/soccer:setup\./);
    } finally {
      await events.session_shutdown({}, ctx);
    }
  });
});

for (const [label, value] of [["unset", undefined], ["usable but padded", "  fd_test_env_value  "]]) {
  test(`session start does not warn when FOOTBALL_DATA_API_TOKEN is ${label}`, async () => {
    await withSoccerExtension(async ({ events }) => {
      if (value === undefined) delete process.env.FOOTBALL_DATA_API_TOKEN;
      else process.env.FOOTBALL_DATA_API_TOKEN = value;
      const { ctx, notifications } = createCtx("unused");

      await events.session_start({}, ctx);
      try {
        assert.deepEqual(notifications.filter((entry) => entry.level === "warning"), []);
        assert.deepEqual(blankTokenRequests(), [], "no request may carry a blank X-Auth-Token");
      } finally {
        await events.session_shutdown({}, ctx);
      }
    });
  });
}

test("canonical /soccer:* commands are registered", async () => {
  await withSoccerCommands(async (commands) => {
    for (const name of [
      "soccer:setup",
      "soccer:login",
      "soccer:status",
      "soccer:logout",
      "soccer:sync",
      "soccer:search",
      "soccer:add",
      "soccer:favorite",
      "soccer:list",
      "soccer:remove",
      "soccer:worldcup",
    ]) {
      assert.ok(commands.has(name), `${name} should be registered`);
    }
    assert.equal(commands.has("soccer"), false, "legacy /soccer command should not be registered");
    assert.equal(commands.has("soccer:wc"), false, "soccer:wc alias should not be registered");
    assert.equal(commands.has("soccer:get-key"), false, "soccer:get-key alias should not be registered");
    assert.equal(commands.has("soccer:pick"), false, "soccer:pick alias should not be registered");
  });
});
