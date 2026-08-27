export type Project = {
  id: string
  name: string
  color: string
  capHours: number
}

export type Block = {
  id: string
  projectId: string
  day: number
  startHour: number
  durationHours: number
}

export type AppState = {
  projects: Project[]
  blocks: Block[]
}

export type DraftBlock = {
  projectId: string
  day: number
  startHour: number
  durationHours: number
}

export const PROJECT_COLORS = [
  '#3ecfc0',
  '#e88a5a',
  '#9b8cff',
  '#e0b04a',
  '#6cb6ff',
  '#e07090',
] as const

export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

export const HOUR_START = 8
export const HOUR_END = 18
export const WEEKDAY_COUNT = 5

export function emptyState(): AppState {
  return { projects: [], blocks: [] }
}

export function uid(): string {
  return crypto.randomUUID()
}

export function nextColor(projects: Project[]): string {
  return PROJECT_COLORS[projects.length % PROJECT_COLORS.length]
}

export function isNonempty(state: AppState): boolean {
  return state.projects.length > 0 || state.blocks.length > 0
}

export function hoursList(): number[] {
  const hours: number[] = []
  for (let hour = HOUR_START; hour < HOUR_END; hour += 1) hours.push(hour)
  return hours
}

export function formatHours(value: number): string {
  return `${value}h`
}

export function formatClock(hour: number): string {
  return `${hour}:00`
}

export function formatSpan(startHour: number, durationHours: number): string {
  return `${formatClock(startHour)}–${formatClock(startHour + durationHours)}`
}

export function todayDayIndex(): number {
  return (new Date().getDay() + 6) % 7
}
