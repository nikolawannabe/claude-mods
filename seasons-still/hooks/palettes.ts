/**
 * palettes.ts: the app colors for each season, in light and dark mode,
 * matched to that season's backdrop scene.
 *
 * Light mode is parchment tinted toward the scene's daytime horizon (blossom
 * pink, butter yellow, peach, ice blue); dark mode is the scene's night sky
 * (indigo, navy, plum, midnight). The accent and the "pro" color come from
 * the scene's main things: grass and blossom in spring, sky and sunflower in
 * summer, pumpkin and the scarecrow's shirt in fall, pine and frost in winter.
 * The same surfaces color the menus, sidebar and panels.
 *
 * Each season is built with makeColors (copied unchanged from the
 * plugin-authoring skill), which turns a few anchor colors into the full
 * design-system theme; the four message colors, which makeColors does not
 * take, are added after it. register.tsx sends one of these with
 * $.theme.set when the season changes.
 */
import type { ThemeColors } from 'claude-code'

import { makeColors } from './make-colors.js'

/** The four seasons, in the order the context window walks through them. */
export const SEASONS = ['spring', 'summer', 'fall', 'winter'] as const
export type Season = (typeof SEASONS)[number]

/** Role colors shared by every season, so red still means danger and green success. */
const SHARED_ROLES = {
  danger: '#b3392f',
  success: '#4e7d3a',
  warning: '#a86f14',
}

/** One mode's colors for the message boxes: Claude's and the person's, background and words. */
type MessageColors = { assistantBackground: string; assistantText: string; userBackground: string; userText: string }

/** A season's colors made by makeColors, with its message colors added for each mode. */
function withMessageColors(
  made: { theme: ThemeColors; problems: string[] },
  light: MessageColors,
  dark: MessageColors,
): { theme: ThemeColors; problems: string[] } {
  const inputsFor = (colors: MessageColors) => ({
    'bg-assistant-message': colors.assistantBackground as `#${string}`,
    'text-assistant-message': colors.assistantText as `#${string}`,
    'bg-user-message': colors.userBackground as `#${string}`,
    'text-user-message': colors.userText as `#${string}`,
  })
  const theme: ThemeColors = {
    ...made.theme,
    inputs: {
      light: { ...made.theme.inputs.light, ...inputsFor(light) },
      dark: { ...made.theme.inputs.dark, ...inputsFor(dark) },
    },
  }
  return { theme, problems: made.problems }
}

/** Blossom-pink parchment by day, a violet spring night by dark; grass-green accent, blossom-pink highlights. */
const springColors = withMessageColors(
  makeColors({
    label: 'Seasons: spring',
    roles: { ...SHARED_ROLES, accent: '#4f9a3a', pro: '#d0588a' },
    light: {
      gray: {
        anchors: {
          'surface-0': '#f6e9ec',
          'surface-1': '#f9eff1',
          'surface-2': '#fdf7f8',
          'text-primary': '#2e2330',
          'text-secondary': '#57475a',
          'text-muted': '#6e5d70',
        },
      },
    },
    dark: {
      gray: {
        anchors: {
          'surface-0': '#1c1a30',
          'surface-1': '#232039',
          'surface-2': '#2a2742',
          'surface-3': '#2e2a47',
          'text-primary': '#f1eaf6',
          'text-secondary': '#cfc4da',
          'text-muted': '#a99fba',
        },
      },
    },
  }),
  { assistantBackground: '#fffaf2', assistantText: '#2e2330', userBackground: '#fbe1ea', userText: '#2e2330' },
  { assistantBackground: '#262340', assistantText: '#f1eaf6', userBackground: '#3a2846', userText: '#f1eaf6' },
)

