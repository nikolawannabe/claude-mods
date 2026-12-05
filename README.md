# Case's Claude Code mods

Themes for the Claude desktop app, kept as a plugin marketplace named `case-mods`.

## What the seasons theme shows you

The `seasons` theme is a pixel-art farm behind your chat. Four things in it tell you how you are doing:

| Look at | It shows | How it changes |
|---|---|---|
| **The season** | how full the context window is | spring, summer, fall, winter |
| **The sun or moon** | how much of the weekly limit is used | rises on the left, is highest at half used, sets on the right |
| **The hot air balloon** | how much of the week has gone by | floats left to right over the far hills until the weekly reset |
| **The cat** | how much of the five-hour limit is used | stands, sits with a twitching tail, looks tired, sleeps |

### The season: context window

| Context window full | Season |
|---|---|
| under 25% | spring |
| 25% to just under 50% | summer |
| 50% to just under 75% | fall |
| 75% and up | winter |

### The sun or moon: weekly limit

It moves from left to right across the sky as the weekly limit is used up. Light mode shows a sun, and dark
mode turns it pale like a moon. Winter always has a moon.

### The hot air balloon: time until the weekly reset

![A tiny rainbow hot air balloon](pictures/balloon.png)

It starts on the left after the weekly reset and reaches the right at the next one, between the same two
points where the sun or moon rises and sets. When the balloon is lined up with the sun or moon, you are
using the weekly limit at the same pace as the week is going by. If the sun or moon is ahead of the balloon, you are using the
weekly limit faster than the week is going by. The balloon floats in front of the sun or moon when they
meet. It is left out when Claude has not said when the week resets.

### The cat: five-hour limit

| Five-hour limit used | What the cat does | Picture |
|---|---|---|
| under 25% | stands | ![An orange cat standing, tail up](pictures/cat-standing.png) |
| 25% to just under 50% | sits with a twitching tail | ![An orange cat sitting, its tail flicked out](pictures/cat-twitching.png) |
| 50% to just under 75% | sits with its tail curled, looking tired | ![A heavy-eyed orange cat sitting, its tail curled round its feet](pictures/cat-tired.png) |
| 75% and up | sleeps flat on the ground | ![An orange cat asleep on the grass](pictures/cat-asleep.png) |

When the five-hour limit resets, the cat stands up again within about 10 minutes, even if you haven't sent a message.

## The mods

| Mod | What it does |
|---|---|
| `seasons/` | **The usual one to install.** A pixel-art farm backdrop with gentle motion. The season, app colors and message panels follow how full the context window is. The sun or moon follows the weekly usage limit. The balloon follows the time until the weekly reset. The cat follows the five-hour usage limit. |
| `seasons-still/` | **For anyone who needs no motion.** The same farm, colors and four indicators as still pictures. |
| `seasons-clear/` | A moving variant with no sky, hills or field grass. The empty space shows the theme's own color, not the desktop. |

Install only one of the three. Each sets the theme, so they would fight over it.

In `seasons-still`, nothing is animated, and no pop-up message appears when the season changes. The picture
still changes at once, with no animation of its own, when the season, the sun or moon, the balloon or the
cat needs to change. The cat's second pose sits up without twitching its tail.

## Pictures

These show the `seasons` backdrop by itself, without a chat on top. Light mode is day and dark mode is
night. The sun or moon moves from left to right as the weekly limit is used up; the percentage is how
much was used in each picture. The balloon is halfway through the week in all of them. In the app, the scene moves.

| Season | Light mode | Dark mode |
|---|---|---|
| **Spring**<br>20% used | ![Spring by day: pink blossom trees, chicks, butterflies and an orange cat, with a smiling sun](pictures/spring-day.png) | ![Spring by night: pink blossom trees, chicks, butterflies and an orange cat, with a moon-like sun](pictures/spring-night.png) |
| **Summer**<br>40% used | ![Summer by day: sunflowers, hens, a red-roofed farmhouse and an orange cat, with a smiling sun](pictures/summer-day.png) | ![Summer by night: sunflowers, hens, a red-roofed farmhouse and an orange cat, with a moon-like sun](pictures/summer-night.png) |
| **Fall**<br>60% used | ![Fall by day: pumpkins, a scarecrow, orange trees and an orange cat, with a smiling sun](pictures/fall-day.png) | ![Fall by night: pumpkins, a scarecrow, orange trees and an orange cat, with a moon-like sun](pictures/fall-night.png) |
| **Winter**<br>80% used | ![Winter by day: snowy pines, snowmen, a farmhouse and an orange cat, with a sleepy moon](pictures/winter-day.png) | ![Winter by night: snowy pines, snowmen, a farmhouse and an orange cat, with a sleepy moon](pictures/winter-night.png) |

## Install

A mod is code that runs inside Claude Code, so look through it before installing it.
You can run the steps below yourself, or ask Claude to read this file and follow them.

### For Claude: install the theme on this computer

The person you are working with wants the `seasons` theme, or `seasons-still` if they asked for no motion. If
they want no motion, put `seasons-still` in place of `seasons` in the commands and checks below. Work through these steps in order.
If a step fails, stop and show them the error.

1. **Check the place.** Installing was tested on Linux with Claude Code 2.1.312 and 2.1.330; other
   versions and systems are untested. The backdrop draws in the Claude desktop and mobile apps, not in a plain terminal.

   ```bash
   claude --version
   ```

2. **Look for another theme.** In the list, look for other mods that set a theme, including
   the other mods here. If there is one, ask before turning it off.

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

In these commands, put the name of the mod you installed in place of `seasons`.

1. Get the new files.

   ```bash
   git -C ~/src/claude-mods pull
   ```

2. Remove the theme and install it again. On one computer, the old version kept showing after
   a pull until this was done.

   ```bash
   claude plugin uninstall seasons@case-mods
   ```

   ```bash
   claude plugin install seasons@case-mods --scope user
   ```

3. Open a new session.

The version number may not change between updates, so it does not show whether you have the newest files.

## Switch to the version with no motion

Remove one before installing the other, then open a new session.

```bash
claude plugin uninstall seasons@case-mods
```

```bash
claude plugin marketplace update case-mods
```

```bash
claude plugin install seasons-still@case-mods --scope user
```

## Remove it

Put the name of the mod you installed in place of `seasons`.

```bash
claude plugin uninstall seasons@case-mods
```

## Change it

| File in `seasons/hooks/` | What it holds |
|---|---|
| `register.tsx` | When seasons change, and when the sun, moon, balloon and cat change. `IS_DEMO_MODE` makes seasons change fast for a demo; it is off. |
| `palettes.ts` | Each season's colors, for light and dark mode. |
| `scenes.ts` | The pixel art and its animation. |
| `style.ts` | The message panels. |
| `make-colors.js`, `make-colors.d.ts` | Copied from Anthropic's plugin-authoring skill. Do not edit. |
| `seasons.test.ts` | The checks. |

Each scene must stay under 131,072 characters. Summer is close to that (about 129,500 with
the twitching cat and balloon on 2026-12-02). Backdrops cannot hold picture files, only vector shapes.

`seasons-still` has its own copy of these files. It takes the animation out in `withoutMotion()` in its
`scenes.ts`. A change to `seasons` must be made there too.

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
