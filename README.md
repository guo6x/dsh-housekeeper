# 🧹 dsh-housekeeper — Environment Housekeeper

[中文说明](README.zh.md) · [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) plugin

Keep your agent's hands clean: **toolchain inventory, two-step cache cleanup, and machine rules (AGENTS.md) editing** — all inside the DSH Web GUI settings. Zero runtime dependencies, one command install.

- 📋 **Toolchain inventory** — auto-detects node/pnpm/git/gh/ffmpeg/Edge/Chrome locations and versions
- 🗑️ **Honest cache cleanup** — scans the `.tmp` and cache directories agents leave behind: size / file count / mtime, 4000-file truncation markers, 30-day-untouched highlighting, click-to-expand content preview; create a plan, then confirm deletion
- 🛡️ **Whitelist protection** — only project `.tmp` dirs and cache-root children are deletable; `..` escapes, symlink escapes, and system paths are rejected, with a realpath re-check before every delete
- 📝 **Machine rules editor with a safety net** — read/write `~/.dsh/AGENTS.md` (the global rules every agent session loads), **auto-backup of the previous version on every save**, one-click restore, live on save
- 🌍 **Configurable** — scan roots default per platform (Windows: `D:\github` / `D:\environment\cache`), editable in the panel, overridable via env vars
- 🤖 **Agent tools** — `housekeeper_report` (inventory + disk report), `housekeeper_plan` (review only), and `housekeeper_clean` (executes a single-use token)

## Install

```sh
# Install from GitHub — this is the supported release channel.
dsh plugin --profile web add github:guo6x/dsh-housekeeper

# From a local checkout while developing the plugin:
# dsh plugin --profile web add .
```

Restart `dsh web`, then **Settings → Plugins → 环境管家**.

Requirements: DSH web profile, Node ≥ 22.

## See it work in 60 seconds

1. Open **Settings → Plugins → 环境管家**.
2. Inspect the detected toolchain and cache candidates; click a row to preview its contents.
3. Select only the scratch directories you recognize, then choose **Generate cleanup plan**. Nothing is deleted yet.
4. Read the approved and rejected paths, then use the one-time confirmation button if the plan is correct.

The same reviewed flow is available to an agent: ask for a `housekeeper_report`, review the `housekeeper_plan`, and only then allow the returned token to reach `housekeeper_clean`.

## Security model

- All routes accept loopback clients only (403 otherwise)
- **Cleanup whitelist** — a path is deletable only when ALL hold:
  - under `<projects-root>\<repo>\ .tmp\`, or a direct child of `<cache-root>\`
  - normalized path stays inside the whitelist root (no `..`)
  - `realpath` still lands inside the whitelist root (no symlink escapes)
  - the whitelist roots and repo dirs themselves are never deletable
- **Two-step confirmation** — a cleanup plan exists only in memory; its confirmation token expires after five minutes, is single-use, and every path is checked against the whitelist and `realpath` again immediately before deletion
- The rules endpoint reads/writes `$DSH_HOME/AGENTS.md` only; the path is fixed
- No telemetry, no external network calls

## How it works

```
GUI settings ──fetch──▶ /housekeeper/state|clean/plan→clean|rules (loopback) ──▶ host plugin
                          ├─ probe: candidate paths + PATH lookup + versions
                          ├─ scan: rule-driven walk with sizes (4000-file cap)
                          ├─ clean: whitelist + realpath → plan → single-use confirmation → re-check, then rm
                          └─ rules: read/write $DSH_HOME/AGENTS.md (64KB cap)
```

## Develop

```sh
pnpm install
pnpm test              # build, safety regression suite, and release-package check
```

MIT licensed. Issues and ideas welcome.
