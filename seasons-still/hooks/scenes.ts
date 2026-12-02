/**
 * scenes.ts: the still backdrop for each season, drawn as cozy pixel art.
 *
 * Seasons Still: the same scenes as the Seasons mod with no motion. The drawing
 * code is kept the same as in Seasons, animation and all, so the two are easy to
 * compare; sceneFor() then takes every animation out (withoutMotion()). Comments
 * below about things moving describe Seasons.
 *
 * Every picture here is a "sprite": a small grid written out as text, one
 * character per pixel. A '.' is an empty pixel; every other character names a
 * color through the sprite's palette (a character-to-CSS-class map), so one
 * sprite can be recolored per season (the same tree blossoms in spring and
 * turns orange in fall).
 *
 * Sprites are drawn at twice the detail of their grids. refineSprite() splits
 * each grid pixel into four finer ones, rounds off stair-step corners
 * (the Scale2x rule), then adds a dark outline, a light edge on the top and
 * left, a shaded edge on the bottom and right, and a glint in each eye ('e').
 * The sky has twice the color bands, the ground has three hills with lit
 * crests and grass tufts, every season has twice the scenery and particles,
 * and each stepped animation has twice the frames.
 *
 * Pixel runs are drawn as short line strokes (one path per color), which keeps
 * each scene well under the engine's size limit for a backdrop.
 *
 * The scene is pure vector with its animation in its own <style>, so the
 * desktop app can draw it behind the conversation. Scenery sits at the edges
 * and the bottom, leaving the middle quiet for the words. Each moving part
 * has a resting place in the plain markup, so with Reduce Motion on the scene
 * still looks finished. Dark mode (prefers-color-scheme: dark) turns each
 * scene into its night version.
 *
 * The sun or moon is not part of the fixed scene: sceneFor() places it on an
 * arc across the sky by the share of the week's usage limit used. The cat is
 * not fixed either: its pose follows the five-hour usage limit. A tiny wagon
 * rolls over the far hills as time passes toward the weekly reset.
 */
import type { Season } from './palettes.js'

/** The drawing's own coordinate box. It fills any window by cropping (slice), anchored to the bottom so the ground always shows and a wide window loses sky instead. */
const VIEW_WIDTH = 1600
const VIEW_HEIGHT = 1000

/** The size of one pixel of a sprite's text grid, in drawing units. */
const PIXEL = 8

/** How many finer pixels each grid pixel is split into, along each side. */
const DETAIL_FACTOR = 2

/** The size of one fine pixel, in drawing units: the smallest dot anything is drawn with. */
const FINE_PIXEL = PIXEL / DETAIL_FACTOR

/** How far a falling particle travels above and below its resting place, in drawing units. */
const FALL_TRAVEL = 1150

/** Where the ground starts: the far hills, the middle hills and the near field. */
const FAR_HILL_BASE_Y = 690
const MID_HILL_BASE_Y = 750
const NEAR_FIELD_BASE_Y = 800

/** Where sprites standing in the field put their feet. */
const FIELD_FEET_Y = 904

// ---------------------------------------------------------------------------
// Sprites. Each is a list of rows of equal width; '.' is an empty pixel and
// 'e' is an eye, which gets a glint when refined.
// ---------------------------------------------------------------------------

/** A smiling sun (by night, a pale moon-like sun): s body, S shine, o rim, e eyes, k smile, p rosy cheeks. */
const SUN_SPRITE = [
  '.....oooooo.....',
  '...ooSssssSoo...',
  '..oSssssssssSo..',
  '.oSssssssssssSo.',
  '.osssssssssssso.',
  'oSssssssssssssSo',
  'osssessssssessso',
  'osssksssssskssso',
  'osppssssssssppso',
  'osssssksskssssso',
  'osssssskksssssso',
  '.osssssssssssso.',
  '.oSssssssssssSo.',
  '..oSssssssssSo..',
  '...ooSssssSoo...',
  '.....oooooo.....',
]

/** A sleepy full moon: m body, M craters, o rim, k closed eyes and smile, p cheeks. */
const MOON_SPRITE = [
  '....oooooo....',
  '..oommmmMmoo..',
  '.ommMMmmmmmmo.',
  '.ommMMmmmmmmo.',
  'ommmmmmmmmMMmo',
  'omkkmmmmmkkmmo',
  'ommmmmmmmmmmmo',
  'ompmmmmmmmmpmo',
  'ommmmmkkmmmmmo',
  'oMMmmmmmmmmmmo',
  '.oMmmmmmmmmmo.',
  '.ommmmmmmMMmo.',
  '..oommmmmmoo..',
  '....oooooo....',
]

/** A puffy cloud: c body, C shaded underside. */
const CLOUD_SPRITE = [
  '......cccc..........',
  '....cccccccc..ccc...',
  '..ccccccccccccccccc.',
  '.ccccccccccccccccccc',
  'cccccccccccccccccccc',
  'CCCCCCCCCCCCCCCCCCCC',
  '.CCCCCCCCCCCCCCCCCC.',
]

/** A round leafy tree: L leaves, d leaf shade, h leaf highlight, f fruit or flowers, t trunk, T trunk shade. */
const TREE_SPRITE = [
  '.......LLLLLL.......',
  '....LLLLhhLLLLLL....',
  '...LLLhhhLLfLLLLL...',
  '..LLLLhhLLLLLLdLLL..',
  '.LLfLLLLLLLLLLLdLLL.',
  '.LLhLLLLLLLfLLLLdLL.',
  'LLhhLLLLLLLLLLLLLdLL',
  'LLLLLLLfLhLLLLLLLdLL',
  'LLLLLLLLhhLLLLfLddLL',
  '.LLfLLLLLLLLLLLLdLL.',
  '.LLLdLLLLLLLLLLddLL.',
  '..LLLddLLLfLLLdddL..',
  '...LLLdddLLLdddLL...',
  '....LLLddddddLLL....',
  '......LLLttLLL......',
  '........tTt.........',
  '........tTt.........',
  '........tTt.........',
  '.......ttTtt........',
  '......tt.T.tt.......',
]

/** A snowy pine: g needles, G needle shade, s snow, t trunk. */
const PINE_SPRITE = [
  '.......s.......',
  '......sgs......',
  '.....ssggs.....',
  '.....gggGg.....',
  '....ssggggs....',
  '....ggGggGg....',
  '...sssgggggs...',
  '...gggGggGgg...',
  '..sssgggggggs..',
  '..ggGgggGgggg..',
  '.sssggggggggGs.',
  '.gggGgggGgggggg',
  'sssggggggggGggs',
  'gggGgggggGggggg',
  '......ttt......',
  '......ttt......',
]

/** A little farmhouse: r roof, R roof edge, c chimney, w wall, W wall shade, y window, D door, k doorknob. */
const HOUSE_SPRITE = [
  '..................cc......',
  '..................cc......',
  '.......rrrrrrrrrrrcc......',
  '......rrrrrrrrrrrrrr......',
  '.....RRRRRRRRRRRRRRRR.....',
  '....rrrrrrrrrrrrrrrrrr....',
  '...rrrrrrrrrrrrrrrrrrrr...',
  '..RRRRRRRRRRRRRRRRRRRRRR..',
  '.rrrrrrrrrrrrrrrrrrrrrrrr.',
  'RRRRRRRRRRRRRRRRRRRRRRRRRR',
  '..wwwwwwwwwwwwwwwwwwwwww..',
  '..wWwwwwwwwwwwwwwwwwwwWw..',
  '..wwyyyywwwwwwwwDDDDwwww..',
  '..wwyyyywwwwwwwwDDDDwwww..',
  '..wwyyyywwwwwwwwDDkDwwww..',
  '..wwwwwwwwwwwwwwDDDDwwww..',
  '..WWWWWWWWWWWWWWDDDDWWWW..',
]

/** The farmhouse's window again, laid over it at the same spot so it alone can flicker like a hearth: y light, Y glint. */
const HOUSE_WINDOW_SPRITE = [
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '....yYyy..................',
  '....yyyy..................',
  '....yyyy..................',
  '..........................',
  '..........................',
]

/** One fence section: f rail and post, F post shade. */
const FENCE_SPRITE = [
  'ff....ff',
  'ffffffff',
  'ff....ff',
  'ffffffff',
  'ff....ff',
  'FF....FF',
]

/** A snowman with a scarf: w snow, W snow shadow, e coal eyes, k coal buttons, n carrot nose, h hat, s scarf. */
const SNOWMAN_SPRITE = [
  '...hhhh...',
  '...hhhh...',
  '..hhhhhh..',
  '..wwwwwW..',
  '.wwewwewW.',
  '.wwwwnnnW.',
  '..wwwwwW..',
  '.ssssssss.',
  '.wsswwwwW.',
  'wwwwkwwwwW',
  'wwwwwwwwwW',
  'wwwwkwwwwW',
  '.wwwwwwwW.',
  '..WWWWWW..',
]

/** A baby chick: y fluff, e eye, b beak and feet. */
const CHICK_SPRITE = [
  '..yyy..',
  '.yyeyb.',
  '.yyyyy.',
  'yyyyyy.',
  '.yyyy..',
  '..b.b..',
]

/** A hen: w feathers, r comb, e eye, b beak and feet. */
const HEN_SPRITE = [
  '...rr.....',
  '..wwww....',
  '..wewwb...',
  '..wwww....',
  'w.wwwwww..',
  'wwwwwwwww.',
  '.wwwwwwww.',
  '..wwwwww..',
  '...b..b...',
]

/** A scarecrow: h straw hat, f sack face, e button eyes, k stitched mouth, c shirt, y straw hands, t pole. */
const SCARECROW_SPRITE = [
  '.....hhh.....',
  '....hhhhh....',
  '..hhhhhhhhh..',
  '....fffff....',
  '....fefef....',
  '....fffff....',
  '....fkkkf....',
  '.tttcccccttt.',
  'ytttcccccttty',
  '...ccccccc...',
  '...ccccccc...',
  '....ccccc....',
  '......t......',
  '......t......',
  '......t......',
  '......t......',
]

/** A butterfly: w wings, k body. */
const BUTTERFLY_SPRITE = ['ww.ww', 'wwkww', '.wkw.']

/**
 * The tabby cat's sprites, one set per pose. In all of them:
 * o fur, O tabby stripes, w cream muzzle, chest and paws, p pink ears, nose and cheeks,
 * e eyes, k mouth or shut eyes, c collar (or, in winter, scarf), b bell.
 */

/** Sitting up and alert, facing out. The tail is drawn apart (CAT_TAIL_REST_SPRITE), so it can twitch. */
const CAT_SITTING_SPRITE = [
  '.o.......o..',
  '.oo.....oo..',
  '.opo...opo..',
  'oooOoOoOooo.',
  'ooeoooooeoo.',
  'opoowpwoopo.',
  'ooookwkoooo.',
  '.ooooooooo..',
  '..cccbccc...',
  '.oowwwwwoo..',
  'ooOwwwwwOoo.',
  'ooOwwwwwOoo.',
  'oooowwwoooo.',
  'oooowwwooooo',
  '.ooowwowooo.',
]

/** The sitting cat's tail, at rest and flicked out. Both start behind the cat's right hip. */
const CAT_TAIL_REST_SPRITE = [
  '....oO',
  '....oo',
  '...oo.',
  '..oo..',
  'oooo..',
  'ooo...',
]
const CAT_TAIL_FLICK_SPRITE = [
  '......',
  '......',
  '....oO',
  '..oooo',
  'oooo..',
  'ooo...',
]

