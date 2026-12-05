/**
 * seasons.test.ts: checks for the Seasons Still mod.
 *
 * Run: claude plugin test <mod folder>
 * Checks that the context fill picks the right season, that every season's
 * colors are ones Desktop will paint, and that every scene stays under the
 * engine's size limit with nothing it refuses, and that the sun or moon
 * follows the weekly usage from rising to setting, and the cat's pose follows
 * the five-hour usage. Also checks that nothing in any scene moves.
 */
import { describe, expect, test } from 'claude-code/testing'

import { checkColors } from './make-colors.js'
import { SEASONS, SEASON_COLORS, SEASON_COLOR_PROBLEMS } from './palettes.js'
import { catPoseFrom, demoSeasonForPercent, seasonForPercent, balloonStepAt, fiveHourResetFrom, nextWeeklyResetAfter, weeklyPercentFrom, weeklyResetFrom } from './register.js'
import { CAT_POSES, SPRITES, BALLOON_STEP_COUNT, arcPoint, catPoseForPercent, doubledRows, sceneFor, balloonPoint, withoutMotion } from './scenes.js'

/** The engine's limit on one Svg's source, in characters. */
const SCENE_SIZE_LIMIT = 131072

/** Markup a backdrop scene must never hold. */
const REFUSED_MARKUP = ['<image', 'href', '<script', 'CDATA', '<foreignObject']

/** The four message colors each season sets for the pixel-panel messages. */
const MESSAGE_COLOR_NAMES = ['bg-assistant-message', 'text-assistant-message', 'bg-user-message', 'text-user-message']

/** Weekly usage at sunrise, noon and sunset, plus no reading yet. */
const WEEKLY_SAMPLES = [0, 50, 100, undefined]

describe('season for context fill', () => {
  test('quarters of the window map to the four seasons', async () => {
    expect(seasonForPercent(undefined)).toBe('spring')
    expect(seasonForPercent(0)).toBe('spring')
    expect(seasonForPercent(24)).toBe('spring')
    expect(seasonForPercent(25)).toBe('summer')
    expect(seasonForPercent(50)).toBe('fall')
    expect(seasonForPercent(75)).toBe('winter')
    expect(seasonForPercent(100)).toBe('winter')
  })

  test('demo mode moves a season per percent and wraps round the year', async () => {
    expect(demoSeasonForPercent(undefined)).toBe('spring')
    expect(demoSeasonForPercent(0.5)).toBe('spring')
    expect(demoSeasonForPercent(1)).toBe('summer')
    expect(demoSeasonForPercent(2)).toBe('fall')
    expect(demoSeasonForPercent(3)).toBe('winter')
    expect(demoSeasonForPercent(4)).toBe('spring')
  })
})

describe('sun and moon over the week', () => {
  test('rises at the left horizon, peaks at half, sets at the right', async () => {
    expect(arcPoint(0, 80, 1520)).toEqual({ x: 80, y: 790 })
    expect(arcPoint(50, 80, 1520)).toEqual({ x: 800, y: 150 })
    expect(arcPoint(100, 80, 1520)).toEqual({ x: 1520, y: 790 })
    expect(arcPoint(140, 80, 1520)).toEqual({ x: 1520, y: 790 })
  })

  test('reads the seven-day window and ignores the others', async () => {
    expect(weeklyPercentFrom([])).toBe(undefined)
    expect(weeklyPercentFrom([{ kind: 'five_hour', percentUsed: 80 }])).toBe(undefined)
    expect(weeklyPercentFrom([{ kind: 'five_hour', percentUsed: 80 }, { kind: 'seven_day', percentUsed: 37.4 }])).toBe(37)
  })

  test('the scene moves its body when the week moves', async () => {
    expect(sceneFor('spring', 10) === sceneFor('spring', 90)).toBe(false)
    expect(sceneFor('spring', 0).includes('sky-body-slot')).toBe(false)
  })
})

/** Anything that could make part of a scene move. */
const MOTION_MARKUP = /animation|@keyframes|<animate|<set\b|transition|offset-path/i

describe('no motion', () => {
  for (const season of SEASONS) {
    test(`${season} scene has nothing that moves, all week and in every cat pose`, async () => {
      for (const weeklyPercent of WEEKLY_SAMPLES) {
        for (const catPose of CAT_POSES) {
          expect(MOTION_MARKUP.test(sceneFor(season, weeklyPercent, catPose, 180))).toBe(false)
        }
      }
    })
  }

  test('taking motion out keeps the other rules', async () => {
    const moving =
      '@keyframes a { from { opacity: 0 } to { opacity: 1 } } .b{animation:a 5s infinite} .c{opacity:0;animation:a 5s} ' +
      '<g style="animation-delay:-2s" class="b"/>'
    expect(withoutMotion(moving).replace(/\s+/g, ' ').trim()).toBe('.c{opacity:0;} <g class="b"/>')
  })
})

