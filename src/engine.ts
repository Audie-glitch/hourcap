import {
  HOUR_END,
  HOUR_START,
  WEEKDAY_COUNT,
  formatHours,
  uid,
  type AppState,
  type Block,
  type DraftBlock,
  type Project,
} from './types'

export type PlaceFail = {
  ok: false
  remaining: number
  message: string
}

export type PlaceOk = {
  ok: true
  block: Block
}

export type PlaceResult = PlaceOk | PlaceFail

export type AutoPlaceResult = {
  state: AppState
  placed: number
  remaining: number
  message: string
}

export function usedHours(blocks: Block[], projectId: string): number {
  let total = 0
  for (const block of blocks) {
    if (block.projectId === projectId) total += block.durationHours
  }
  return total
}

export function remainingHours(project: Project, blocks: Block[]): number {
  return Math.max(0, project.capHours - usedHours(blocks, project.id))
}

export function occupies(block: Block, day: number, hour: number): boolean {
  return block.day === day && hour >= block.startHour && hour < block.startHour + block.durationHours
}

export function blockAt(blocks: Block[], day: number, hour: number): Block | null {
  return blocks.find((block) => occupies(block, day, hour)) ?? null
}

export function projectById(projects: Project[], id: string): Project | undefined {
  return projects.find((project) => project.id === id)
}

function isInt(value: number): boolean {
  return Number.isInteger(value) && Number.isFinite(value)
}

export function tryPlace(state: AppState, draft: DraftBlock): PlaceResult {
  const project = projectById(state.projects, draft.projectId)
  if (!project) {
    return { ok: false, remaining: 0, message: 'Pick a project first.' }
  }

  const remaining = remainingHours(project, state.blocks)

  if (!isInt(draft.day) || draft.day < 0 || draft.day > 6) {
    return { ok: false, remaining, message: 'Pick a day of the week.' }
  }
  if (!isInt(draft.startHour) || !isInt(draft.durationHours)) {
    return { ok: false, remaining, message: 'Start and duration must be whole hours.' }
  }
  if (draft.durationHours < 1) {
    return { ok: false, remaining, message: 'Duration must be at least 1 hour.' }
  }
  if (draft.startHour < HOUR_START || draft.startHour + draft.durationHours > HOUR_END) {
    return {
      ok: false,
      remaining,
      message: `Block would run past ${HOUR_END}:00. Stay inside ${HOUR_START}:00–${HOUR_END}:00.`,
    }
  }
  if (draft.durationHours > remaining) {
    return {
      ok: false,
      remaining,
      message: `${project.name} has ${formatHours(remaining)} remaining (${usedHours(state.blocks, project.id)}/${project.capHours}). A ${formatHours(draft.durationHours)} block would overflow the cap.`,
    }
  }

  for (let offset = 0; offset < draft.durationHours; offset += 1) {
    const hour = draft.startHour + offset
    if (blockAt(state.blocks, draft.day, hour)) {
      return { ok: false, remaining, message: `${formatClockSafe(hour)} is already filled.` }
    }
  }

  return {
    ok: true,
    block: {
      id: uid(),
      projectId: draft.projectId,
      day: draft.day,
      startHour: draft.startHour,
      durationHours: draft.durationHours,
    },
  }
}

function formatClockSafe(hour: number): string {
  return `${hour}:00`
}

export function autoPlace(state: AppState, projectId: string): AutoPlaceResult {
  const project = projectById(state.projects, projectId)
  if (!project) {
    return { state, placed: 0, remaining: 0, message: 'Pick a project first.' }
  }

  let left = remainingHours(project, state.blocks)
  if (left <= 0) {
    return {
      state,
      placed: 0,
      remaining: 0,
      message: `${project.name} is at the cap (${project.capHours}/${project.capHours}). 0h remaining.`,
    }
  }

  const next = [...state.blocks]
  let placed = 0

  for (let day = 0; day < WEEKDAY_COUNT && left > 0; day += 1) {
    for (let hour = HOUR_START; hour < HOUR_END && left > 0; hour += 1) {
      if (blockAt(next, day, hour)) continue
      next.push({
        id: uid(),
        projectId,
        day,
        startHour: hour,
        durationHours: 1,
      })
      left -= 1
      placed += 1
    }
  }

  if (placed === 0) {
    return {
      state,
      placed: 0,
      remaining: left,
      message: 'No empty weekday slots left. Weekend stays untouched.',
    }
  }

  return {
    state: { ...state, blocks: next },
    placed,
    remaining: left,
    message: `Placed ${formatHours(placed)} on ${project.name}. ${formatHours(left)} remaining.`,
  }
}

export function dropProject(state: AppState, projectId: string): AppState {
  return {
    projects: state.projects.filter((project) => project.id !== projectId),
    blocks: state.blocks.filter((block) => block.projectId !== projectId),
  }
}

export function dropBlock(state: AppState, blockId: string): AppState {
  return {
    ...state,
    blocks: state.blocks.filter((block) => block.id !== blockId),
  }
}

export function totals(state: AppState): { used: number; cap: number } {
  let used = 0
  let cap = 0
  for (const project of state.projects) {
    used += usedHours(state.blocks, project.id)
    cap += project.capHours
  }
  return { used, cap }
}