/**
 * Slouched and tired. Its tail (CAT_TAIL_CURLED_SPRITE) and heavy eyes
 * (CAT_HEAVY_EYES_FINE_SPRITE) are drawn over it.
 */
const CAT_TIRED_SPRITE = [
  '.o.......o....',
  '.oo.....oo....',
  '.opo...opo....',
  'oooOoOoOooo...',
  'ooooooooooo...',
  'opoowpwoopo...',
  'ooookwkoooo...',
  '.ooooooooo....',
  '.occcbcccoo...',
  'ooOwwwwwOooo..',
  'oooowwwoooooo.',
  'oooowwwoooooo.',
  'oooowwwoooooo.',
  '.oowwowwoooo..',
]

/** The tired cat's tail, curled from its right hip round the front of its feet. */
const CAT_TAIL_CURLED_SPRITE = [
  '..........oo',
  '.........ooo',
  'OOooooooooo.',
  '.OOooooooo..',
]
/** How far right of the tired cat's left edge its curled tail starts, in art pixels. */
const CAT_TAIL_CURLED_LEFT_PIXELS = 2

/** The tired cat's half-shut eyes, on the fine grid: a stripe-colored lid over a drooping dark slit, once for each eye. */
const CAT_HEAVY_EYES_FINE_SPRITE = [
  'OOOO........OOOO',
  'kkkk........kkkk',
  '.kk..........kk.',
]
/** Where the heavy eyes' top-left corner goes on the tired sprite, in fine pixels. */
const CAT_HEAVY_EYES_FINE_LEFT = 3
const CAT_HEAVY_EYES_FINE_TOP = 8

/** Flat on the ground asleep, head on the left and tail trailing out on the right. Its shut eyes are drawn over it. */
const CAT_ASLEEP_SPRITE = [
  '.o.......o............',
  '.oo.....oo............',
  '.opo...opo.oOooOo.....',
  'oooOoOoOooooOooOooo...',
  'oooooooooooooooOoooo..',
  'opoowpwoopocooooooooo.',
  'ooookwkoooocwoooooooo.',
  '.wwooooooowwwwwoooooOO',
]

/** The sleeping cat's shut eyes, on the fine grid: a small downward curve for each. */
const CAT_SHUT_EYES_FINE_SPRITE = [
  'k..k........k..k',
  '.kk..........kk.',
]
/** Where the shut eyes' top-left corner goes on the sleeping sprite, in fine pixels. */
const CAT_SHUT_EYES_FINE_LEFT = 3
const CAT_SHUT_EYES_FINE_TOP = 8

/** Standing and alert, nearly face-on, tail up on the right. Its far hind leg is stripe-colored and a little shorter. */
const CAT_STANDING_SPRITE = [
  '.o.......o......',
  '.oo.....oo....oo',
  '.opo...opo...oo.',
  'oooOoOoOooo..oo.',
  'ooeoooooeoo..oo.',
  'opoowpwoopo..oo.',
  'ooookwkoooo.ooo.',
  '.oooooooooOoOoo.',
  '..cccbcccooOooo.',
  '..owwwwwooooooo.',
  '..owwwwwooooooo.',
  '..oowwwooooooo..',
  '..ooo.ooo.OOoo..',
  '..ooo.ooo.OOoo..',
  '..www.www...ww..',
]

/** A tiny covered wagon facing right, without its wheels: w cloth, W cloth folds, b boards, B board shade. */
const WAGON_SPRITE = [
  '..wwwwwwwww...',
  '.wwWwwwWwwww..',
  '.wwWwwwWwwwww.',
  '.wwWwwwWwwwww.',
  '.wwWwwwWwwww..',
  '.bbbbbbbbbbb..',
  '.bBbbbBbbbBbbb',
  '.bbbbbbbbbbb..',
]

/** A wagon wheel on the fine grid, in its two turns: t rim, s spokes, H hub. */
const WAGON_WHEEL_UPRIGHT_FINE_SPRITE = [
  '..ttttt..',
  '.tt.s.tt.',
  'tt..s..tt',
  't...s...t',
  'tsssHssst',
  't...s...t',
  'tt..s..tt',
  '.tt.s.tt.',
  '..ttttt..',
]
const WAGON_WHEEL_TURNED_FINE_SPRITE = [
  '..ttttt..',
  '.tt...tt.',
  'tts...stt',
  't..s.s..t',
  't...H...t',
  't..s.s..t',
  'tts...stt',
  '.tt...tt.',
  '..ttttt..',
]

/** A sunflower: y petals, c seed center, g stem and leaves. */
const SUNFLOWER_SPRITE = [
  '.yyy.',
  'yycyy',
  'ycccy',
  'yycyy',
  '.yyy.',
  '..g..',
  '.gg..',
  '..g..',
  '..gg.',
  '..g..',
  '..g..',
]

/** A young crop sprout: g leaves, G stem. */
const SPROUT_SPRITE = ['g...g', '.g.g.', '..G..', '..G..']

/** A pumpkin: o skin, O rib shade, g stem. */
const PUMPKIN_SPRITE = [
  '....g....',
  '...gg....',
  '.ooOooOo.',
  'oooOooOoo',
  'oooOooOoo',
  'oooOooOoo',
  '.ooOooOo.',
]

/** A spotted mushroom: r cap, w spots, s stalk. */
const MUSHROOM_SPRITE = ['.rrr.', 'rwrwr', 'rrrrr', '.sss.', '.sss.']

/** A twinkly star for the night sky, and the big snowflake's shape. */
const STAR_SPRITE = ['.s.', 'sss', '.s.']

// The sprites below are drawn on the fine grid as they are, without refining:
// they are already as small as a dot can be.

/** A falling blossom petal: p petal, P petal shade. */
const PETAL_FINE_SPRITE = ['.pp', 'ppP', 'pP.']

/** A falling leaf with its vein: l leaf, L vein. */
const LEAF_FINE_SPRITE = ['..ll', '.lLl', 'lLl.', 'l...']

/** A firefly (or, by day, a pollen mote): g glow, G bright middle. */
const FIREFLY_FINE_SPRITE = ['.g.', 'gGg', '.g.']

/** A tuft of grass in the field. */
const GRASS_TUFT_FINE_SPRITE = ['.t...t.', '.t.t.t.', 't.tt.t.']

/** Every sprite by name, so the tests can check that each one's rows are the same width. */
export const SPRITES: Record<string, string[]> = {
  SUN_SPRITE, MOON_SPRITE, CLOUD_SPRITE, TREE_SPRITE, PINE_SPRITE, HOUSE_SPRITE, HOUSE_WINDOW_SPRITE,
  FENCE_SPRITE, SNOWMAN_SPRITE, CHICK_SPRITE, HEN_SPRITE, SCARECROW_SPRITE, BUTTERFLY_SPRITE,
  WAGON_SPRITE, WAGON_WHEEL_UPRIGHT_FINE_SPRITE, WAGON_WHEEL_TURNED_FINE_SPRITE,
  CAT_SITTING_SPRITE, CAT_TAIL_REST_SPRITE, CAT_TAIL_FLICK_SPRITE, CAT_TIRED_SPRITE, CAT_TAIL_CURLED_SPRITE,
  CAT_HEAVY_EYES_FINE_SPRITE, CAT_ASLEEP_SPRITE, CAT_SHUT_EYES_FINE_SPRITE, CAT_STANDING_SPRITE,
  SUNFLOWER_SPRITE, SPROUT_SPRITE, PUMPKIN_SPRITE, MUSHROOM_SPRITE, STAR_SPRITE,
  PETAL_FINE_SPRITE, LEAF_FINE_SPRITE, FIREFLY_FINE_SPRITE, GRASS_TUFT_FINE_SPRITE,
}

// ---------------------------------------------------------------------------
// Refining a sprite to twice the detail.
// ---------------------------------------------------------------------------

/** The characters refineSprite() adds to a grid. */
const EMPTY = '.'
const EYE = 'e'
const OUTLINE_MARK = '#'
const GLINT_MARK = '*'
const LIGHT_EDGE_MARK = 'H'
const SHADED_EDGE_MARK = 'S'

/**
 * Doubles a sprite's grid with the Scale2x rule: each pixel becomes four, and
 * where two neighbours of the same color meet at a corner the corner takes
 * their color, so stair-step edges come out rounded instead of blocky.
 * Pixels whose character is in `squareCharacters` (made things such as
 * windows, doors and fence posts) keep their square corners.
 */
export function doubledRows(rows: string[], squareCharacters = ''): string[] {
  const pixelAt = (rowIndex: number, columnIndex: number) => rows[rowIndex]?.[columnIndex] ?? EMPTY
  const doubled: string[] = []
  rows.forEach((row, rowIndex) => {
    let upperRow = ''
    let lowerRow = ''
    for (let columnIndex = 0; columnIndex < row.length; columnIndex++) {
      const center = pixelAt(rowIndex, columnIndex)
      const above = pixelAt(rowIndex - 1, columnIndex)
      const below = pixelAt(rowIndex + 1, columnIndex)
      const left = pixelAt(rowIndex, columnIndex - 1)
      const right = pixelAt(rowIndex, columnIndex + 1)
      if (squareCharacters.includes(center)) {
        upperRow += center + center
        lowerRow += center + center
        continue
      }
      const upperLeft = left === above && left !== below && above !== right ? above : center
      const upperRight = above === right && above !== left && right !== below ? right : center
      const lowerLeft = below === left && below !== right && left !== above ? left : center
      const lowerRight = right === below && right !== above && below !== left ? below : center
      upperRow += upperLeft + upperRight
      lowerRow += lowerLeft + lowerRight
    }
    doubled.push(upperRow, lowerRow)
  })
  return doubled
}

/** What refineSprite() adds on top of doubling. */
type RefineOptions = {
  /** A one-fine-pixel dark line around the whole sprite, for things standing on the ground. */
  hasOutline: boolean
  /** A light edge on the top and left and a shaded edge on the bottom and right, for roundness. */
  hasShading: boolean
  /** Sprite characters whose pixels keep square corners instead of being rounded off. */
  squareCharacters?: string
}

/** Ground sprites get both; sky sprites have no outline; overlays (the hearth window) get neither. */
const GROUND_DETAIL: RefineOptions = { hasOutline: true, hasShading: true }
const SKY_DETAIL: RefineOptions = { hasOutline: false, hasShading: true }
const FLAT_DETAIL: RefineOptions = { hasOutline: false, hasShading: false }

/** A refined sprite: its colored fine grid, the shading laid over it, and how many fine pixels of outline pad each side. */
type RefinedSprite = { colorRows: string[]; shadingRows: string[]; padding: number }

/** Refined sprites already worked out, by sprite and options, since the same ones are drawn many times. */
const refinedSpriteCache = new Map<string[], Map<string, RefinedSprite>>()

/** Whether a fine-grid cell counts as outside the sprite, for outlining and shading. */
function isOutside(character: string | undefined): boolean {
  return character === undefined || character === EMPTY || character === OUTLINE_MARK
}

