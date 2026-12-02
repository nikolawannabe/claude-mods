# Case's Claude Code mods

Themes for the Claude desktop app, kept as a plugin marketplace named `case-mods`.

| Mod | What it does |
|---|---|
| `seasons/` | **The one to install.** A pixel-art farm backdrop. The season, app colors and message panels follow how full the context window is. The sun or moon follows the weekly usage limit. |
| `seasons-clear/` | A variant with no sky, hills or field grass. The empty space shows the theme's own color, not the desktop. |

Install only one of the two. Both set the theme, so they would fight over it.

## Install

A mod is code that runs inside Claude Code, so look through it before installing it.
You can run the steps below yourself, or ask Claude to read this file and follow them.

### For Claude: install the theme on this computer

The person you are working with wants the `seasons` theme. Work through these steps in order.
If a step fails, stop and show them the error.

1. **Check the place.** Installing was tested on Linux with Claude Code 2.1.312 and 2.1.330; other
   versions and systems are untested. The backdrop draws in the Claude desktop and mobile apps, not in a plain terminal.

   ```bash
   claude --version
   ```

2. **Look for another theme.** In the list, look for other mods that set a theme, including
   `seasons-clear`. If there is one, ask before turning it off.

   ```bash
   claude plugin list
   ```

3. **Get the files.** Skip this if `~/src/claude-mods` is already there.

   ```bash
   git clone https://github.com/nikolawannabe/claude-mods.git ~/src/claude-mods
   ```

4. **Install.** The first command tells Claude where the mods are. The second installs the theme.

   ```bash
   claude plugin marketplace add ~/src/claude-mods
   ```

   ```bash
   claude plugin install seasons@case-mods --scope user
   ```

5. **Check.** The list should show `seasons@case-mods` as enabled. Also check that
   `~/.claude/settings.json` is still valid JSON, because installing changes that file.

   ```bash
   claude plugin list
   ```

   ```bash
   python3 -m json.tool ~/.claude/settings.json > /dev/null && echo "settings file is fine"
   ```

6. **Ask the person to open a new session** (or run `/reload-plugins`). A farm should appear behind the
   chat. A session that is under a quarter full shows spring.

Do not commit, push or edit the mod's files unless asked.

## Get a newer version

Claude reads the mod straight from the cloned folder. Pull, then open a new session or run
`/reload-plugins`.

```bash
git -C ~/src/claude-mods pull
```

## Remove it

```bash
claude plugin uninstall seasons@case-mods
```

## Change it

| File in `seasons/hooks/` | What it holds |
|---|---|
| `register.tsx` | When seasons change, and the sun and moon. `IS_DEMO_MODE` makes seasons change fast for a demo; it is off. |
| `palettes.ts` | Each season's colors, for light and dark mode. |
| `scenes.ts` | The pixel art and its animation. |
| `style.ts` | The message panels. |
| `make-colors.js`, `make-colors.d.ts` | Copied from Anthropic's plugin-authoring skill. Do not edit. |
| `seasons.test.ts` | The checks. |

| How full the context is | Season |
|---|---|
| under 25% | spring |
| 25% to just under 50% | summer |
| 50% to just under 75% | fall |
| 75% and up | winter |

Each scene must stay under 131,072 characters. Summer is close to that (about 126,000 on
2026-11-28). Backdrops cannot hold picture files, only vector shapes.

After a change, run both checks:

```bash
claude plugin validate ~/src/claude-mods/seasons
```

```bash
claude plugin test ~/src/claude-mods/seasons
```

If an older `claude` command rejects the `Backdrop` component, run the checks with the engine the
desktop app uses instead.

## License

MIT, in [LICENSE](LICENSE). It does not cover `make-colors.js` and `make-colors.d.ts` in each
mod's `hooks/` folder: those are Anthropic's, copied unchanged from the plugin-authoring skill.