/** Butter-yellow parchment by day, a navy firefly night by dark; sky-blue accent, sunflower-orange highlights. */
const summerColors = withMessageColors(
  makeColors({
    label: 'Seasons: summer',
    roles: { ...SHARED_ROLES, accent: '#2389c4', pro: '#d9822b' },
    light: {
      gray: {
        anchors: {
          'surface-0': '#f5edd2',
          'surface-1': '#f8f2df',
          'surface-2': '#fcf8ed',
          'text-primary': '#2a2416',
          'text-secondary': '#554a33',
          'text-muted': '#6b5f45',
        },
      },
    },
    dark: {
      gray: {
        anchors: {
          'surface-0': '#121831',
          'surface-1': '#18203b',
          'surface-2': '#1f2745',
          'surface-3': '#232c4b',
          'text-primary': '#eef1f8',
          'text-secondary': '#c7cfe0',
          'text-muted': '#a1abc2',
        },
      },
    },
  }),
  { assistantBackground: '#fffbee', assistantText: '#2a2416', userBackground: '#e2f1fa', userText: '#2a2416' },
  { assistantBackground: '#1c2442', assistantText: '#eef1f8', userBackground: '#3a3324', userText: '#eef1f8' },
)

/** Peach parchment by day, a plum autumn evening by dark; pumpkin-orange accent, scarecrow-blue highlights. */
const fallColors = withMessageColors(
  makeColors({
    label: 'Seasons: fall',
    roles: { ...SHARED_ROLES, accent: '#c25e1f', pro: '#4f6fae' },
    light: {
      gray: {
        anchors: {
          'surface-0': '#f4e4d0',
          'surface-1': '#f8ecdd',
          'surface-2': '#fcf5ec',
          'text-primary': '#2d2118',
          'text-secondary': '#57463a',
          'text-muted': '#6e5a4b',
        },
      },
    },
    dark: {
      gray: {
        anchors: {
          'surface-0': '#1e1621',
          'surface-1': '#261c29',
          'surface-2': '#2e2331',
          'surface-3': '#322636',
          'text-primary': '#f4e8de',
          'text-secondary': '#d6c4b6',
          'text-muted': '#b09c8c',
        },
      },
    },
  }),
  { assistantBackground: '#fff8ec', assistantText: '#2d2118', userBackground: '#fbe0c4', userText: '#2d2118' },
  { assistantBackground: '#2a2030', assistantText: '#f4e8de', userBackground: '#3b2a24', userText: '#f4e8de' },
)

/** Ice-blue parchment by day, a midnight-blue winter night by dark; pine-green accent, frost-blue highlights. */
const winterColors = withMessageColors(
  makeColors({
    label: 'Seasons: winter',
    roles: { ...SHARED_ROLES, accent: '#2f7d5e', pro: '#3a6ea5' },
    light: {
      gray: {
        anchors: {
          'surface-0': '#e5edf5',
          'surface-1': '#edf3f9',
          'surface-2': '#f6f9fc',
          'text-primary': '#1b2430',
          'text-secondary': '#424e5c',
          'text-muted': '#586577',
        },
      },
    },
    dark: {
      gray: {
        anchors: {
          'surface-0': '#0f1428',
          'surface-1': '#151b31',
          'surface-2': '#1b223a',
          'surface-3': '#1f2640',
          'text-primary': '#e9eff8',
          'text-secondary': '#c4cfdf',
          'text-muted': '#9eabbf',
        },
      },
    },
  }),
  { assistantBackground: '#fbfdff', assistantText: '#1b2430', userBackground: '#dff0e8', userText: '#1b2430' },
  { assistantBackground: '#18203a', assistantText: '#e9eff8', userBackground: '#1d2c34', userText: '#e9eff8' },
)

/** The finished theme colors for each season. */
export const SEASON_COLORS: Record<Season, ThemeColors> = {
  spring: springColors.theme,
  summer: summerColors.theme,
  fall: fallColors.theme,
  winter: winterColors.theme,
}

/** Contrast problems makeColors found, per season, for checking while building. */
export const SEASON_COLOR_PROBLEMS: Record<Season, string[]> = {
  spring: springColors.problems,
  summer: summerColors.problems,
  fall: fallColors.problems,
  winter: winterColors.problems,
}
