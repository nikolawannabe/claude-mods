/**
 * register.tsx: the Seasons mod's hooks.
 *
 * As the context window fills, the session moves through the seasons:
 * spring (under 25% full), summer (25 to 50%), fall (50 to 75%) and
 * winter (75% and up). Each season sets the app's theme colors (menus,
 * sidebar and panels), an animated backdrop scene to match, and pixel-art
 * panels for the messages (style.ts). After compaction the window empties
 * and spring comes back.
 *
 * The sun (or moon) crosses the sky over the week: it rises at the left
 * horizon when the weekly usage limit is fresh, is overhead at half used,
 * and sets at the right horizon as the week's limit runs out. When the
 * weekly window resets, it rises again.
 *
 * The cat follows the five-hour usage limit: it stands while under 25% is
 * used, sits with a twitching tail from 25%, sits looking tired with its tail
 * curled from 50%, and is flat asleep from 75%.
 *
 * A tiny hot air balloon over the far hills shows how much of the week has gone by: it is at
 * the left after a weekly reset and at the right at the next one. It is left
 * out while the reset time is not known. When a weekly reset passes, the next
 * week starts at once: the balloon goes back to the left and the sun or moon
 * to the left horizon, until Claude reports new figures. In the same way, when
 * the five-hour limit resets, the cat stands up again at once.
 *
 * Loaded by the engine through hooks/hooks.json; nothing to run by hand.
 * Checks: `claude plugin validate <mod folder>` and `claude plugin test <mod folder>`.
 */
import type { EngineInterface, Register, SessionRateLimit, ThemeSetArgs } from 'claude-code'

import { SEASONS, SEASON_COLORS, SEASON_COLOR_PROBLEMS, type Season } from './palettes.js'
import { CAT_POSE_DESCRIPTIONS, SEASON_DESCRIPTIONS, catPoseForPercent, sceneFor, balloonStepFor, type CatPose } from './scenes.js'
import { PIXEL_PANEL_STYLE } from './style.js'

/** This mod's name, as plugin.json gives it; the backdrop hook answers only for its own scene. */
const PLUGIN_NAME = 'seasons'

/** How many percent of the context window each season lasts. */
const PERCENT_PER_SEASON = 25

/**
 * Demo mode, for watching the seasons change quickly: each season lasts
 * DEMO_PERCENT_PER_SEASON percent and the year wraps around (winter goes
 * back to spring) instead of staying in winter. Set IS_DEMO_MODE to false
 * to go back to the normal quarters.
 */
const IS_DEMO_MODE = false
const DEMO_PERCENT_PER_SEASON = 1

/** The short line shown when a new season arrives. */
const SEASON_ARRIVALS: Record<Season, string> = {
  spring: 'Spring is here: a fresh start 🌸',
  summer: 'Summer has arrived ☀️',
  fall: 'The leaves are turning 🍂',
  winter: 'Winter has settled in ❄️ (context is getting full)',
}

/** Which season a context fill (0 to 100 percent, or unknown) falls in. */
export function seasonForPercent(percent: number | undefined): Season {
  if (percent === undefined) {
    return 'spring'
  }
  const seasonIndex = Math.floor(percent / PERCENT_PER_SEASON)
  return SEASONS[Math.min(Math.max(seasonIndex, 0), SEASONS.length - 1)] ?? 'winter'
}

/** Demo mode's season: one season per DEMO_PERCENT_PER_SEASON percent, wrapping round the year. */
export function demoSeasonForPercent(percent: number | undefined): Season {
  if (percent === undefined) {
    return 'spring'
  }
  const seasonIndex = Math.floor(percent / DEMO_PERCENT_PER_SEASON) % SEASONS.length
  return SEASONS[seasonIndex] ?? 'spring'
}

/** The season the hooks show: demo mode's when it is on, the normal quarters otherwise. */
function activeSeasonForPercent(percent: number | undefined): Season {
  return IS_DEMO_MODE ? demoSeasonForPercent(percent) : seasonForPercent(percent)
}

/** The whole look for a season: its colors, its animated scene, and pixel-panel messages. */
function lookFor(season: Season): ThemeSetArgs {
  return { colors: SEASON_COLORS[season], backdrop: { scene: season }, style: PIXEL_PANEL_STYLE }
}

/** The look without the message style, for an app build that refuses `style`. */
function plainLookFor(season: Season): ThemeSetArgs {
  return { colors: SEASON_COLORS[season], backdrop: { scene: season } }
}