/** Doubles a sprite and adds its outline, eye glints and shading, as the options ask. */
function refineSprite(rows: string[], options: RefineOptions): RefinedSprite {
  const optionsKey = `${options.hasOutline}/${options.hasShading}/${options.squareCharacters ?? ''}`
  const cached = refinedSpriteCache.get(rows)?.get(optionsKey)
  if (cached !== undefined) {
    return cached
  }

  // Double, then give each eye's top-left fine pixel a glint.
  const doubled = doubledRows(rows, options.squareCharacters).map(row => row.split(''))
  rows.forEach((row, rowIndex) => {
    for (let columnIndex = 0; columnIndex < row.length; columnIndex++) {
      const glintRow = doubled[rowIndex * DETAIL_FACTOR]
      if (row[columnIndex] === EYE && glintRow !== undefined) {
        glintRow[columnIndex * DETAIL_FACTOR] = GLINT_MARK
      }
    }
  })

  // Pad with one empty fine pixel on every side, and outline the sprite in it.
  const padding = options.hasOutline ? 1 : 0
  const paddedWidth = (doubled[0]?.length ?? 0) + 2 * padding
  const emptyRow = () => Array<string>(paddedWidth).fill(EMPTY)
  const padded = [
    ...Array.from({ length: padding }, emptyRow),
    ...doubled.map(row => [...Array<string>(padding).fill(EMPTY), ...row, ...Array<string>(padding).fill(EMPTY)]),
    ...Array.from({ length: padding }, emptyRow),
  ]
  const cellAt = (grid: string[][], rowIndex: number, columnIndex: number) => grid[rowIndex]?.[columnIndex]
  const isFilled = (character: string | undefined) => !isOutside(character)
  const colorGrid = padded.map((row, rowIndex) =>
    row.map((character, columnIndex) => {
      if (!options.hasOutline || character !== EMPTY) {
        return character
      }
      const touchesSprite =
        isFilled(cellAt(padded, rowIndex - 1, columnIndex)) ||
        isFilled(cellAt(padded, rowIndex + 1, columnIndex)) ||
        isFilled(cellAt(padded, rowIndex, columnIndex - 1)) ||
        isFilled(cellAt(padded, rowIndex, columnIndex + 1))
      return touchesSprite ? OUTLINE_MARK : EMPTY
    }),
  )

  // Light the edges facing the top-left and shade the edges facing the bottom-right.
  const shadingGrid = colorGrid.map((row, rowIndex) =>
    row.map((character, columnIndex) => {
      if (!options.hasShading || isOutside(character) || character === GLINT_MARK) {
        return EMPTY
      }
      if (isOutside(cellAt(colorGrid, rowIndex - 1, columnIndex))) return LIGHT_EDGE_MARK
      if (isOutside(cellAt(colorGrid, rowIndex + 1, columnIndex))) return SHADED_EDGE_MARK
      if (isOutside(cellAt(colorGrid, rowIndex, columnIndex - 1))) return LIGHT_EDGE_MARK
      if (isOutside(cellAt(colorGrid, rowIndex, columnIndex + 1))) return SHADED_EDGE_MARK
      return EMPTY
    }),
  )

  const refined = {
    colorRows: colorGrid.map(row => row.join('')),
    shadingRows: shadingGrid.map(row => row.join('')),
    padding,
  }
  const cacheForSprite = refinedSpriteCache.get(rows) ?? new Map<string, RefinedSprite>()
  cacheForSprite.set(optionsKey, refined)
  refinedSpriteCache.set(rows, cacheForSprite)
  return refined
}

// ---------------------------------------------------------------------------
// Drawing helpers.
// ---------------------------------------------------------------------------

/** Maps each sprite character to the CSS class that colors it. */
type SpritePalette = Record<string, string>

/** The colors refineSprite()'s own marks are drawn in. */
const REFINE_MARK_PALETTE: SpritePalette = { [OUTLINE_MARK]: 'outline', [GLINT_MARK]: 'glint' }
const SHADING_PALETTE: SpritePalette = { [LIGHT_EDGE_MARK]: 'light-edge', [SHADED_EDGE_MARK]: 'shaded-edge' }

/** Rounds a coordinate to hundredths, so sums of fractional pixel sizes print short. */
function roundCoordinate(value: number): number {
  return Math.round(value * 100) / 100
}

/** One grid to draw: its rows, its palette, and where its top-left corner goes. */
type GridPlacement = { grid: string[]; palette: SpritePalette; left: number; top: number }

/**
 * Draws grids as SVG, each with its top-left corner at (left, top) and each
 * cell cellSize across. Each color is one <path> whose runs of same-colored
 * cells are short horizontal strokes one cell thick, written with relative
 * moves to stay small; grids drawn together share their paths. A character
 * missing from the palette is left empty.
 */
function gridPathsTogether(placements: GridPlacement[], cellSize: number): string {
  const pathDataByClass: Record<string, string> = {}
  const penByClass: Record<string, { x: number; y: number }> = {}
  for (const { grid, palette, left, top } of placements) {
    addGridRuns(grid, palette, left, top, cellSize, pathDataByClass, penByClass)
  }
  const strokeWidth = roundCoordinate(cellSize)
  return Object.entries(pathDataByClass)
    .map(([className, pathData]) => `<path class="s-${className}" stroke-width="${strokeWidth}" d="${pathData}"/>`)
    .join('')
}

/** Draws one grid the way gridPathsTogether() draws several. */
function gridPaths(grid: string[], palette: SpritePalette, left: number, top: number, cellSize: number): string {
  return gridPathsTogether([{ grid, palette, left, top }], cellSize)
}

/** Adds one grid's runs to the path data of each color, moving each color's pen along. */
function addGridRuns(
  grid: string[],
  palette: SpritePalette,
  left: number,
  top: number,
  cellSize: number,
  pathDataByClass: Record<string, string>,
  penByClass: Record<string, { x: number; y: number }>,
): void {
  grid.forEach((row, rowIndex) => {
    let columnIndex = 0
    while (columnIndex < row.length) {
      const character = row[columnIndex] ?? EMPTY
      let runLength = 1
      while (row[columnIndex + runLength] === character) {
        runLength++
      }
      const className = palette[character]
      if (className !== undefined) {
        const startX = roundCoordinate(left + columnIndex * cellSize)
        const middleY = roundCoordinate(top + (rowIndex + 0.5) * cellSize)
        const runWidth = roundCoordinate(runLength * cellSize)
        const pen = penByClass[className]
        const move =
          pen === undefined
            ? `M${startX} ${middleY}`
            : `m${roundCoordinate(startX - pen.x)} ${roundCoordinate(middleY - pen.y)}`
        pathDataByClass[className] = (pathDataByClass[className] ?? '') + `${move}h${runWidth}`
        penByClass[className] = { x: roundCoordinate(startX + runWidth), y: middleY }
      }
      columnIndex += runLength
    }
  })
}

/**
 * Draws a sprite at twice its grid's detail. The grid's top-left corner goes
 * at (left, top), so the sprite covers the same area it would unrefined, and
 * its outline sits just outside it; `scale` multiplies the pixel size.
 */
function pixelSprite(
  rows: string[],
  palette: SpritePalette,
  left: number,
  top: number,
  scale = 1,
  options: RefineOptions = GROUND_DETAIL,
): string {
  const refined = refineSprite(rows, options)
  const cellSize = FINE_PIXEL * scale
  const originX = left - refined.padding * cellSize
  const originY = top - refined.padding * cellSize
  return (
    gridPaths(refined.colorRows, { ...palette, ...REFINE_MARK_PALETTE }, originX, originY, cellSize) +
    gridPaths(refined.shadingRows, SHADING_PALETTE, originX, originY, cellSize)
  )
}

/** A sprite's size in drawing units at a scale, without its outline: its widest row and its row count. */
function spriteSize(rows: string[], scale = 1): { width: number; height: number } {
  const widestRow = Math.max(...rows.map(row => row.length))
  return { width: widestRow * PIXEL * scale, height: rows.length * PIXEL * scale }
}

/** A sprite placed by the middle of its bottom edge, so it stands on the ground at (centerX, feetY). */
function standing(rows: string[], palette: SpritePalette, centerX: number, feetY: number, scale = 1): string {
  const size = spriteSize(rows, scale)
  return pixelSprite(rows, palette, Math.round(centerX - size.width / 2), feetY - size.height, scale)
}

/** A sprite centered on (centerX, centerY): the origin unless given, for things placed with a transform (the sun, clouds). */
function centered(
  rows: string[],
  palette: SpritePalette,
  scale = 1,
  options: RefineOptions = SKY_DETAIL,
  centerX = 0,
  centerY = 0,
): string {
  const size = spriteSize(rows, scale)
  return pixelSprite(rows, palette, centerX - size.width / 2, centerY - size.height / 2, scale, options)
}

/** Where a fine-grid sprite's top-left corner goes for it to be centered on (centerX, centerY). */
function fineCenteredPlacement(rows: string[], palette: SpritePalette, centerX: number, centerY: number): GridPlacement {
  const widestRow = Math.max(...rows.map(row => row.length))
  return {
    grid: rows,
    palette,
    left: roundCoordinate(centerX - (widestRow * FINE_PIXEL) / 2),
    top: roundCoordinate(centerY - (rows.length * FINE_PIXEL) / 2),
  }
}

/** A fine-grid sprite (already at full detail) centered on (centerX, centerY). */
function fineCentered(rows: string[], palette: SpritePalette, centerX: number, centerY: number): string {
  return gridPathsTogether([fineCenteredPlacement(rows, palette, centerX, centerY)], FINE_PIXEL)
}

/**
 * The looping animations whose durations come from shared classes (such as
 * `fall-31`, a 31-second fall), so each of the many particles names a class
 * instead of spelling out its timing: each one's timing, and the range of
 * whole seconds it is made for.
 */
const TIMED_ANIMATIONS: Record<string, { timing: string; fromSeconds: number; toSeconds: number }> = {
  fall: { timing: 'linear infinite', fromSeconds: 24, toSeconds: 48 },
  sway: { timing: 'steps(12) infinite alternate', fromSeconds: 4, toSeconds: 8 },
  bob: { timing: 'steps(16) infinite alternate', fromSeconds: 7, toSeconds: 13 },
  glow: { timing: 'steps(8) infinite alternate', fromSeconds: 2, toSeconds: 5 },
  twinkle: { timing: 'steps(6) infinite alternate', fromSeconds: 4, toSeconds: 9 },
}

/** The shared class for an animation lasting about `seconds`, rounded to a whole second within its range. */
function timedClass(animationName: string, seconds: number): string {
  const range = TIMED_ANIMATIONS[animationName]
  const wholeSeconds = Math.round(seconds)
  const heldSeconds = range === undefined ? wholeSeconds : Math.min(Math.max(wholeSeconds, range.fromSeconds), range.toSeconds)
  return `${animationName}-${heldSeconds}`
}

/** The CSS for the shared animation classes a drawing uses; the others are left out to keep the scene small. */
function timedAnimationStyle(drawing: string): string {
  let rules = ''
  for (const [animationName, range] of Object.entries(TIMED_ANIMATIONS)) {
    for (let seconds = range.fromSeconds; seconds <= range.toSeconds; seconds++) {
      const className = `${animationName}-${seconds}`
      if (new RegExp(`class="[^"]*\\b${className}\\b`).test(drawing)) {
        rules += `.${className}{animation:${animationName} ${seconds}s ${range.timing}}`
      }
    }
  }
  return rules
}

/** The inline style that starts an element `seconds` into its loop, so neighbours don't move in step. */
function startedAt(seconds: number): string {
  return `style="animation-delay:-${seconds}s"`
}

/** A light and a dark-mode color for one CSS class. */
type ColorPair = [light: string, dark: string]

/**
 * CSS for a set of classes: each colors shapes by fill (`.name`) and sprite
 * strokes by stroke (`.s-name`), in light mode and under the dark-mode query.
 */