/** Balloon steps to check: no reset time, the reset, two steps mid-week, and the next reset. */
const BALLOON_SAMPLES = [undefined, 0, 180, 181, BALLOON_STEP_COUNT]

describe('balloon over the week', () => {
  const resetMs = Date.parse('2026-12-08T10:00:00Z')
  const dayMs = 24 * 60 * 60 * 1000

  test('starts after one reset and arrives at the next', async () => {
    expect(balloonStepAt(resetMs - 7 * dayMs, resetMs)).toBe(0)
    expect(balloonStepAt(resetMs - 3.5 * dayMs, resetMs)).toBe(BALLOON_STEP_COUNT / 2)
    expect(balloonStepAt(resetMs, resetMs)).toBe(BALLOON_STEP_COUNT)
    expect(balloonStepAt(resetMs + dayMs, resetMs)).toBe(BALLOON_STEP_COUNT)
    expect(balloonStepAt(resetMs, undefined)).toBe(undefined)
  })

  test('moves a passed reset on by whole weeks, so the next week starts at the left', async () => {
    expect(nextWeeklyResetAfter(resetMs, resetMs - dayMs)).toBe(resetMs)
    expect(nextWeeklyResetAfter(resetMs, resetMs)).toBe(resetMs + 7 * dayMs)
    expect(nextWeeklyResetAfter(resetMs, resetMs + 14 * 60 * 60 * 1000)).toBe(resetMs + 7 * dayMs)
    expect(nextWeeklyResetAfter(resetMs, resetMs + 8 * dayMs)).toBe(resetMs + 14 * dayMs)
    const afterReset = resetMs + 14 * 60 * 60 * 1000
    expect(balloonStepAt(afterReset, nextWeeklyResetAfter(resetMs, afterReset))).toBe(Math.round((14 / 168) * BALLOON_STEP_COUNT))
  })

  test('reads the weekly reset time and ignores the five-hour one', async () => {
    const resetsAt = '2026-12-08T10:00:00Z'
    expect(weeklyResetFrom([{ kind: 'seven_day', percentUsed: 5, resetsAt }])).toBe(resetMs)
    expect(weeklyResetFrom([{ kind: 'five_hour', percentUsed: 5, resetsAt }])).toBe(undefined)
    expect(weeklyResetFrom([{ kind: 'seven_day', percentUsed: 5 }])).toBe(undefined)
    expect(weeklyResetFrom([{ kind: 'seven_day', percentUsed: 5, resetsAt: 'soon' }])).toBe(undefined)
  })

  test('starts and ends where the sun or moon rises and sets, and is at the middle mid-week', async () => {
    expect(balloonPoint(0, 80, 1520).x).toBe(80)
    expect(balloonPoint(BALLOON_STEP_COUNT / 2, 80, 1520).x).toBe(800)
    expect(balloonPoint(BALLOON_STEP_COUNT, 80, 1520).x).toBe(1520)
  })

  test('lines up with the sun or moon all week when usage matches the time gone by', async () => {
    for (const [leftX, rightX] of [[80, 1520], [560, 1040]] as const) {
      for (let step = 0; step <= BALLOON_STEP_COUNT; step++) {
        const sunX = arcPoint((step / BALLOON_STEP_COUNT) * 100, leftX, rightX).x
        expect(balloonPoint(step, leftX, rightX).x).toBe(sunX)
      }
    }
  })

  test('is behind the sun or moon when usage is ahead of time, and in front when it is behind', async () => {
    for (const timePercent of [10, 25, 50, 75, 90]) {
      const balloonX = balloonPoint((timePercent / 100) * BALLOON_STEP_COUNT, 80, 1520).x
      expect(arcPoint(timePercent + 5, 80, 1520).x > balloonX).toBe(true)
      expect(arcPoint(timePercent - 5, 80, 1520).x < balloonX).toBe(true)
    }
  })

  test('never moves backward', async () => {
    for (let step = 1; step <= BALLOON_STEP_COUNT; step++) {
      expect(balloonPoint(step, 80, 1520).x >= balloonPoint(step - 1, 80, 1520).x).toBe(true)
    }
  })

  test('is drawn when the step is known and left out when it is not', async () => {
    for (const season of SEASONS) {
      expect(sceneFor(season, 50, 'standing', 180).includes('class="balloon"')).toBe(true)
      expect(sceneFor(season, 50, 'standing', undefined).includes('balloon"')).toBe(false)
      expect(sceneFor(season, 50, 'standing', 180).includes('balloon-slot')).toBe(false)
    }
  })
})