/** The rate-limit window that measures the week's usage. */
const WEEKLY_WINDOW_KIND = 'seven_day'

/** The share of the weekly limit used, in whole percent, or undefined before the first reading. */
export function weeklyPercentFrom(rateLimits: readonly SessionRateLimit[]): number | undefined {
  const weeklyWindow = rateLimits.find(window => window.kind === WEEKLY_WINDOW_KIND)
  return weeklyWindow === undefined ? undefined : Math.round(weeklyWindow.percentUsed)
}

/** The length of the weekly window, and how often to check whether the balloon or cat should change, in milliseconds. */
const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const CLOCK_CHECK_MS = 10 * 60 * 1000

/** When a rate-limit window resets, in milliseconds, or undefined when that is not known. */
function resetFrom(rateLimits: readonly SessionRateLimit[], kind: string): number | undefined {
  const resetsAt = rateLimits.find(window => window.kind === kind)?.resetsAt
  const resetMs = resetsAt === undefined ? NaN : Date.parse(resetsAt)
  return Number.isNaN(resetMs) ? undefined : resetMs
}

/** When the weekly window resets, in milliseconds, or undefined when that is not known. */
export function weeklyResetFrom(rateLimits: readonly SessionRateLimit[]): number | undefined {
  return resetFrom(rateLimits, WEEKLY_WINDOW_KIND)
}

/** When the five-hour window resets, in milliseconds, or undefined when that is not known. */
export function fiveHourResetFrom(rateLimits: readonly SessionRateLimit[]): number | undefined {
  return resetFrom(rateLimits, FIVE_HOUR_WINDOW_KIND)
}

/** The balloon's step at a moment, for a weekly reset time. */
export function balloonStepAt(nowMs: number, resetMs: number | undefined): number | undefined {
  return resetMs === undefined ? undefined : balloonStepFor(1 - (resetMs - nowMs) / WEEK_MS)
}

/** The last weekly and five-hour reset times heard, and the step the balloon is drawn at; all start over when the mod reloads. */
let weeklyResetMs: number | undefined
let fiveHourResetMs: number | undefined
let shownBalloonStep: number | undefined

/** The timer that checks on the balloon and the cat, so that a second session.start replaces it. */
let clockTimer: { cancel: () => void } | undefined

/** A reset time moved on by whole weeks until it is after now; unchanged while it is still ahead. */
export function nextWeeklyResetAfter(resetMs: number, nowMs: number): number {
  if (resetMs > nowMs) {
    return resetMs
  }
  const weeksPassed = Math.floor((nowMs - resetMs) / WEEK_MS) + 1
  return resetMs + weeksPassed * WEEK_MS
}

/**
 * Brings the balloon and the cat up to date with the clock. If the weekly
 * reset has passed, it starts the next week: the reset moves on a week, and
 * the weekly usage counts as none until Claude reports new figures. If the
 * five-hour reset has passed, the cat stands up: that window counts as unused
 * until the next figures. Says whether anything changed.
 */
async function catchUpWithClock($: EngineInterface): Promise<boolean> {
  const nowMs = await $.clock.now()
  let hasChanged = false
  if (fiveHourResetMs !== undefined && fiveHourResetMs <= nowMs) {
    // A five-hour window starts again only with new use, so there is no next reset to move on to.
    fiveHourResetMs = undefined
    hasChanged = shownCatPose !== 'standing'
    shownCatPose = 'standing'
  }
  if (weeklyResetMs !== undefined && weeklyResetMs <= nowMs) {
    weeklyResetMs = nextWeeklyResetAfter(weeklyResetMs, nowMs)
    hasChanged = hasChanged || shownWeeklyPercent !== 0
    shownWeeklyPercent = 0
  }
  const step = balloonStepAt(nowMs, weeklyResetMs)
  hasChanged = hasChanged || step !== shownBalloonStep
  shownBalloonStep = step
  return hasChanged
}

/** The rate-limit window that measures the last five hours' usage. */
const FIVE_HOUR_WINDOW_KIND = 'five_hour'

/** The cat's pose for the current five-hour usage. */
export function catPoseFrom(rateLimits: readonly SessionRateLimit[]): CatPose {
  return catPoseForPercent(rateLimits.find(window => window.kind === FIVE_HOUR_WINDOW_KIND)?.percentUsed)
}