function colorStyle(colors: Record<string, ColorPair>): string {
  const rulesFor = (pick: (pair: ColorPair) => string) =>
    Object.entries(colors)
      .map(([className, pair]) => `.${className}{fill:${pick(pair)}}.s-${className}{stroke:${pick(pair)}}`)
      .join('')
  return `${rulesFor(([light]) => light)} @media (prefers-color-scheme: dark) { ${rulesFor(([, dark]) => dark)} }`
}

/** A color between two six-digit hex colors, `share` of the way from the first (0) to the second (1). */
function mixHex(fromColor: string, toColor: string, share: number): string {
  const channel = (color: string, offset: number) => parseInt(color.slice(1 + offset, 3 + offset), 16)
  const mixed = [0, 2, 4].map(offset =>
    Math.round(channel(fromColor, offset) + (channel(toColor, offset) - channel(fromColor, offset)) * share),
  )
  return '#' + mixed.map(value => value.toString(16).padStart(2, '0')).join('')
}

/** How many flat color bands make up the sky, top to horizon: a stepped, retro gradient. */
const SKY_BAND_COUNT = 14
const SKY_BAND_HEIGHT = 56

/** The sky's color classes, from a top and a horizon color in each mode. */
function skyColors(lightTop: string, lightBottom: string, darkTop: string, darkBottom: string): Record<string, ColorPair> {
  const colors: Record<string, ColorPair> = {}
  for (let bandIndex = 0; bandIndex < SKY_BAND_COUNT; bandIndex++) {
    const share = bandIndex / (SKY_BAND_COUNT - 1)
    colors[`sky${bandIndex}`] = [mixHex(lightTop, lightBottom, share), mixHex(darkTop, darkBottom, share)]
  }
  return colors
}

/** The sky as stacked flat bands; the last band runs down behind the hills. */
function skyBands(): string {
  let drawing = ''
  for (let bandIndex = 0; bandIndex < SKY_BAND_COUNT; bandIndex++) {
    const bandTop = bandIndex * SKY_BAND_HEIGHT
    const bandHeight = bandIndex === SKY_BAND_COUNT - 1 ? VIEW_HEIGHT - bandTop : SKY_BAND_HEIGHT
    drawing += `<rect class="sky${bandIndex}" y="${bandTop}" width="${VIEW_WIDTH}" height="${bandHeight}"/>`
  }
  return drawing
}

/** How lit each hill's crest is (a mix toward white), by day and by night. */
const HILL_CREST_LIGHT_SHARE = 0.28
const HILL_CREST_DARK_SHARE = 0.12
/** How much darker than the near field its grass tufts are. */
const GRASS_TUFT_DARK_SHARE = 0.22

/**
 * The ground's color classes from a far-hill and a near-field color in each
 * mode: the middle hills sit halfway between, each hill gets a lit crest,
 * and the field gets darker grass tufts.
 */
function groundColors(farHill: ColorPair, nearField: ColorPair): Record<string, ColorPair> {
  const middleHill: ColorPair = [mixHex(farHill[0], nearField[0], 0.5), mixHex(farHill[1], nearField[1], 0.5)]
  const crest = (pair: ColorPair): ColorPair => [
    mixHex(pair[0], '#ffffff', HILL_CREST_LIGHT_SHARE),
    mixHex(pair[1], '#ffffff', HILL_CREST_DARK_SHARE),
  ]
  return {
    'far-hill': farHill,
    'far-hill-crest': crest(farHill),
    'mid-hill': middleHill,
    'mid-hill-crest': crest(middleHill),
    'near-hill': nearField,
    'near-hill-crest': crest(nearField),
    'grass-tuft': [mixHex(nearField[0], '#000000', GRASS_TUFT_DARK_SHARE), mixHex(nearField[1], '#000000', GRASS_TUFT_DARK_SHARE)],
  }
}

/** How many fine pixels wide each step of a hill is, and how thick its lit crest is. */
const HILL_STEP_FINE_PIXELS = 4
const HILL_CREST_FINE_PIXELS = 2

/** A hill's wave: the height it rolls around, how far it rises and falls, and its length and start (in drawing units). */
type HillWave = { baseY: number; amplitude: number; wavelength: number; phase: number }

const FAR_HILL: HillWave = { baseY: FAR_HILL_BASE_Y, amplitude: 44, wavelength: 700, phase: 120 }
const MID_HILL: HillWave = { baseY: MID_HILL_BASE_Y, amplitude: 26, wavelength: 520, phase: 330 }
const NEAR_HILL: HillWave = { baseY: NEAR_FIELD_BASE_Y, amplitude: 16, wavelength: 1100, phase: 400 }

/** The y of a hill's crest at x. */
function hillTopAt({ baseY, amplitude, wavelength, phase }: HillWave, x: number): number {
  return baseY - amplitude * Math.sin(((x + phase) / wavelength) * 2 * Math.PI)
}

/** A rolling hill drawn in pixel steps, lowered by `drop`, filled down to the bottom. */
function steppedHill(className: string, hill: HillWave, drop: number): string {
  const stepWidth = HILL_STEP_FINE_PIXELS * FINE_PIXEL
  let pathData = `M0 ${VIEW_HEIGHT}`
  for (let stepX = 0; stepX < VIEW_WIDTH; stepX += stepWidth) {
    const snappedY = Math.round((hillTopAt(hill, stepX) + drop) / FINE_PIXEL) * FINE_PIXEL
    pathData += `V${snappedY}H${stepX + stepWidth}`
  }
  pathData += `V${VIEW_HEIGHT}Z`
  return `<path class="${className}" d="${pathData}"/>`
}

/** A hill with a lit crest: the crest color first, then the hill itself a little lower. */
function crestedHill(className: string, hill: HillWave): string {
  return steppedHill(`${className}-crest`, hill, 0) + steppedHill(className, hill, HILL_CREST_FINE_PIXELS * FINE_PIXEL)
}

/**
 * Where the wagon goes in a scene: on the far hills, behind the middle ones.
 * sceneFor() replaces this empty group with the wagon, or with nothing when
 * the weekly reset time is not known.
 */
const WAGON_SLOT = '<g id="wagon-slot"/>'

/** The far hills, the middle hills and the near field every season shares. */
function hills(): string {
  return (
    crestedHill('far-hill', FAR_HILL) +
    WAGON_SLOT +
    crestedHill('mid-hill', MID_HILL) +
    crestedHill('near-hill', NEAR_HILL)
  )
}

/**
 * The fence every season shares, running along the field between two x
 * positions: as many sections as fit, joined into one long sprite so the
 * rails run unbroken and the whole fence is a few paths.
 */
function fence(palette: SpritePalette, fromX: number, toX: number, feetY: number): string {
  const section = spriteSize(FENCE_SPRITE)
  const sectionCount = Math.floor((toX - fromX) / section.width)
  const fenceRows = FENCE_SPRITE.map(row => row.repeat(sectionCount))
  return pixelSprite(fenceRows, palette, fromX, feetY - section.height, 1, { ...GROUND_DETAIL, squareCharacters: 'fF' })
}

/**
 * Scenery pinned to the left or right edge. In a tall, narrow window (a phone)
 * the slice crop shows only the middle of the drawing, so these groups slide
 * inward there and the scenery stays in view.
 */
function leftEdge(drawing: string): string {
  return `<g class="left-edge">${drawing}</g>`
}

function rightEdge(drawing: string): string {
  return `<g class="right-edge">${drawing}</g>`
}

/**
 * A small seeded random generator (mulberry32), so particle positions are
 * the same on every draw.
 */
function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

/** A number between low and high from the generator, rounded to one decimal. */
function between(random: () => number, low: number, high: number): number {
  return Math.round((low + random() * (high - low)) * 10) / 10
}

/** Where the field's grass tufts may grow: below the fence, to the bottom edge. */
const GRASS_TOP_Y = 860
const GRASS_BOTTOM_Y = 992

/** Grass tufts scattered over the near field, all drawn in one path. */
function grassTufts(seed: number, count: number): string {
  const random = seededRandom(seed)
  const placements: GridPlacement[] = []
  for (let tuftIndex = 0; tuftIndex < count; tuftIndex++) {
    const tuftX = Math.round(between(random, 0, VIEW_WIDTH) / FINE_PIXEL) * FINE_PIXEL
    const tuftY = Math.round(between(random, GRASS_TOP_Y, GRASS_BOTTOM_Y) / FINE_PIXEL) * FINE_PIXEL
    placements.push(fineCenteredPlacement(GRASS_TUFT_FINE_SPRITE, { t: 'grass-tuft' }, tuftX, tuftY))
  }
  return gridPathsTogether(placements, FINE_PIXEL)
}

/** The cloud's colors, shared by every season. */
const CLOUD_PALETTE: SpritePalette = { c: 'cloud', C: 'cloud-shade' }

/** Pixel clouds drifting slowly across the sky. */
function clouds(seed: number, count: number): string {
  const random = seededRandom(seed)
  let drawing = ''
  for (let cloudIndex = 0; cloudIndex < count; cloudIndex++) {
    const cloudX = Math.round(between(random, 100, 1500))
    const cloudY = Math.round(between(random, 60, 320))
    const scale = random() < 0.5 ? 1 : 1.5
    const duration = between(random, 220, 320)
    const delay = between(random, 0, duration)
    drawing +=
      `<g class="drift" style="animation-duration:${duration}s;animation-delay:-${delay}s">` +
      `<g transform="translate(${cloudX} ${cloudY})">${centered(CLOUD_SPRITE, CLOUD_PALETTE, scale)}</g></g>`
  }
  return drawing
}

/** Options for a field of falling particles. */
type FallingOptions = {
  seed: number
  count: number
  /** The SVG for one particle drawn at its resting place (restX, restY), given its index. */
  drawParticle: (particleIndex: number, restX: number, restY: number) => string
  minDuration: number
  maxDuration: number
}

/**
 * Particles falling across the whole window. Each one rests at a random
 * spot, falls through it on a long loop, and sways side to side.
 */
function fallingParticles(options: FallingOptions): string {
  const random = seededRandom(options.seed)
  let drawing = ''
  for (let particleIndex = 0; particleIndex < options.count; particleIndex++) {
    const restX = Math.round(between(random, 0, VIEW_WIDTH))
    const restY = Math.round(between(random, 0, VIEW_HEIGHT))
    const fallDuration = between(random, options.minDuration, options.maxDuration)
    const fallDelay = between(random, 0, fallDuration)
    const swayDuration = between(random, 4, 8)
    drawing +=
      `<g class="${timedClass('fall', fallDuration)}" ${startedAt(fallDelay)}>` +
      `<g class="${timedClass('sway', swayDuration)}">${options.drawParticle(particleIndex, restX, restY)}</g></g>`
  }
  return drawing
}

/**
 * A square dot (a small snowflake or a star) of `finePixels` fine pixels a
 * side, centered on (centerX, centerY), with any extra attributes given.
 */
function pixelSquare(className: string, finePixels: number, centerX: number, centerY: number, extraAttributes = ''): string {
  const size = finePixels * FINE_PIXEL
  const attributes = extraAttributes === '' ? '' : ` ${extraAttributes}`
  return `<rect class="${className}"${attributes} x="${centerX - size / 2}" y="${centerY - size / 2}" width="${size}" height="${size}"/>`
}

/** Where stars may shine: down to just above the far hills. */
const STAR_LOWEST_Y = 600

