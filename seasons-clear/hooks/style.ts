/**
 * style.ts: how the conversation's own rows look under the Seasons mod.
 *
 * Messages and tool rows become little pixel-art panels, like the dialog
 * boxes of a cozy farming game: a frame with stepped corners, a solid middle
 * in the message color and a hard pixel shadow. Every color here is a palette
 * name (such as `bg-assistant-message` or `fill-accent`), so the same style
 * follows each season's colors from palettes.ts in light and dark mode.
 *
 * register.tsx sends PIXEL_PANEL_STYLE with each season's look.
 */
import type { ThemeStyle, ThemeStyleColor } from 'claude-code'

/**
 * The panel drawing's own grid, in art pixels, and how big it is drawn: two
 * points per art pixel, so the frame and its corner steps read as chunky pixels.
 */
const PANEL_GRID = 24
const POINTS_PER_ART_PIXEL = 2

/** How many art pixels from each edge belong to the corners, which draw once while the edges stretch. */
const PANEL_CORNER_PIXELS = 6

/**
 * The panel's shapes, in art pixels on the 24-by-24 grid:
 * the frame (a square with corners cut in two steps), the middle inside it,
 * and a one-pixel shade along the inside of the bottom edge.
 */
const PANEL_FRAME_PATH = 'M4 0H20V2H22V4H24V20H22V22H20V24H4V22H2V20H0V4H2V2H4Z'
const PANEL_MIDDLE_PATH = 'M4 2H20V3H21V4H22V20H21V21H20V22H4V21H3V20H2V4H3V3H4Z'
const PANEL_SHADE_PATH = 'M4 21H20V22H4Z'

/** A hard, unblurred shadow one art pixel down and right, as a game sprite casts. */
const PIXEL_SHADOW = { x: POINTS_PER_ART_PIXEL, y: POINTS_PER_ART_PIXEL, blur: 0, color: '#00000033' as ThemeStyleColor }

/** A pixel-art panel fill: its frame color, its middle color, and the scale it is drawn at. */
function pixelPanel(frameColor: ThemeStyleColor, middleColor: ThemeStyleColor, pointsPerArtPixel: number) {
  const drawnSize = PANEL_GRID * pointsPerArtPixel
  return {
    vector: {
      viewBox: PANEL_GRID,
      size: [drawnSize, drawnSize] as const,
      slice: PANEL_CORNER_PIXELS,
      paths: [
        { d: PANEL_FRAME_PATH, color: frameColor },
        { d: PANEL_MIDDLE_PATH, color: middleColor },
        { d: PANEL_SHADE_PATH, color: 'border' as ThemeStyleColor },
      ],
    },
  }
}

/** Room between a panel's frame and its words, in points. */
const MESSAGE_PADDING_X = 18
const MESSAGE_PADDING_Y = 14
const TOOL_PADDING_X = 10
const TOOL_PADDING_Y = 5

/** The tool rows are smaller panels: one and a half points per art pixel. */
const TOOL_POINTS_PER_ART_PIXEL = 1.5

/** The message and tool-row look every season shares. */
export const PIXEL_PANEL_STYLE: ThemeStyle = {
  Heading: { fontFamily: ['mono'], fontWeight: 'bold' },
  AssistantMessage: {
    color: 'text-assistant-message',
    backgroundColor: 'bg-assistant-message',
    fill: pixelPanel('border-stronger', 'bg-assistant-message', POINTS_PER_ART_PIXEL),
    shadow: PIXEL_SHADOW,
    paddingX: MESSAGE_PADDING_X,
    paddingY: MESSAGE_PADDING_Y,
  },
  UserMessage: {
    color: 'text-user-message',
    backgroundColor: 'bg-user-message',
    fill: pixelPanel('fill-accent', 'bg-user-message', POINTS_PER_ART_PIXEL),
    shadow: PIXEL_SHADOW,
    paddingX: MESSAGE_PADDING_X,
    paddingY: MESSAGE_PADDING_Y,
  },
  ToolUse: {
    color: 'text-secondary',
    fontFamily: ['mono'],
    backgroundColor: 'surface-1',
    fill: pixelPanel('border-strong', 'surface-1', TOOL_POINTS_PER_ART_PIXEL),
    paddingX: TOOL_PADDING_X,
    paddingY: TOOL_PADDING_Y,
  },
}
