import { uid, type AppState } from './types'

export function sampleState(): AppState {
  const clientA = uid()
  const clientB = uid()
  const side = uid()
  return {
    projects: [
      { id: clientA, name: 'Client A', color: '#3ecfc0', capHours: 20 },
      { id: clientB, name: 'Client B', color: '#e88a5a', capHours: 8 },
      { id: side, name: 'Side project', color: '#9b8cff', capHours: 4 },
    ],
    blocks: [
      { id: uid(), projectId: clientA, day: 0, startHour: 8, durationHours: 4 },
      { id: uid(), projectId: clientA, day: 1, startHour: 8, durationHours: 4 },
      { id: uid(), projectId: clientA, day: 2, startHour: 8, durationHours: 4 },
      { id: uid(), projectId: clientB, day: 3, startHour: 8, durationHours: 3 },
    ],
  }
}