/** Twinkling pixel stars, shown in dark mode alone. */
function stars(seed: number, count: number): string {
  const random = seededRandom(seed)
  let drawing = ''
  for (let starIndex = 0; starIndex < count; starIndex++) {
    const starX = Math.round(between(random, 0, VIEW_WIDTH) / FINE_PIXEL) * FINE_PIXEL
    const starY = Math.round(between(random, 0, STAR_LOWEST_Y) / FINE_PIXEL) * FINE_PIXEL
    const duration = between(random, 4, 9)
    const delay = between(random, 0, duration)
    const twinkleClass = timedClass('twinkle', duration)
    // Big and middle-sized stars are little crosses; most are single dots of two sizes.
    const kind = random()
    if (kind < BIG_STAR_SHARE) {
      drawing += `<g class="${twinkleClass}" ${startedAt(delay)}>${centered(STAR_SPRITE, { s: 'star' }, 1, FLAT_DETAIL, starX, starY)}</g>`
    } else if (kind < CROSS_STAR_SHARE) {
      drawing += `<g class="${twinkleClass}" ${startedAt(delay)}>${fineCentered(STAR_SPRITE, { s: 'star' }, starX, starY)}</g>`
    } else {
      const dotFinePixels = kind < BIG_DOT_STAR_SHARE ? 2 : 1
      drawing += pixelSquare(`star ${twinkleClass}`, dotFinePixels, starX, starY, startedAt(delay))
    }
  }
  return `<g class="stars">${drawing}</g>`
}

/** What share of stars are big crosses, crosses of either size, or dots of two fine pixels or fewer (the rest are one-pixel dots). */
const BIG_STAR_SHARE = 0.15
const CROSS_STAR_SHARE = 0.4
const BIG_DOT_STAR_SHARE = 0.7

/** A critter that hops now and then, in chunky frames like an old game. */
function hopping(drawing: string, duration: number, delay: number): string {
  return `<g class="hop" style="animation-duration:${duration}s;animation-delay:-${delay}s">${drawing}</g>`
}

/** A butterfly fluttering about a spot, its wings beating. */
function butterfly(wingClass: string, centerX: number, centerY: number, bobDuration: number, bobDelay: number): string {
  // The flutter squeezes the wings toward the body, so the body stays at the group's origin.
  return (
    `<g transform="translate(${centerX} ${centerY})"><g class="${timedClass('bob', bobDuration)}" ${startedAt(bobDelay)}>` +
    `<g class="flutter">${centered(BUTTERFLY_SPRITE, { w: wingClass, k: 'eye' }, 1.2, GROUND_DETAIL)}</g></g></g>`
  )
}

/**
 * Where the CSS that places the sun or moon goes in a scene's style.
 * sceneFor() replaces it with the body's spot on its arc for wide and for
 * tall windows.
 */
const SKY_BODY_STYLE_SLOT = '.sky-body-position{}'

/** Animations every scene can use. Durations and delays are set on each element. */
const SHARED_STYLE = `
  @keyframes fall { from { transform: translate(-120px, -${FALL_TRAVEL}px) } to { transform: translate(120px, ${FALL_TRAVEL}px) } }
  @keyframes sway { from { transform: translateX(-40px) } to { transform: translateX(40px) } }
  @keyframes drift { from { transform: translateX(-${VIEW_WIDTH + 400}px) } to { transform: translateX(${VIEW_WIDTH + 400}px) } }
  @keyframes bob { from { transform: translate(-16px, 16px) } to { transform: translate(16px, -16px) } }
  @keyframes glow { from { opacity: 0.2 } to { opacity: 1 } }
  @keyframes rise { from { transform: translate(0, 0); opacity: 0.7 } to { transform: translate(24px, -144px); opacity: 0 } }
  @keyframes hop { 0%, 70%, 100% { transform: translateY(0) } 76%, 84% { transform: translateY(-${PIXEL}px) } 80% { transform: translateY(-${2 * PIXEL}px) } }
  @keyframes twinkle { from { opacity: 0.3 } to { opacity: 1 } }
  @keyframes hearth { from { opacity: 0.75 } to { opacity: 1 } }
  @keyframes rays { from { opacity: 0.45 } to { opacity: 0.9 } }
  @keyframes flutter { from { transform: scaleX(1) } to { transform: scaleX(0.5) } }
  .drift { animation: drift linear infinite }
  .rise { animation: rise steps(12) infinite }
  .hop { animation: hop steps(1) infinite }
  .hearth { animation: hearth 5s steps(6) infinite alternate }
  .rays { animation: rays 6s steps(6) infinite alternate }
  .flutter { animation: flutter 1.6s steps(2) infinite alternate }
  .s-light-edge { stroke: #ffffff; stroke-opacity: 0.3 }
  .s-shaded-edge { stroke: #000000; stroke-opacity: 0.14 }
  .stars { display: none }
  @media (prefers-color-scheme: dark) {
    .stars { display: inline }
    .s-light-edge { stroke-opacity: 0.12 } .s-shaded-edge { stroke-opacity: 0.22 }
  }
  @media (max-aspect-ratio: 3/4) {
    .left-edge { transform: translateX(440px) } .right-edge { transform: translateX(-470px) }
  }
  ${SKY_BODY_STYLE_SLOT}
`

/** Colors every scene shares: outlines, clouds, stars, sun and moon, fences, critters, the farmhouse. */
const SHARED_COLORS: Record<string, ColorPair> = {
  'outline': ['#4a3324', '#120d0a'],
  'glint': ['#ffffff', '#e8e4dc'],
  'cloud': ['#ffffff', '#5a5f86'],
  'cloud-shade': ['#d9e6f2', '#474b70'],
  'star': ['#fff6d6', '#fff6d6'],
  'sun': ['#ffd84a', '#f4ecc8'],
  'sun-shine': ['#fff0a0', '#fffbe8'],
  'sun-rim': ['#f2a541', '#c9bf9c'],
  'sun-ray': ['#ffe58a', '#e6dfc2'],
  'face': ['#6b3d1f', '#5a5246'],
  'cheek': ['#ff9a8a', '#e3a49a'],
  'moon': ['#f6f1dc', '#f6f1dc'],
  'moon-crater': ['#ddd5b5', '#ddd5b5'],
  'moon-rim': ['#c9bf9c', '#c9bf9c'],
  'fence': ['#b07a4a', '#6e4a31'],
  'fence-shade': ['#8a5a34', '#4f3423'],
  'beak': ['#f2994a', '#b8733a'],
  'eye': ['#2b1d14', '#1a120c'],
  'chick': ['#ffe066', '#c9ad4a'],
  'hen': ['#fffaf0', '#b9b4aa'],
  'comb': ['#e04848', '#a33636'],
  'stem': ['#5fa83c', '#3a6a28'],
  'stem-dark': ['#3f7a2a', '#2a4f1c'],
  'trunk': ['#8a5a34', '#4f3423'],
  'trunk-shade': ['#6b4426', '#3a2618'],
  'wall': ['#d9a066', '#7a5a3c'],
  'wall-shade': ['#b07a4a', '#5e4430'],
  'door': ['#8a5a34', '#4a3020'],
  'window': ['#ffe27a', '#ffd25a'],
  'window-glint': ['#fff6c9', '#fff0b0'],
  'chimney': ['#8c8c94', '#4e4e58'],
  'smoke': ['#ffffff', '#9aa0b8'],
  'firefly': ['#fff7b0', '#f5e27a'],
  'firefly-core': ['#ffffff', '#fffbe0'],
  'wagon-fold': ['#e6d3b1', '#9c907b'],
  'cat': ['#f4a259', '#9a6638'],
  'cat-stripe': ['#d97b2e', '#7a4a24'],
  'cat-cream': ['#fff3df', '#bdb2a0'],
  'cat-pink': ['#ff9aa8', '#b56d78'],
  'cat-bell': ['#ffd447', '#b8932e'],
}

const FENCE_PALETTE: SpritePalette = { f: 'fence', F: 'fence-shade' }
const CHICK_PALETTE: SpritePalette = { y: 'chick', e: 'eye', b: 'beak' }
const HEN_PALETTE: SpritePalette = { w: 'hen', r: 'comb', e: 'eye', b: 'beak' }
const SUN_PALETTE: SpritePalette = { s: 'sun', S: 'sun-shine', o: 'sun-rim', e: 'face', k: 'face', p: 'cheek' }
const MOON_PALETTE: SpritePalette = { m: 'moon', M: 'moon-crater', o: 'moon-rim', k: 'face', p: 'cheek' }
const FIREFLY_PALETTE: SpritePalette = { g: 'firefly', G: 'firefly-core' }

/** The farmhouse's palette: the roof is red in summer and snowed over in winter. */
function housePalette(roofClass: string, roofEdgeClass: string): SpritePalette {
  return { r: roofClass, R: roofEdgeClass, c: 'chimney', w: 'wall', W: 'wall-shade', y: 'window', D: 'door', k: 'eye' }
}

/**
 * Where the cat goes in a scene. sceneFor() replaces this empty group with
 * the cat in its current pose.
 */
const CAT_SLOT = '<g id="cat-slot"/>'

/** The collar (or scarf) color class the cat wears in each season. */
const CAT_COLLARS: Record<Season, string> = {
  spring: 'collar-spring',
  summer: 'collar-summer',
  fall: 'collar-fall',
  winter: 'scarf',
}

/** What the cat does as the five-hour usage limit fills, from fresh to nearly used up. */
export const CAT_POSES = ['standing', 'twitching', 'tired', 'asleep'] as const
export type CatPose = (typeof CAT_POSES)[number]

/** How many percent of the five-hour limit each pose lasts. */
const PERCENT_PER_CAT_POSE = 25

/** The cat's pose for the share of the five-hour limit used. With no reading yet, it stands as if the limit were fresh. */
export function catPoseForPercent(fiveHourPercent: number | undefined): CatPose {
  const poseIndex = Math.floor((fiveHourPercent ?? 0) / PERCENT_PER_CAT_POSE)
  return CAT_POSES[Math.min(Math.max(poseIndex, 0), CAT_POSES.length - 1)] ?? 'asleep'
}

/** Where the cat is in every season: near the right edge of the field, in front of the fence, clear of the words in the middle. */
const CAT_SITTING_LEFT_X = 1446
const CAT_LONG_POSE_CENTER_X = 1460
const CAT_FEET_Y = FIELD_FEET_Y + 56

/** The sitting cat's tail: how far right of the cat's left edge and above its feet it starts, in art pixels. */
const CAT_TAIL_LEFT_PIXELS = 10
const CAT_TAIL_RAISED_PIXELS = 1

/** Each pose's animation. Only the shown pose's goes in a scene, to keep it small. */
const CAT_POSE_STYLES: Record<CatPose, string> = {
  standing: '',
  twitching:
    `@keyframes tail-rest{0%,64%,76%,88%{opacity:1}58%,70%,82%{opacity:0}}` +
    `@keyframes tail-flick{0%,64%,76%,88%{opacity:0}58%,70%,82%{opacity:1}}` +
    `.tail-rest{animation:tail-rest 5s steps(1) infinite}` +
    `.tail-flick{opacity:0;animation:tail-flick 5s steps(1) infinite}`,
  tired: '',
  asleep:
    `@keyframes breathe{from{transform:scaleY(1)}to{transform:scaleY(0.94)}}` +
    `.cat-place{transform:translateY(${CAT_FEET_Y}px)}` +
    `.breathe{animation:breathe 3s steps(4) infinite alternate}`,
}

/** The colors of the cat's sprites, with the season's collar (or scarf). */
function catPalette(season: Season): SpritePalette {
  return {
    o: 'cat', O: 'cat-stripe', w: 'cat-cream', p: 'cat-pink', e: 'eye', k: 'eye', c: CAT_COLLARS[season], b: 'cat-bell',
  }
}

