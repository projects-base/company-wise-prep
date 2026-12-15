import type { AcademyOverview, MissionResult, ModuleSummary } from '../api'
import { REFACTORS } from './refactors.ts'
import { SIMS } from './sims.ts'
import { STAGES, type Stage } from './stages.ts'

/**
 * Everything the Game shows about you, worked out from real progress: lessons done, questions done and mission stars.
 * Nothing is stored here, so it can never disagree with the Academy or the question bank.
 */

export type MissionKind = 'lesson' | 'sim' | 'fix' | 'code' | 'boss'

const LESSON_XP = 100
const CODE_XP = 60
const BOSS_XP = 80
const STAR_XP = 20
const DRILL_STAR_XP = 10
export const MAX_STARS = 3

/** A stage opens once you pass the system mission before it, or have finished half of that stage's lessons. */
const OPEN_BY_LESSONS = 0.5

/** Play alone can't promote you: your rank may run at most this far ahead of your lessons. */
const RANK_LEAD = 0.15
export const RANKS = ['Intern', 'Junior engineer', 'Engineer', 'Senior engineer', 'Architect']
const RANK_AT = [0, 0.15, 0.4, 0.65, 0.9]

export interface Skill {
  name: string
  points: number
  max: number
  /** What raises it, in plain words. */
  how: string
}

export interface StageProgress {
  stage: Stage
  open: boolean
  lessons: ModuleSummary[]
  lessonsDone: number
  points: number
  max: number
}

export interface GameState {
  stages: StageProgress[]
  skills: Skill[]
  xp: number
  maxXp: number
  users: number
  rank: number
  /** True when the rank is held back because too few lessons are done. */
  rankNeedsLessons: boolean
  stars: (mission: string) => number
  /** The stage you are working on: the first open one that isn't complete. */
  current: StageProgress
}

const SKILLS: { name: string; tracks: string[]; how: string; sims?: boolean; fixes?: boolean; code?: boolean; bosses?: boolean }[] = [
  { name: 'Java and the JVM', tracks: ['J', 'A'], how: 'Java lessons' },
  { name: 'Concurrency', tracks: ['B'], how: 'Concurrency lessons' },
  { name: 'Coding and DSA', tracks: ['C', 'T'], how: 'DSA lessons and Code it missions', code: true },
  { name: 'Spring and APIs', tracks: ['D', 'W'], how: 'Spring and web lessons' },
  { name: 'SOLID and patterns', tracks: ['E'], how: 'LLD lessons and Fix the codebase missions', fixes: true },
  { name: 'Databases and SQL', tracks: ['Q'], how: 'Database lessons' },
  { name: 'System design', tracks: ['F', 'S'], how: 'Design lessons and Run the system missions', sims: true },
  { name: 'Running in production', tracks: ['I', 'L'], how: 'Building block and lifecycle lessons' },
  { name: 'AI engineering', tracks: ['G', 'P'], how: 'AI lessons and project milestones' },
  { name: 'Building and interviews', tracks: ['H', 'K', 'R'], how: 'Interview lessons, the capstone and Boss interviews', bosses: true },
]

const USERS_START = 10
const USERS_GROWTH = 6 // powers of ten from the first users to the last

const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0)

export function gameState(academy: AcademyOverview, doneQuestions: Set<string>, results: MissionResult[]): GameState {
  const byMission = new Map(results.map((r) => [r.mission, r.stars]))
  const stars = (mission: string) => byMission.get(mission) ?? 0
  const modules = academy.tracks.flatMap((t) => t.modules).filter((m) => m.written)
  const path = new Map((academy.paths[0]?.modules ?? []).map((id, i) => [id, i]))
  const order = (m: ModuleSummary) => path.get(m.id) ?? Number.MAX_SAFE_INTEGER

  const lessonPoints = (ms: ModuleSummary[]) => sum(ms.map((m) => (m.done ? LESSON_XP : 0) + stars(`drill:${m.id}`) * DRILL_STAR_XP))
  const lessonMax = (ms: ModuleSummary[]) => sum(ms.map((m) => LESSON_XP + (m.quizzes > 0 ? MAX_STARS * DRILL_STAR_XP : 0)))
  const starPoints = (ids: string[]) => sum(ids.map((id) => stars(id) * STAR_XP))
  const starMax = (ids: string[]) => ids.length * MAX_STARS * STAR_XP
  const donePoints = (slugs: string[], xp: number) => slugs.filter((s) => doneQuestions.has(s)).length * xp

  const stages: StageProgress[] = []
  for (const stage of STAGES) {
    const lessons = modules.filter((m) => m.level === stage.n).sort((a, b) => order(a) - order(b))
    const missions = [...SIMS.filter((s) => s.stage === stage.n).map((s) => `sim:${s.id}`), ...REFACTORS.filter((r) => r.stage === stage.n).map((r) => `fix:${r.id}`)]
    const before = stages.at(-1)
    const passed = !before
      || SIMS.filter((s) => s.stage === before.stage.n).every((s) => stars(`sim:${s.id}`) > 0)
      || before.lessonsDone >= before.lessons.length * OPEN_BY_LESSONS
    stages.push({
      stage, lessons, lessonsDone: lessons.filter((m) => m.done).length,
      open: passed && (before?.open ?? true),
      points: lessonPoints(lessons) + starPoints(missions) + donePoints(stage.code, CODE_XP) + donePoints(stage.bosses, BOSS_XP),
      max: lessonMax(lessons) + starMax(missions) + stage.code.length * CODE_XP + stage.bosses.length * BOSS_XP,
    })
  }

  const simIds = SIMS.map((s) => `sim:${s.id}`)
  const fixIds = REFACTORS.map((r) => `fix:${r.id}`)
  const code = STAGES.flatMap((s) => s.code)
  const bosses = STAGES.flatMap((s) => s.bosses)
  const skills = SKILLS.map((s) => {
    const own = modules.filter((m) => s.tracks.includes(m.trackId))
    return {
      name: s.name, how: s.how,
      points: lessonPoints(own) + (s.sims ? starPoints(simIds) : 0) + (s.fixes ? starPoints(fixIds) : 0)
        + (s.code ? donePoints(code, CODE_XP) : 0) + (s.bosses ? donePoints(bosses, BOSS_XP) : 0),
      max: lessonMax(own) + (s.sims ? starMax(simIds) : 0) + (s.fixes ? starMax(fixIds) : 0)
        + (s.code ? code.length * CODE_XP : 0) + (s.bosses ? bosses.length * BOSS_XP : 0),
    }
  })

  const xp = sum(stages.map((s) => s.points))
  const maxXp = Math.max(1, sum(stages.map((s) => s.max)))
  const share = xp / maxXp
  const lessonShare = modules.filter((m) => m.done).length / Math.max(1, modules.length)
  const rankOf = (x: number) => RANK_AT.filter((at) => x >= at).length - 1
  const rank = rankOf(Math.min(share, lessonShare + RANK_LEAD))
  return {
    stages, skills, xp, maxXp, stars, rank,
    rankNeedsLessons: rankOf(share) > rank,
    users: Math.round(USERS_START * 10 ** (USERS_GROWTH * share)),
    current: stages.find((s) => s.open && s.points < s.max) ?? stages[stages.length - 1],
  }
}

export const compact = (n: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
