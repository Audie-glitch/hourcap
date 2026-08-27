import { HOUR_END, HOUR_START, emptyState, type AppState, type Block, type Project } from './types'

export const STORAGE_KEY = 'hourcap-v1'

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function asPositiveHours(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

function asIntIn(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : null
}

function asProject(value: unknown): Project | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<Project>
  if (!isString(row.id) || !isString(row.name) || !isString(row.color)) return null
  const capHours = asPositiveHours(row.capHours)
  if (capHours === null) return null
  const name = row.name.trim()
  if (!name) return null
  return { id: row.id, name, color: row.color, capHours }
}

function asBlock(value: unknown, projectIds: Set<string>): Block | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<Block>
  if (!isString(row.id) || !isString(row.projectId)) return null
  if (!projectIds.has(row.projectId)) return null
  const day = asIntIn(row.day, 0, 6)
  const startHour = asIntIn(row.startHour, HOUR_START, HOUR_END - 1)
  const durationHours = asIntIn(row.durationHours, 1, HOUR_END - HOUR_START)
  if (day === null || startHour === null || durationHours === null) return null
  if (startHour + durationHours > HOUR_END) return null
  return { id: row.id, projectId: row.projectId, day, startHour, durationHours }
}

function occupies(block: Block, day: number, hour: number): boolean {
  return block.day === day && hour >= block.startHour && hour < block.startHour + block.durationHours
}

function withoutOverlap(blocks: Block[]): Block[] {
  const kept: Block[] = []
  for (const block of blocks) {
    let clash = false
    for (let offset = 0; offset < block.durationHours; offset += 1) {
      const hour = block.startHour + offset
      if (kept.some((row) => occupies(row, block.day, hour))) {
        clash = true
        break
      }
    }
    if (!clash) kept.push(block)
  }
  return kept
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.blocks)) return emptyState()
    const projects = parsed.projects.map(asProject).filter((row): row is Project => row !== null)
    const ids = new Set(projects.map((row) => row.id))
    const blocks = withoutOverlap(
      parsed.blocks.map((row) => asBlock(row, ids)).filter((row): row is Block => row !== null),
    )
    return { projects, blocks }
  } catch {
    return emptyState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ projects: state.projects, blocks: state.blocks }))
}