/** The cat standing still. */
function standingCat(palette: SpritePalette): string {
  return standing(CAT_STANDING_SPRITE, palette, CAT_LONG_POSE_CENTER_X, CAT_FEET_Y)
}

/** The cat sitting up, its tail twitching behind it. */
function twitchingCat(palette: SpritePalette): string {
  const tailSprite = (rows: string[]) =>
    pixelSprite(
      rows,
      palette,
      CAT_SITTING_LEFT_X + CAT_TAIL_LEFT_PIXELS * PIXEL,
      CAT_FEET_Y - CAT_TAIL_RAISED_PIXELS * PIXEL - spriteSize(rows).height,
    )
  return (
    `<g class="tail-rest">${tailSprite(CAT_TAIL_REST_SPRITE)}</g>` +
    `<g class="tail-flick">${tailSprite(CAT_TAIL_FLICK_SPRITE)}</g>` +
    pixelSprite(CAT_SITTING_SPRITE, palette, CAT_SITTING_LEFT_X, CAT_FEET_Y - spriteSize(CAT_SITTING_SPRITE).height)
  )
}

/** The cat slouched, heavy-eyed, its tail curled round its feet. */
function tiredCat(palette: SpritePalette): string {
  const top = CAT_FEET_Y - spriteSize(CAT_TIRED_SPRITE).height
  return (
    pixelSprite(CAT_TIRED_SPRITE, palette, CAT_SITTING_LEFT_X, top) +
    pixelSprite(
      CAT_TAIL_CURLED_SPRITE,
      palette,
      CAT_SITTING_LEFT_X + CAT_TAIL_CURLED_LEFT_PIXELS * PIXEL,
      CAT_FEET_Y - spriteSize(CAT_TAIL_CURLED_SPRITE).height,
    ) +
    gridPaths(
      CAT_HEAVY_EYES_FINE_SPRITE,
      palette,
      CAT_SITTING_LEFT_X + CAT_HEAVY_EYES_FINE_LEFT * FINE_PIXEL,
      top + CAT_HEAVY_EYES_FINE_TOP * FINE_PIXEL,
      FINE_PIXEL,
    )
  )
}

/** The cat flat asleep, breathing slowly. Its feet are drawn at y 0 so that it breathes up from the ground. */
function sleepingCat(palette: SpritePalette): string {
  const size = spriteSize(CAT_ASLEEP_SPRITE)
  const eyes = gridPaths(
    CAT_SHUT_EYES_FINE_SPRITE,
    palette,
    CAT_LONG_POSE_CENTER_X - size.width / 2 + CAT_SHUT_EYES_FINE_LEFT * FINE_PIXEL,
    -size.height + CAT_SHUT_EYES_FINE_TOP * FINE_PIXEL,
    FINE_PIXEL,
  )
  return `<g class="cat-place"><g class="breathe">${standing(CAT_ASLEEP_SPRITE, palette, CAT_LONG_POSE_CENTER_X, 0)}${eyes}</g></g>`
}

/** How each pose is drawn. */
const CAT_DRAWINGS: Record<CatPose, (palette: SpritePalette) => string> = {
  standing: standingCat,
  twitching: twitchingCat,
  tired: tiredCat,
  asleep: sleepingCat,
}

/** Which column of the house sprite the chimney starts in, and how many smoke puffs rise from it. */
const HOUSE_CHIMNEY_COLUMN = 18
const SMOKE_PUFF_COUNT = 6
/** How far right and up, in drawing units, and how much fainter each puff of still smoke is than the one below it. */
const SMOKE_PUFF_DRIFT = 4
const SMOKE_PUFF_RISE = 24
const SMOKE_PUFF_FADE = 0.11

/** The farmhouse's window, its glint, door, doorknob and chimney keep square corners. */
const HOUSE_SQUARE_CHARACTERS = 'yYDkc'

/** A farmhouse standing at (centerX, feetY), with a flickering window and chimney smoke. */
function farmhouse(roofClass: string, roofEdgeClass: string, centerX: number, feetY: number, scale: number): string {
  const size = spriteSize(HOUSE_SPRITE, scale)
  const left = Math.round(centerX - size.width / 2)
  const top = feetY - size.height
  const chimneyX = left + HOUSE_CHIMNEY_COLUMN * PIXEL * scale
  let smoke = ''
  for (let puffIndex = 0; puffIndex < SMOKE_PUFF_COUNT; puffIndex++) {
    const puffSize = (3 + (puffIndex % 3) * 2) * FINE_PIXEL
    smoke +=
      `<rect class="smoke" x="${chimneyX + puffIndex * SMOKE_PUFF_DRIFT}" y="${top - puffSize - puffIndex * SMOKE_PUFF_RISE}" ` +
      `width="${puffSize}" height="${puffSize}" opacity="${roundCoordinate(0.7 - puffIndex * SMOKE_PUFF_FADE)}"/>`
  }
  return (
    smoke +
    pixelSprite(HOUSE_SPRITE, housePalette(roofClass, roofEdgeClass), left, top, scale, {
      ...GROUND_DETAIL,
      squareCharacters: HOUSE_SQUARE_CHARACTERS,
    }) +
    `<g class="hearth">${pixelSprite(HOUSE_WINDOW_SPRITE, { y: 'window', Y: 'window-glint' }, left, top, scale, {
      ...FLAT_DETAIL,
      squareCharacters: HOUSE_SQUARE_CHARACTERS,
    })}</g>`
  )
}

/** Fireflies by night and floating pollen by day, drifting and glowing low over the field. */
function fireflies(seed: number, count: number): string {
  const random = seededRandom(seed)
  let drawing = ''
  for (let fireflyIndex = 0; fireflyIndex < count; fireflyIndex++) {
    const restX = Math.round(between(random, 0, VIEW_WIDTH))
    const restY = Math.round(between(random, 560, 940))
    const bobDuration = between(random, 7, 13)
    const bobDelay = between(random, 0, bobDuration)
    const glowDuration = between(random, 2.5, 5)
    const glowDelay = between(random, 0, glowDuration)
    drawing +=
      `<g class="${timedClass('bob', bobDuration)}" ${startedAt(bobDelay)}>` +
      `<g class="${timedClass('glow', glowDuration)}" ${startedAt(glowDelay)}>` +
      `${fineCentered(FIREFLY_FINE_SPRITE, FIREFLY_PALETTE, restX, restY)}</g></g>`
  }
  return drawing
}

/** Wraps a scene's colors and drawing into a whole SVG document with crisp pixel edges. */
function svgDocument(sceneColors: Record<string, ColorPair>, drawing: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">` +
    `<style>${SHARED_STYLE}${timedAnimationStyle(drawing)}${colorStyle({ ...SHARED_COLORS, ...sceneColors })}</style>${drawing}</svg>`
  )
}

/**
 * Where the sun or moon goes in a scene. sceneFor() replaces this empty
 * group with the body, placed on its arc. It sits after the sky
 * and clouds, so a still cloud never hides it, and before the hills, so it
 * rises and sets behind them.
 */
const SKY_BODY_SLOT = '<g id="sky-body-slot"/>'

/** Where the fence's feet stand, just into the near field. */
const FENCE_FEET_Y = NEAR_FIELD_BASE_Y + 40

/** The ground every season shares: hills, fence and grass tufts. */
function ground(tuftSeed: number): string {
  return hills() + fence(FENCE_PALETTE, 0, VIEW_WIDTH, FENCE_FEET_Y) + grassTufts(tuftSeed, 48)
}

// ---------------------------------------------------------------------------
// Spring: blossoming trees, a cat, hopping chicks, butterflies and drifting petals.
// ---------------------------------------------------------------------------

const SPRING_COLORS: Record<string, ColorPair> = {
  ...skyColors('#9fd6f5', '#fde6ef', '#232a52', '#4a3a66'),
  ...groundColors(['#9fd683', '#2f5a45'], ['#7cc35e', '#264a37']),
  'blossom': ['#f7b6cf', '#a8678a'],
  'blossom-shade': ['#e98fb2', '#86506f'],
  'blossom-light': ['#ffd9e8', '#c487a5'],
  'blossom-flower': ['#ffffff', '#e2c4d4'],
  'collar-spring': ['#ff7aa8', '#b04c72'],
  'petal': ['#ffb3cf', '#c98aa2'],
  'petal-shade': ['#f28db3', '#a86c84'],
  'wing-pink': ['#ff9ec4', '#b06a8a'],
  'wing-yellow': ['#ffe27a', '#b8a24e'],
}

const BLOSSOM_TREE_PALETTE: SpritePalette = {
  L: 'blossom', d: 'blossom-shade', h: 'blossom-light', f: 'blossom-flower', t: 'trunk', T: 'trunk-shade',
}

/** How big the chicks are drawn, as a multiple of the art pixel (was 1.5). */
const CHICK_SCALE = 1

/** Four chicks hopping in the grass, each on its own beat. */
function chicks(): string {
  const chickSpots = [
    { x: 380, feetY: FIELD_FEET_Y + 30, duration: 2.2, delay: 0 },
    { x: 432, feetY: FIELD_FEET_Y + 46, duration: 2.6, delay: 1.1 },
    { x: 486, feetY: FIELD_FEET_Y + 26, duration: 2.4, delay: 0.6 },
    { x: 530, feetY: FIELD_FEET_Y + 52, duration: 2.9, delay: 1.7 },
  ]
  return chickSpots
    .map(spot => hopping(standing(CHICK_SPRITE, CHICK_PALETTE, spot.x, spot.feetY, CHICK_SCALE), spot.duration, spot.delay))
    .join('')
}

const SPRING_SCENE = svgDocument(
  SPRING_COLORS,
  skyBands() +
    clouds(5, 8) +
    SKY_BODY_SLOT +
    ground(17) +
    rightEdge(
      CAT_SLOT +
        butterfly('wing-pink', 1200, 790, 9, 0) +
        butterfly('wing-yellow', 1460, 760, 11, 4),
    ) +
    leftEdge(
      standing(TREE_SPRITE, BLOSSOM_TREE_PALETTE, 50, FIELD_FEET_Y - 6, 1.1) +
        standing(TREE_SPRITE, BLOSSOM_TREE_PALETTE, 230, FIELD_FEET_Y + 20, 1.6) +
        chicks() +
        butterfly('wing-yellow', 400, 720, 10, 2) +
        butterfly('wing-pink', 120, 640, 12, 6),
    ) +
    fallingParticles({
      seed: 31,
      count: 60,
      minDuration: 30,
      maxDuration: 48,
      drawParticle: (particleIndex, restX, restY) =>
        fineCentered(PETAL_FINE_SPRITE, { p: 'petal', P: 'petal-shade' }, restX, restY),
    }),
)

// ---------------------------------------------------------------------------
// Summer: a farmhouse under a fruit tree, hens, sunflowers, crop rows and fireflies.
// ---------------------------------------------------------------------------

const SUMMER_COLORS: Record<string, ColorPair> = {
  ...skyColors('#5cc2f2', '#fff1c4', '#141c44', '#2f3466'),
  ...groundColors(['#8ccf5a', '#24452e'], ['#6fbd45', '#1d3a26']),
  'roof': ['#d9534f', '#8a3a3a'],
  'roof-edge': ['#a83a3a', '#5e2828'],
  'petal-sun': ['#ffcc33', '#b8932a'],
  'seed': ['#7a4a22', '#4a2e16'],
  'sprout': ['#7ed957', '#3e6e2e'],
  'leaf': ['#5fb548', '#2c5a2e'],
  'leaf-shade': ['#3f8f3a', '#1f4224'],
  'leaf-light': ['#9ad66a', '#3e7438'],
  'apple': ['#e0483a', '#9a3a30'],
  'collar-summer': ['#2389c4', '#2a5f86'],
}