/** The pose the cat is drawn in; starts over when the mod reloads, and session.start sets it again. */
let shownCatPose: CatPose = 'standing'

/** The weekly percent the sun or moon is drawn at; starts over when the mod reloads. */
let shownWeeklyPercent: number | undefined

/** The season currently shown; starts over when the mod reloads, and session.start sets it again. */
let shownSeason: Season | undefined

/** Sets the season's look, unless it is already showing. Says whether it changed. */
async function showSeason($: EngineInterface, season: Season): Promise<boolean> {
  if (season === shownSeason) {
    return false
  }
  const paintBlocker = SEASON_COLOR_PROBLEMS[season].find(line => line.startsWith("Desktop won't paint"))
  if (paintBlocker !== undefined) {
    $.ui.log(`seasons (${season}): ${paintBlocker}`)
  }
  try {
    const result = await setLookWithFallback($, season)
    shownSeason = season
    if (!result.isDrawn) {
      $.ui.log(`seasons: theme not drawn here (${result.reason})`)
    }
    return true
  } catch (error) {
    $.ui.log(`seasons: could not set the ${season} theme: ${String(error)}`)
    return false
  }
}

/**
 * Sets the season's whole look; if the app refuses the message style (an
 * older build, or a value out of range), logs why and sets it without one.
 */
async function setLookWithFallback($: EngineInterface, season: Season) {
  try {
    return await $.theme.set(lookFor(season))
  } catch (styleError) {
    $.ui.log(`seasons: message style refused, using colors and scene alone: ${String(styleError)}`)
    return await $.theme.set(plainLookFor(season))
  }
}

export const register: Register = on => {
  // At start (and after each reload), show the season for the window as it is now.
  on('session.start', async ($, e, next) => {
    const usage = await $.session.usage()
    shownWeeklyPercent = weeklyPercentFrom(usage.rateLimits)
    shownCatPose = catPoseFrom(usage.rateLimits)
    weeklyResetMs = weeklyResetFrom(usage.rateLimits)
    fiveHourResetMs = fiveHourResetFrom(usage.rateLimits)
    // A reading from before a reset that has since passed is put right here.
    await catchUpWithClock($)
    // Time passes even when nobody is chatting, so keep checking on the balloon and the cat.
    clockTimer?.cancel()
    clockTimer = $.clock.every(CLOCK_CHECK_MS, async () => {
      if (await catchUpWithClock($)) {
        $.ui.invalidate('ui.render')
      }
    })
    await showSeason($, activeSeasonForPercent(usage.context.percent))
    return next(e)
  })

  // After each turn the engine measures the window; move on when the season changes.
  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('context')) {
      const season = activeSeasonForPercent(e.context.percent)
      const hasChanged = await showSeason($, season)
      if (hasChanged) {
        $.ui.toast(SEASON_ARRIVALS[season])
      }
    }
    // When the weekly usage moves a whole point, move the sun or moon along its arc; when the five-hour usage calls for it, change the cat's pose;
    // when the reset time is heard, put the balloon in its place.
    if (e.changed.includes('rateLimits')) {
      const weeklyPercent = weeklyPercentFrom(e.rateLimits)
      const catPose = catPoseFrom(e.rateLimits)
      const hasFiguresChanged = weeklyPercent !== shownWeeklyPercent || catPose !== shownCatPose
      shownWeeklyPercent = weeklyPercent
      shownCatPose = catPose
      weeklyResetMs = weeklyResetFrom(e.rateLimits) ?? weeklyResetMs
      fiveHourResetMs = fiveHourResetFrom(e.rateLimits)
      const hasCaughtUp = await catchUpWithClock($)
      if (hasFiguresChanged || hasCaughtUp) {
        $.ui.invalidate('ui.render')
      }
    }
    return next(e)
  })

  // Draw the season's scene behind the conversation in the desktop and mobile apps.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    if (e.props.plugin !== PLUGIN_NAME) {
      return next(e)
    }
    const season = (SEASONS as readonly string[]).includes(e.props.scene) ? (e.props.scene as Season) : 'spring'
    const { Svg } = $.ui.resolve(e)
    const description = `${SEASON_DESCRIPTIONS[season]}. ${CAT_POSE_DESCRIPTIONS[shownCatPose]}`
    return <Svg source={sceneFor(season, shownWeeklyPercent, shownCatPose, shownBalloonStep)} alt={description} isInteractive />
  })
}
