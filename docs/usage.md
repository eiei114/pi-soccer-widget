# Usage

Detailed behavior for `pi-soccer-widget` beyond the README quick start.

## API key setup

Get a token from [football-data.org](https://www.football-data.org/client/register), then inside Pi:

```text
/soccer:setup
```

API-key-only path:

```text
/soccer:login
/soccer:status
/soccer:logout
```

`/soccer:status` reports whether a key is configured and its source (environment variable, Pi login, or none) without printing the key value. A configured login is shown as `configured via pi-soccer-widget login.`

Environment variable fallback:

```bash
FOOTBALL_DATA_API_TOKEN=your_api_token
```

When set, the environment variable takes priority over the saved auth file.

## Optional environment

```bash
FOOTBALL_DATA_API_TOKEN=your_api_token
PI_SOCCER_COUNTRY="Japan"
PI_SOCCER_REFRESH_MIN=360
PI_SOCCER_LEAGUES=PL,PD,SA,BL1,FL1,DED,PPL
```

`FOOTBALL_DATA_API_TOKEN` is normalized before it is sent as the `X-Auth-Token` header: surrounding whitespace (including the trailing newline of `export FOOTBALL_DATA_API_TOKEN=$(cat keyfile)`) and one pair of surrounding single or double quotes are trimmed, and the rest of the value is used as-is. A value that is blank after trimming counts as unset, so the extension falls back to the saved login key from `/soccer:login`, warns once at session start that the blank value was ignored, and `/soccer:status` reports the saved login — or `not configured. Run /soccer:setup.` when no key is stored. The key value itself is never printed.

`PI_SOCCER_REFRESH_MIN` sets the club-mode widget refresh interval in whole minutes and is bounded to `1`–`1440`. Unset means the default 6-hour cadence. `0`, negatives, fractions, non-numeric text and anything above `1440` are ignored: the extension keeps the 6-hour default, warns once at session start, and names `PI_SOCCER_REFRESH_MIN` in that warning. World Cup mode keeps its own matchday cadence (`WORLD_CUP_REFRESH_MS`, 10 minutes) and does not read this variable.

A shorter interval only re-renders the cached snapshot. After a successful sync the API stays quiet for 6 hours (`SNAPSHOT_TTL_MS`) unless `/soccer:sync` forces one, so lowering the interval changes how often the widget is redrawn, not how often football-data.org is called. An attempt that fails before writing a new snapshot releases its lock (`SYNC_LOCK_MS`, 5 minutes) immediately, so the next tick retries instead of waiting out the lock.

Default league search scope:

| Code | League |
|------|--------|
| PL | Premier League |
| PD | La Liga |
| SA | Serie A |
| BL1 | Bundesliga |
| FL1 | Ligue 1 |
| DED | Eredivisie |
| PPL | Primeira Liga |

`PI_SOCCER_LEAGUES` overrides that scope with a comma-separated list of codes. Accepted codes are the seven above plus `WC` (World Cup). Unknown codes are dropped without querying the API: the extension warns once at session start, naming `PI_SOCCER_LEAGUES`, the rejected codes, and the codes actually in use. When every supplied code is unknown (or the value is empty), the default leagues above are used.

## Commands

Only colon-form commands are supported:

```text
/soccer:setup                 guided API key + favorite team setup
/soccer:login                 enter and store API key via Pi UI
/soccer:status                show API key status without exposing it
/soccer:logout                remove stored API key
/soccer:sync                  force refresh cached data
/soccer:search <name>         search teams by name (name required)
/soccer:add [name]            add a team to the watchlist (omit name to pick in UI)
/soccer:favorite [name]       set favorite team (omit name to pick in UI)
/soccer:list                  show watchlist
/soccer:remove [name]         remove a watchlist team (omit name to pick in UI)
/soccer:worldcup              open World Cup menu or first-run country setup
```

From a non-interactive host (RPC/headless, no dialog-capable UI) every `/soccer:*` command warns `Soccer commands require an interactive Pi session.` and returns without reading or writing configuration.

## World Cup mode

Run `/soccer:worldcup` to open the menu:

- Follow my country
- Today's matches — WC matches for the current local date
- Group table — followed-country group table
- Match detail — followed-country match facts/events outside the widget
- Top scorers — when football-data.org supports them, otherwise `not available`
- Settings — switch default widget between club mode and World Cup mode

First-run country selection order:

1. Existing saved World Cup config
2. `PI_SOCCER_COUNTRY`
3. Locale/timezone guess
4. Manual country search/select

Guessed countries require confirmation before saving. IP geolocation is not used.

World Cup uses football-data.org `WC` endpoints. `WC` is not part of the normal club league search/discovery list.

## Widget behavior

Club mode shows the favorite when both a recent result and upcoming match exist. When favorite data is thin, the widget can fall back to another watchlist team or a cached discovery team. Sync runs at most every 6 hours unless `/soccer:sync` is used; the widget itself redraws every 6 hours by default, or every `PI_SOCCER_REFRESH_MIN` minutes when that variable holds a valid value. Overlapping sync attempts coalesce, and an attempt that fails releases its lock so the next scheduled tick retries instead of waiting.

World Cup widget mode is opt-in when a club watchlist already exists, and automatic when no club favorite exists. It stays compact: followed-country score/next kickoff, goal scorers when available, group rank, notable red-card/penalty/shootout context, today's top matches when the followed country is inactive, and a cache/sync hint. Matchday refresh uses a shorter ~10 minute cadence and does not claim second-by-second live precision.

## Optional Widget Host provider

When `pi-widget-host` is active, Soccer participates through `pi-widget-core` only; it does not import or require Host directly. The provider id is `pi-soccer-widget`.

Provider entries contain the same rendered lines as the standalone widget plus metadata for Host policy:

- `tags`: always `sports`, plus `matchday` for active/near-term followed matches or `idle` otherwise
- `priority`: tuned for a sports glance provider
- `ttlMs`: aligned with Soccer's cache freshness (6 hours for club mode, 60 minutes or 10 minutes for World Cup matchday state)
- `updatedAt`: derived from the normalized snapshot/cache timestamp
- `mode`: `club` or `worldcup`

While Host presence is active, Soccer clears its own top-level widget so Host can own the display. If Host presence later disappears, the latest Soccer lines are rendered standalone again without rerunning a command.

## Local files

The extension stores lightweight local state under `~/.pi/agent/`:

- `pi-soccer-widget-auth.json` — stored API key from `/soccer:login`
- `pi-soccer-widget-config.json` — favorite team, watchlist and World Cup followed-country state
- `pi-soccer-widget-teams-cache.json` — cached league team rosters used by `/soccer:search`, refetched after 7 days
- `pi-soccer-widget-snapshots.json` — 6-hour cached match/standing snapshots
- `soccer-team.json` — legacy config, read-only fallback
- `soccer-teams-cache.json` — legacy teams cache, read-only fallback

`pi-soccer-widget-auth.json` contains secret material and is local-only. Do not commit it, paste it into issues, or include it in logs. Use `/soccer:logout` to remove the stored key.

World Cup followed country state lives in optional `worldCup` fields inside `pi-soccer-widget-config.json` and remains backward-compatible with existing club/watchlist config.

The two legacy files exist for older installs. They are only ever read as fallbacks and are no longer written:

- `soccer-team.json` is read when `pi-soccer-widget-config.json` is missing or unreadable, and its content is migrated into that file. The legacy file itself is left untouched.
- `soccer-teams-cache.json` is read when `pi-soccer-widget-teams-cache.json` is missing or unreadable. The current cache file wins when both exist.

Both can be deleted once the current files are in place. Deleting `soccer-teams-cache.json` only drops cached team search results, which the next search fetches again.

## Package management

```bash
pi list
pi update npm:pi-soccer-widget
pi remove npm:pi-soccer-widget
```

After installing or updating, run `/reload` in Pi or start a new session so `/soccer:*` commands register.
