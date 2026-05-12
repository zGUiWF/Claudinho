# Claudinho

Always-visible Windows widget that shows your **Claude Code** usage in real time.

Reads usage data locally from `~/.claude/projects/**/*.jsonl` via [`ccusage`](https://github.com/ryoppippi/ccusage). No accounts, no telemetry, nothing leaves your machine.

![screenshot](docs/screenshot.png)

## Features

- **Always visible** — anchors to a corner of your screen, never blocks anything, never steals focus
- 5-hour rolling window (current Claude Code billing block) + 7-day overview
- Auto-refresh every 60 seconds
- Optional emoji mascot that reacts to your usage level (💤 → 🔎 → 🤖 → ⚠️ → ☕)
- Right-click the widget for: position, mascot toggle, start with Windows, refresh, quit

## Requirements

- Windows 10 or 11
- [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and used at least once (so there's data in `~/.claude/projects/`)

## Install

Grab the latest `.exe` from the [Releases page](../../releases) and run it. NSIS installer.

## Run from source

```bash
git clone https://github.com/zGUiWF/claudinho.git
cd claudinho
npm install
npm run dev
```

## Build the installer locally

```bash
npm run dist
```

Output goes to `release/`.

## License

MIT