describe('cat over the five-hour limit', () => {
  test('quarters of the limit map to the four poses', async () => {
    expect(catPoseForPercent(undefined)).toBe('standing')
    expect(catPoseForPercent(0)).toBe('standing')
    expect(catPoseForPercent(24.9)).toBe('standing')
    expect(catPoseForPercent(25)).toBe('twitching')
    expect(catPoseForPercent(49.9)).toBe('twitching')
    expect(catPoseForPercent(50)).toBe('tired')
    expect(catPoseForPercent(74.9)).toBe('tired')
    expect(catPoseForPercent(75)).toBe('asleep')
    expect(catPoseForPercent(100)).toBe('asleep')
  })

  test('reads the five-hour reset time and ignores the weekly one', async () => {
    const resetsAt = '2026-12-04T22:00:00Z'
    expect(fiveHourResetFrom([{ kind: 'five_hour', percentUsed: 80, resetsAt }])).toBe(Date.parse(resetsAt))
    expect(fiveHourResetFrom([{ kind: 'seven_day', percentUsed: 80, resetsAt }])).toBe(undefined)
    expect(fiveHourResetFrom([{ kind: 'five_hour', percentUsed: 80 }])).toBe(undefined)
  })

  test('reads the five-hour window and ignores the weekly one', async () => {
    expect(catPoseFrom([])).toBe('standing')
    expect(catPoseFrom([{ kind: 'seven_day', percentUsed: 90 }])).toBe('standing')
    expect(catPoseFrom([{ kind: 'seven_day', percentUsed: 5 }, { kind: 'five_hour', percentUsed: 60 }])).toBe('tired')
  })

  test('each pose is drawn differently, and the slot is always filled', async () => {
    for (const season of SEASONS) {
      const scenes = CAT_POSES.map(catPose => sceneFor(season, 50, catPose))
      expect(new Set(scenes).size).toBe(CAT_POSES.length)
      expect(scenes.some(scene => scene.includes('cat-slot'))).toBe(false)
    }
  })
})

describe('twice the detail', () => {
  test('doubling makes each pixel four and rounds the corners', async () => {
    const doubled = doubledRows(['xx', 'x.'])
    expect(doubled.length).toBe(4)
    expect(doubled.every(row => row.length === 4)).toBe(true)
    // The outside top-left corner is trimmed off...
    expect(doubled[0]).toBe('.xxx')
    expect(doubled[1]).toBe('xxxx')
    // ...and the empty pixel's top-left quarter, tucked between two filled neighbours, is filled in.
    expect(doubled[2]).toBe('xxx.')
    expect(doubled[3]).toBe('xx..')
  })
})

describe('pixel sprites', () => {
  for (const [spriteName, rows] of Object.entries(SPRITES)) {
    test(`${spriteName} rows are all the same width`, async () => {
      const rowWidths = new Set(rows.map(row => row.length))
      expect([...rowWidths].length).toBe(1)
    })
  }
})

describe('season looks', () => {
  for (const season of SEASONS) {
    test(`${season} colors are painted by Desktop`, async () => {
      const blockers = SEASON_COLOR_PROBLEMS[season].filter(line => line.startsWith("Desktop won't paint"))
      expect(blockers).toEqual([])
    })

    test(`${season} colors name only real tokens and color the messages in both modes`, async () => {
      // checkColors also repeats makeColors' contrast notes ("... is 1.47:1 in light mode ..."),
      // which Desktop still paints; anything else is a wrong name or a blocker.
      const contrastNote = /\d:1 in (light|dark) mode/
      const realProblems = checkColors(SEASON_COLORS[season]).filter(line => !contrastNote.test(line))
      expect(realProblems).toEqual([])
      for (const mode of ['light', 'dark'] as const) {
        const inputs = SEASON_COLORS[season].inputs[mode] ?? {}
        for (const messageColor of MESSAGE_COLOR_NAMES) {
          expect(inputs[messageColor]?.startsWith('#')).toBe(true)
        }
      }
    })

    test(`${season} scene fits and holds nothing refused, all week and in every cat pose`, async () => {
      for (const weeklyPercent of WEEKLY_SAMPLES) {
        for (const catPose of CAT_POSES) {
          for (const balloonStep of BALLOON_SAMPLES) {
            const scene = sceneFor(season, weeklyPercent, catPose, balloonStep)
            expect(scene.length < SCENE_SIZE_LIMIT).toBe(true)
            for (const markup of REFUSED_MARKUP) {
              expect(scene.includes(markup)).toBe(false)
            }
          }
        }
      }
    })
  }
})