const FRUIT_TREE_PALETTE: SpritePalette = {
  L: 'leaf', d: 'leaf-shade', h: 'leaf-light', f: 'apple', t: 'trunk', T: 'trunk-shade',
}

/** Two rows of sunflowers along the left edge of the field: a shorter row behind, a taller one in front. */
function sunflowerRows(): string {
  const sunflowerPalette = { y: 'petal-sun', c: 'seed', g: 'stem' }
  let drawing = ''
  for (let flowerIndex = 0; flowerIndex < 6; flowerIndex++) {
    drawing += standing(SUNFLOWER_SPRITE, sunflowerPalette, 50 + flowerIndex * 56, FIELD_FEET_Y - 8 + (flowerIndex % 2) * 10, 1.4)
  }
  for (let flowerIndex = 0; flowerIndex < 6; flowerIndex++) {
    drawing += standing(SUNFLOWER_SPRITE, sunflowerPalette, 78 + flowerIndex * 56, FIELD_FEET_Y + 14 + (flowerIndex % 2) * 16, 1.8)
  }
  return drawing
}

/** Neat rows of sprouting crops in the lower left of the field. */
function cropRows(): string {
  let drawing = ''
  for (let rowIndex = 0; rowIndex < 3; rowIndex++) {
    for (let cropIndex = 0; cropIndex < 8; cropIndex++) {
      const cropX = 90 + cropIndex * 44 + (rowIndex % 2) * 22
      drawing += standing(SPROUT_SPRITE, { g: 'sprout', G: 'stem-dark' }, cropX, FIELD_FEET_Y + 44 + rowIndex * 24, 1.2)
    }
  }
  return drawing
}

const SUMMER_SCENE = svgDocument(
  SUMMER_COLORS,
  skyBands() +
    stars(61, 120) +
    clouds(7, 6) +
    SKY_BODY_SLOT +
    ground(23) +
    leftEdge(sunflowerRows() + cropRows()) +
    rightEdge(
      standing(TREE_SPRITE, FRUIT_TREE_PALETTE, 1575, FIELD_FEET_Y + 4, 1.3) +
        farmhouse('roof', 'roof-edge', 1380, FIELD_FEET_Y + 16, 1.5) +
        hopping(standing(HEN_SPRITE, HEN_PALETTE, 1170, FIELD_FEET_Y + 40, 1.5), 3.4, 0.5) +
        hopping(standing(HEN_SPRITE, HEN_PALETTE, 1090, FIELD_FEET_Y + 56, 1.3), 3.9, 2.1) +
        CAT_SLOT,
    ) +
    fireflies(53, 68),
)

// ---------------------------------------------------------------------------
// Fall: orange trees dropping leaves, a scarecrow, pumpkins and mushrooms.
// ---------------------------------------------------------------------------

const FALL_COLORS: Record<string, ColorPair> = {
  ...skyColors('#f7b267', '#fde4c3', '#2a1f3d', '#5a3a3f'),
  ...groundColors(['#d9a441', '#4a3a22'], ['#c98a3a', '#3d2e1c']),
  'autumn': ['#f08a24', '#9a5320'],
  'autumn-shade': ['#d0612a', '#7a3a1c'],
  'autumn-light': ['#ffc24a', '#b8862e'],
  'autumn-fruit': ['#e0483a', '#a3362c'],
  'pumpkin': ['#ff9a2e', '#b0601f'],
  'pumpkin-rib': ['#d9731c', '#8a4a16'],
  'cap': ['#e0483a', '#9a3a30'],
  'cap-spot': ['#fff6e6', '#cfc3b0'],
  'stalk': ['#f2e2c4', '#a8987e'],
  'straw': ['#e8c35a', '#8f7a3a'],
  'sack': ['#d9b98a', '#7d6a4f'],
  'shirt': ['#5a7fc0', '#34496e'],
  'leaf-orange': ['#f08a24', '#b8652a'],
  'leaf-orange-vein': ['#c4621a', '#8a4a1f'],
  'leaf-red': ['#d9483a', '#9a3a30'],
  'leaf-red-vein': ['#a8322a', '#702a24'],
  'leaf-gold': ['#ffc24a', '#b8932e'],
  'leaf-gold-vein': ['#d99a2a', '#8a6e22'],
  'collar-fall': ['#4f9a3a', '#356a28'],
}

const AUTUMN_TREE_PALETTE: SpritePalette = {
  L: 'autumn', d: 'autumn-shade', h: 'autumn-light', f: 'autumn-fruit', t: 'trunk', T: 'trunk-shade',
}
const SCARECROW_PALETTE: SpritePalette = { h: 'straw', y: 'straw', f: 'sack', e: 'eye', k: 'eye', c: 'shirt', t: 'trunk' }

/** Pumpkins and mushrooms on the lower left of the field, around a scarecrow. */
function pumpkinPatch(): string {
  const pumpkinPalette = { o: 'pumpkin', O: 'pumpkin-rib', g: 'stem-dark' }
  const mushroomPalette = { r: 'cap', w: 'cap-spot', s: 'stalk' }
  return (
    standing(SCARECROW_SPRITE, SCARECROW_PALETTE, 440, FIELD_FEET_Y + 12, 1.7) +
    standing(PUMPKIN_SPRITE, pumpkinPalette, 60, FIELD_FEET_Y + 14, 1.2) +
    standing(PUMPKIN_SPRITE, pumpkinPalette, 300, FIELD_FEET_Y + 18, 1.1) +
    standing(PUMPKIN_SPRITE, pumpkinPalette, 120, FIELD_FEET_Y + 34, 2) +
    standing(PUMPKIN_SPRITE, pumpkinPalette, 240, FIELD_FEET_Y + 48, 1.5) +
    standing(PUMPKIN_SPRITE, pumpkinPalette, 340, FIELD_FEET_Y + 56, 1.3) +
    standing(PUMPKIN_SPRITE, pumpkinPalette, 190, FIELD_FEET_Y + 70, 1) +
    standing(MUSHROOM_SPRITE, mushroomPalette, 520, FIELD_FEET_Y + 44, 1.5) +
    standing(MUSHROOM_SPRITE, mushroomPalette, 552, FIELD_FEET_Y + 52, 1) +
    standing(MUSHROOM_SPRITE, mushroomPalette, 20, FIELD_FEET_Y + 60, 1.3) +
    standing(MUSHROOM_SPRITE, mushroomPalette, 400, FIELD_FEET_Y + 74, 1.1)
  )
}

/** The falling leaves' colors, each with its vein. */
const FALL_LEAF_PALETTES: SpritePalette[] = [
  { l: 'leaf-orange', L: 'leaf-orange-vein' },
  { l: 'leaf-red', L: 'leaf-red-vein' },
  { l: 'leaf-gold', L: 'leaf-gold-vein' },
]

const FALL_SCENE = svgDocument(
  FALL_COLORS,
  skyBands() +
    clouds(9, 6) +
    SKY_BODY_SLOT +
    ground(29) +
    leftEdge(pumpkinPatch()) +
    rightEdge(
      standing(TREE_SPRITE, AUTUMN_TREE_PALETTE, 1200, FIELD_FEET_Y - 4, 1.1) +
        standing(TREE_SPRITE, AUTUMN_TREE_PALETTE, 1410, FIELD_FEET_Y + 20, 1.6) +
        CAT_SLOT,
    ) +
    fallingParticles({
      seed: 83,
      count: 60,
      minDuration: 26,
      maxDuration: 42,
      drawParticle: (particleIndex, restX, restY) =>
        fineCentered(LEAF_FINE_SPRITE, FALL_LEAF_PALETTES[particleIndex % FALL_LEAF_PALETTES.length] ?? {}, restX, restY),
    }),
)

// ---------------------------------------------------------------------------
// Winter: snowy pines, a snowed-in farmhouse, two snowmen and falling snow.
// ---------------------------------------------------------------------------

const WINTER_COLORS: Record<string, ColorPair> = {
  ...skyColors('#a9cdee', '#eef5fb', '#0f1530', '#2a3560'),
  ...groundColors(['#f4f8fc', '#8a98b8'], ['#e4edf7', '#a3b0cc']),
  'snow-roof': ['#ffffff', '#c4cde0'],
  'snow-roof-edge': ['#d6e2ee', '#8f9ab3'],
  'needles': ['#3f8a6a', '#1f4a3c'],
  'needles-shade': ['#2e6b52', '#173a2f'],
  'snow': ['#ffffff', '#dbe3f2'],
  'snowman': ['#ffffff', '#d6deec'],
  'snowman-shade': ['#b9cbe0', '#9aa8c2'],
  'coal': ['#3a3a44', '#1e1e26'],
  'carrot': ['#ff8a2e', '#c0651f'],
  'scarf': ['#e04848', '#a33636'],
  'scarf-green': ['#3f8a6a', '#2a5a48'],
}

const PINE_PALETTE: SpritePalette = { g: 'needles', G: 'needles-shade', s: 'snow', t: 'trunk' }
const SNOWMAN_PALETTE: SpritePalette = { w: 'snowman', W: 'snowman-shade', e: 'coal', k: 'coal', n: 'carrot', h: 'coal', s: 'scarf' }

const WINTER_SCENE = svgDocument(
  WINTER_COLORS,
  skyBands() +
    stars(91, 160) +
    clouds(13, 6) +
    SKY_BODY_SLOT +
    ground(37) +
    leftEdge(
      standing(PINE_SPRITE, PINE_PALETTE, 20, FIELD_FEET_Y - 10, 1.4) +
        standing(PINE_SPRITE, PINE_PALETTE, 330, FIELD_FEET_Y - 4, 1.1) +
        standing(PINE_SPRITE, PINE_PALETTE, 110, FIELD_FEET_Y + 10, 2) +
        standing(PINE_SPRITE, PINE_PALETTE, 260, FIELD_FEET_Y + 30, 1.5) +
        standing(SNOWMAN_SPRITE, SNOWMAN_PALETTE, 400, FIELD_FEET_Y + 40, 1.6) +
        standing(SNOWMAN_SPRITE, { ...SNOWMAN_PALETTE, s: 'scarf-green' }, 490, FIELD_FEET_Y + 56, 1),
    ) +
    rightEdge(
      standing(PINE_SPRITE, PINE_PALETTE, 1150, FIELD_FEET_Y + 6, 1) +
        standing(PINE_SPRITE, PINE_PALETTE, 1590, FIELD_FEET_Y - 6, 1.3) +
        farmhouse('snow-roof', 'snow-roof-edge', 1330, FIELD_FEET_Y + 16, 1.5) +
        standing(PINE_SPRITE, PINE_PALETTE, 1530, FIELD_FEET_Y + 20, 1.8) +
        CAT_SLOT,
    ) +
    fallingParticles({
      seed: 97,
      count: 140,
      minDuration: 24,
      maxDuration: 40,
      // One flake in four is a little cross; the rest are dots of two sizes.
      drawParticle: (particleIndex, restX, restY) =>
        particleIndex % 4 === 0
          ? fineCentered(STAR_SPRITE, { s: 'snow' }, restX, restY)
          : pixelSquare('snow', particleIndex % 4 === 1 ? 2 : 1, restX, restY),
    }),
)

// ---------------------------------------------------------------------------
// The sun or moon on its weekly arc, and the finished scenes.
// ---------------------------------------------------------------------------

/** The arc the sun or moon travels over the week: horizon height, highest point, and its ends. */
const ARC_HORIZON_Y = 790
const ARC_PEAK_Y = 150
const WIDE_ARC_LEFT_X = 80
const WIDE_ARC_RIGHT_X = 1520
/** In a tall, narrow window only the middle of the drawing shows, so the arc there is narrower. */
const TALL_ARC_LEFT_X = 560
const TALL_ARC_RIGHT_X = 1040

/**
 * The point on a half-circle arc for a share of the week used: 0% is the
 * left horizon (rising), 50% the top of the sky (noon), 100% the right
 * horizon (setting). Values outside 0 to 100 are held to the ends.
 */
export function arcPoint(weeklyPercent: number, leftX: number, rightX: number): { x: number; y: number } {
  const progress = Math.min(Math.max(weeklyPercent / 100, 0), 1)
  const centerX = (leftX + rightX) / 2
  const halfWidth = (rightX - leftX) / 2
  return {
    x: Math.round(centerX - halfWidth * Math.cos(Math.PI * progress)),
    y: Math.round(ARC_HORIZON_Y - (ARC_HORIZON_Y - ARC_PEAK_Y) * Math.sin(Math.PI * progress)),
  }
}

/**
 * The CSS that puts the sky body on its arc: on the wide arc, and on the
 * narrower one in tall windows (a phone), where only the middle shows.
 */
function arcPositionStyle(weeklyPercent: number): string {
  const wide = arcPoint(weeklyPercent, WIDE_ARC_LEFT_X, WIDE_ARC_RIGHT_X)
  const tall = arcPoint(weeklyPercent, TALL_ARC_LEFT_X, TALL_ARC_RIGHT_X)
  return (
    `.sky-body { transform: translate(${wide.x}px, ${wide.y}px) } ` +
    `@media (max-aspect-ratio: 3/4) { .sky-body { transform: translate(${tall.x}px, ${tall.y}px) } }`
  )
}

/**
 * How big the wagon is, as a multiple of the art pixel; which columns of its
 * sprite its wheels are under; and what share of a wheel shows below its boards.
 */
const WAGON_SCALE = 0.5
const WAGON_WHEEL_COLUMNS = [3, 10]
const WAGON_WHEEL_SHOWN_SHARE = 0.55

/** How far below a hill's crest the wagon's wheels touch, so that they stand on the grass. */
const WAGON_WHEEL_SINK = 4

/** How many little moves the wagon makes in a week. Its wheels turn a little with each one. */
export const WAGON_STEP_COUNT = 360

const WAGON_PALETTE: SpritePalette = {
  w: 'cat-cream', W: 'wagon-fold', b: 'fence', B: 'fence-shade', t: 'outline', s: 'fence', H: 'cat-bell',
}

/** The wagon's step for the share of the week gone by (0 to 1): 0 right after a reset, WAGON_STEP_COUNT at the next. */
export function wagonStepFor(weekProgress: number): number {
  return Math.round(Math.min(Math.max(weekProgress, 0), 1) * WAGON_STEP_COUNT)
}

/**
 * Where the wagon stands at a step, between a left and a right x. Its wheels
 * stand on the far hill, or on the middle hill's crest where that one is in front.
 */
export function wagonPoint(step: number, leftX: number, rightX: number): { x: number; y: number } {
  const x = Math.round(leftX + ((rightX - leftX) * step) / WAGON_STEP_COUNT)
  const spriteCenterColumn = (WAGON_SPRITE[0]?.length ?? 0) / 2
  const wheelXs = WAGON_WHEEL_COLUMNS.map(column => x + (column - spriteCenterColumn) * PIXEL * WAGON_SCALE)
  const farGroundY = Math.max(...wheelXs.map(wheelX => hillTopAt(FAR_HILL, wheelX))) + WAGON_WHEEL_SINK
  const midGroundY = Math.min(...wheelXs.map(wheelX => hillTopAt(MID_HILL, wheelX)))
  return { x, y: Math.round(Math.min(farGroundY, midGroundY)) }
}

/** The wagon standing at (0, 0), its wheels turned for its step. */
function wagonDrawing(step: number): string {
  const size = spriteSize(WAGON_SPRITE, WAGON_SCALE)
  const wheelRows = step % 2 === 0 ? WAGON_WHEEL_UPRIGHT_FINE_SPRITE : WAGON_WHEEL_TURNED_FINE_SPRITE
  const cellSize = FINE_PIXEL * WAGON_SCALE
  const wheelSize = wheelRows.length * cellSize
  const wheels = WAGON_WHEEL_COLUMNS.map(column => ({
    grid: wheelRows,
    palette: WAGON_PALETTE,
    left: column * PIXEL * WAGON_SCALE - size.width / 2 - wheelSize / 2,
    top: -wheelSize,
  }))
  return (
    pixelSprite(WAGON_SPRITE, WAGON_PALETTE, -size.width / 2, -wheelSize * WAGON_WHEEL_SHOWN_SHARE - size.height, WAGON_SCALE) +
    gridPathsTogether(wheels, cellSize)
  )
}

/** The CSS that puts the wagon on the hills: between the same x's as the sun or moon rises and sets at. */
function wagonPositionStyle(step: number): string {
  const wide = wagonPoint(step, WIDE_ARC_LEFT_X, WIDE_ARC_RIGHT_X)
  const tall = wagonPoint(step, TALL_ARC_LEFT_X, TALL_ARC_RIGHT_X)
  return (
    `.wagon { transform: translate(${wide.x}px, ${wide.y}px) } ` +
    `@media (max-aspect-ratio: 3/4) { .wagon { transform: translate(${tall.x}px, ${tall.y}px) } }`
  )
}

/** The sun's rays: how many, and for the long and short ones, how far out they sit and how big they are (in fine pixels). */
const SUN_RAY_COUNT = 16
const SUN_LONG_RAY = { distanceFinePixels: 22, sizeFinePixels: 4 }
const SUN_SHORT_RAY = { distanceFinePixels: 20, sizeFinePixels: 2 }

/** Chunky square rays around the sun, long and short in turn, glowing softly. */
function sunRays(scale: number): string {
  let rays = ''
  for (let rayIndex = 0; rayIndex < SUN_RAY_COUNT; rayIndex++) {
    const ray = rayIndex % 2 === 0 ? SUN_LONG_RAY : SUN_SHORT_RAY
    const rayDistance = ray.distanceFinePixels * FINE_PIXEL * scale
    const raySize = ray.sizeFinePixels * FINE_PIXEL * scale
    const angle = (rayIndex / SUN_RAY_COUNT) * 2 * Math.PI
    const rayX = Math.round((Math.cos(angle) * rayDistance - raySize / 2) / FINE_PIXEL) * FINE_PIXEL
    const rayY = Math.round((Math.sin(angle) * rayDistance - raySize / 2) / FINE_PIXEL) * FINE_PIXEL
    rays += `<rect class="sun-ray" x="${rayX}" y="${rayY}" width="${roundCoordinate(raySize)}" height="${roundCoordinate(raySize)}"/>`
  }
  return `<g class="rays">${rays}</g>`
}

/** Each season's scene with an empty slot where the sun or moon goes. */
const SEASON_SCENE_TEMPLATES: Record<Season, string> = {
  spring: SPRING_SCENE,
  summer: SUMMER_SCENE,
  fall: FALL_SCENE,
  winter: WINTER_SCENE,
}

/** How big each season's sun or moon is drawn, as a multiple of the art pixel. */
const SKY_BODY_SCALES: Record<Season, number> = { spring: 1, summer: 1.25, fall: 1.1, winter: 1 }

/**
 * Each season's sun or moon, centered on the origin. By night (dark mode)
 * the spring, summer and fall suns turn pale like a moon; winter keeps its
 * sleepy moon by day and night.
 */
const SKY_BODIES: Record<Season, string> = {
  spring: sunRays(SKY_BODY_SCALES.spring) + centered(SUN_SPRITE, SUN_PALETTE, SKY_BODY_SCALES.spring),
  summer: sunRays(SKY_BODY_SCALES.summer) + centered(SUN_SPRITE, SUN_PALETTE, SKY_BODY_SCALES.summer),
  fall: sunRays(SKY_BODY_SCALES.fall) + centered(SUN_SPRITE, SUN_PALETTE, SKY_BODY_SCALES.fall),
  winter: centered(MOON_SPRITE, MOON_PALETTE, SKY_BODY_SCALES.winter),
}

/** A whole @keyframes block, with the steps inside it. */
const KEYFRAMES_BLOCK = /@keyframes [\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g
/** A style attribute that only times an animation. */
const ANIMATION_STYLE_ATTRIBUTE = / style="animation-[^"]*"/g
/** An animation setting inside a CSS rule. */
const ANIMATION_DECLARATION = /animation\s*:[^;}]*;?/g
/** A CSS class rule left with nothing in it. */
const EMPTY_RULE = /\.[\w-]+\s*\{\s*\}/g

/** A scene with every animation taken out, so each part stays at its resting place. */
export function withoutMotion(scene: string): string {
  return scene
    .replace(KEYFRAMES_BLOCK, '')
    .replace(ANIMATION_STYLE_ATTRIBUTE, '')
    .replace(ANIMATION_DECLARATION, '')
    .replace(EMPTY_RULE, '')
}

/** Where the sun or moon sits before any weekly figure is known: high noon. */
export const WEEKLY_PERCENT_UNKNOWN = 50

/**
 * The finished SVG document for a season's backdrop, with its sun or moon
 * placed on the arc for the share of the week's usage limit already used, and
 * its cat in the given pose. The wagon stands at the given step of the week,
 * or is left out when that is not known.
 */
export function sceneFor(season: Season, weeklyPercent: number | undefined, catPose: CatPose = 'standing', wagonStep?: number): string {
  const wagonStyle = wagonStep === undefined ? '' : wagonPositionStyle(wagonStep)
  const wagon = wagonStep === undefined ? '' : `<g class="wagon">${wagonDrawing(wagonStep)}</g>`
  const positionStyle = arcPositionStyle(weeklyPercent ?? WEEKLY_PERCENT_UNKNOWN)
  const scene = SEASON_SCENE_TEMPLATES[season]
    .replace(SKY_BODY_STYLE_SLOT, positionStyle + wagonStyle + CAT_POSE_STYLES[catPose])
    .replace(SKY_BODY_SLOT, `<g class="sky-body">${SKY_BODIES[season]}</g>`)
    .replace(WAGON_SLOT, wagon)
    .replace(CAT_SLOT, CAT_DRAWINGS[catPose](catPalette(season)))
  return withoutMotion(scene)
}

/** What each scene shows, for a reader who cannot see it. */
export const SEASON_DESCRIPTIONS: Record<Season, string> = {
  spring: 'A pixel-art spring farm: two blossoming trees, an orange tabby cat with a pink collar, chicks, butterflies and pink petals',
  summer: 'A pixel-art summer farm: a red-roofed farmhouse under an apple tree, an orange tabby cat, two hens, sunflowers, crop rows and fireflies',
  fall: 'A pixel-art autumn farm: orange trees and leaves, an orange tabby cat, a scarecrow, pumpkins and spotted mushrooms',
  winter: 'A pixel-art winter farm: snowy pines, a snowed-in farmhouse with a lit window, an orange tabby cat in a red scarf, two snowmen and snowflakes',
}

/** What the cat is doing in each pose, for a reader who cannot see it. */
export const CAT_POSE_DESCRIPTIONS: Record<CatPose, string> = {
  standing: 'The cat is standing.',
  twitching: 'The cat is sitting up.',
  tired: 'The cat is sitting with its tail curled, looking tired.',
  asleep: 'The cat is flat asleep.',
}
