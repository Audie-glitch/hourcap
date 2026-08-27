import { useEffect, useMemo, useState } from 'react'
import { autoPlace, blockAt, dropBlock, dropProject, remainingHours, totals, tryPlace, usedHours } from './engine'
import { sampleState } from './sample'
import { loadState, saveState } from './storage'
import {
  DAY_LABELS,
  HOUR_END,
  HOUR_START,
  PROJECT_COLORS,
  emptyState,
  formatHours,
  formatSpan,
  hoursList,
  isNonempty,
  nextColor,
  todayDayIndex,
  uid,
  type Block,
  type Project,
} from './types'
import './App.css'

type Pending =
  | { kind: 'none' }
  | { kind: 'remove-block'; id: string }
  | { kind: 'remove-project'; id: string }
  | { kind: 'clear' }
  | { kind: 'sample' }

type Notice = { text: string; tone: 'warn' | 'ok' } | null

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#0c1218" />
      <circle cx="16" cy="17" r="10" fill="#141c24" stroke="#2a3540" strokeWidth="1.4" />
      <rect x="11" y="4.2" width="10" height="3.1" rx="1.2" fill="#e0b04a" />
      <line x1="16" y1="17" x2="16" y2="9.2" stroke="#e8eef4" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="16" y1="17" x2="21.4" y2="19.6" stroke="#8a97a4" strokeWidth="1.25" strokeLinecap="round" />
      <circle cx="16" cy="17" r="1.25" fill="#e0b04a" />
    </svg>
  )
}

function findProject(projects: Project[], id: string | null): Project | null {
  if (!id) return null
  return projects.find((project) => project.id === id) ?? null
}

function findBlock(blocks: Block[], id: string | null): Block | null {
  if (!id) return null
  return blocks.find((block) => block.id === id) ?? null
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [pending, setPending] = useState<Pending>({ kind: 'none' })
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const [projName, setProjName] = useState('')
  const [projCap, setProjCap] = useState('8')
  const [projColor, setProjColor] = useState<string>(PROJECT_COLORS[0])
  const [blockProject, setBlockProject] = useState('')
  const [blockDay, setBlockDay] = useState(0)
  const [blockStart, setBlockStart] = useState(HOUR_START)
  const [blockDuration, setBlockDuration] = useState(1)
  const hours = useMemo(() => hoursList(), [])
  const today = todayDayIndex()
  const summary = totals(state)

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    if (pending.kind === 'none') return
    const timer = window.setTimeout(() => setPending({ kind: 'none' }), 4000)
    return () => window.clearTimeout(timer)
  }, [pending])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const activeProjectId =
    selectedProjectId && state.projects.some((project) => project.id === selectedProjectId)
      ? selectedProjectId
      : (state.projects[0]?.id ?? '')

  const formProjectId =
    blockProject && state.projects.some((project) => project.id === blockProject)
      ? blockProject
      : (state.projects[0]?.id ?? '')

  const selectedBlock = findBlock(state.blocks, selectedBlockId)
  const selectedBlockProject = selectedBlock ? findProject(state.projects, selectedBlock.projectId) : null

  function flash(text: string, tone: 'warn' | 'ok' = 'warn') {
    setNotice({ text, tone })
  }

  function resetPending() {
    setPending({ kind: 'none' })
  }

  function requestSample() {
    if (!isNonempty(state) || pending.kind === 'sample') {
      const next = sampleState()
      setState(next)
      setSelectedProjectId(next.projects[2]?.id ?? next.projects[0]?.id ?? '')
      setBlockProject(next.projects[2]?.id ?? '')
      setSelectedBlockId(null)
      resetPending()
      flash('Sample week loaded. Client A 12/20, Client B 3/8, Side project 0/4.', 'ok')
      return
    }
    setPending({ kind: 'sample' })
  }

  function requestClear() {
    if (!isNonempty(state)) return
    if (pending.kind === 'clear') {
      setState(emptyState())
      setSelectedProjectId('')
      setBlockProject('')
      setSelectedBlockId(null)
      resetPending()
      return
    }
    setPending({ kind: 'clear' })
  }

  function requestRemoveProject(id: string) {
    if (pending.kind === 'remove-project' && pending.id === id) {
      setState(dropProject(state, id))
      if (selectedProjectId === id) setSelectedProjectId('')
      if (blockProject === id) setBlockProject('')
      if (selectedBlock?.projectId === id) setSelectedBlockId(null)
      resetPending()
      return
    }
    setPending({ kind: 'remove-project', id })
  }

  function requestRemoveBlock(id: string) {
    if (pending.kind === 'remove-block' && pending.id === id) {
      setState(dropBlock(state, id))
      if (selectedBlockId === id) setSelectedBlockId(null)
      resetPending()
      return
    }
    setPending({ kind: 'remove-block', id })
  }

  function submitProject() {
    const name = projName.trim()
    const capHours = Number(projCap)
    if (!name) {
      flash('Name the project first.')
      return
    }
    if (!Number.isFinite(capHours) || capHours < 1) {
      flash('Cap must be at least 1 hour.')
      return
    }
    const project: Project = {
      id: uid(),
      name,
      color: projColor,
      capHours: Math.round(capHours),
    }
    setState({ ...state, projects: [...state.projects, project] })
    setProjName('')
    setProjCap('8')
    setProjColor(nextColor([...state.projects, project]))
    setSelectedProjectId(project.id)
    setBlockProject(project.id)
    resetPending()
  }

  function placeDraft(projectId: string, day: number, startHour: number, durationHours: number) {
    const result = tryPlace(state, { projectId, day, startHour, durationHours })
    if (!result.ok) {
      flash(result.message)
      return
    }
    setState({ ...state, blocks: [...state.blocks, result.block] })
    setSelectedBlockId(result.block.id)
    setSelectedProjectId(projectId)
    resetPending()
    setNotice(null)
  }

  function submitBlock() {
    if (!formProjectId) {
      flash('Add a project first.')
      return
    }
    placeDraft(formProjectId, blockDay, blockStart, blockDuration)
  }

  function onSlotClick(day: number, hour: number) {
    const hit = blockAt(state.blocks, day, hour)
    if (hit) {
      setSelectedBlockId(hit.id)
      setSelectedProjectId(hit.projectId)
      setBlockProject(hit.projectId)
      setBlockDay(hit.day)
      setBlockStart(hit.startHour)
      return
    }
    if (!activeProjectId) {
      flash('Add a project first.')
      return
    }
    placeDraft(activeProjectId, day, hour, 1)
  }

  function runAutoPlace(projectId: string) {
    const result = autoPlace(state, projectId)
    setState(result.state)
    setSelectedProjectId(projectId)
    resetPending()
    flash(result.message, result.placed > 0 ? 'ok' : 'warn')
  }

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <Mark />
          <div>
            <h1>HourCap</h1>
            <p className="tag">The week ends when the cap does.</p>
          </div>
        </div>
        <div className="tools">
          <button
            type="button"
            className={pending.kind === 'sample' ? 'ghost warn' : 'ghost'}
            onClick={requestSample}
          >
            {pending.kind === 'sample' ? 'Sure?' : 'Sample'}
          </button>
          <button
            type="button"
            className={pending.kind === 'clear' ? 'ghost warn' : 'ghost danger'}
            onClick={requestClear}
            disabled={!isNonempty(state)}
          >
            {pending.kind === 'clear' ? 'Sure?' : 'Clear'}
          </button>
        </div>
      </header>

      <p className="blurb">
        Hard weekly hour caps per project. Place blocks on the week, or auto-fill leftover hours into the next
        empty weekday slots. Caps never overflow. {summary.used}/{summary.cap || 0}h of project caps are on the
        board.
      </p>

      {notice ? (
        <p className={notice.tone === 'ok' ? 'notice ok' : 'notice'} role="status">
          {notice.text}
        </p>
      ) : null}

      <section className="projects" aria-label="Projects">
        <p className="kicker">Projects</p>
        {state.projects.length === 0 ? (
          <p className="blurb">Load the sample week or add a project to start capping hours.</p>
        ) : null}
        {state.projects.map((project) => {
          const used = usedHours(state.blocks, project.id)
          const remain = remainingHours(project, state.blocks)
          const ratio = project.capHours > 0 ? Math.min(100, (used / project.capHours) * 100) : 0
          const selected = project.id === activeProjectId
          const armed = pending.kind === 'remove-project' && pending.id === project.id
          return (
            <article
              key={project.id}
              className={selected ? 'project-card on' : 'project-card'}
              onClick={() => setSelectedProjectId(project.id)}
            >
              <span className="swatch" style={{ background: project.color }} />
              <div className="project-meta">
                <strong>{project.name}</strong>
                <span className="used">
                  {used}/{project.capHours}
                </span>
                <span className={remain === 0 ? 'remain full' : 'remain'}>
                  {remain === 0 ? 'cap full' : `${formatHours(remain)} remaining`}
                </span>
              </div>
              <div className="project-actions">
                <button
                  type="button"
                  className="tiny"
                  onClick={(event) => {
                    event.stopPropagation()
                    runAutoPlace(project.id)
                  }}
                >
                  Auto-place
                </button>
                <button
                  type="button"
                  className={armed ? 'tiny warn' : 'tiny danger'}
                  onClick={(event) => {
                    event.stopPropagation()
                    requestRemoveProject(project.id)
                  }}
                >
                  {armed ? 'Sure?' : 'Remove'}
                </button>
              </div>
              <div className={remain === 0 ? 'meter full' : 'meter'} aria-hidden="true">
                <span style={{ width: `${ratio}%`, background: project.color }} />
              </div>
            </article>
          )
        })}
      </section>

      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault()
          submitProject()
        }}
      >
        <p className="kicker">Add project</p>
        <div className="composer-grid">
          <label>
            Name
            <input
              type="text"
              value={projName}
              onChange={(event) => setProjName(event.target.value)}
              placeholder="Client C"
            />
          </label>
          <label>
            Cap hours
            <input
              type="number"
              min={1}
              max={70}
              step={1}
              value={projCap}
              onChange={(event) => setProjCap(event.target.value)}
            />
          </label>
          <label>
            Color
            <div className="colors">
              {PROJECT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={projColor === color ? 'chip on' : 'chip'}
                  style={{ background: color }}
                  aria-label={color}
                  onClick={() => setProjColor(color)}
                />
              ))}
            </div>
          </label>
          <button type="submit" className="solid">
            Add project
          </button>
        </div>
      </form>

      <section className="week-wrap" aria-label="Week grid">
        <div className="week">
          <div className="week-head">Hour</div>
          {DAY_LABELS.map((label, day) => (
            <div
              key={label}
              className={`week-head${day === today ? ' today' : ''}${day >= 5 ? ' weekend' : ''}`}
            >
              {label}
            </div>
          ))}
          {hours.map((hour) => (
            <div key={`row-${hour}`} style={{ display: 'contents' }}>
              <div className="hour-label">{hour}:00</div>
              {DAY_LABELS.map((label, day) => {
                const block = blockAt(state.blocks, day, hour)
                const project = block ? findProject(state.projects, block.projectId) : null
                const isStart = Boolean(block && block.startHour === hour)
                const on = Boolean(block && block.id === selectedBlockId)
                return (
                  <button
                    key={`${label}-${hour}`}
                    type="button"
                    className={`slot${block ? ' filled' : ''}${on ? ' on' : ''}${day >= 5 ? ' weekend' : ''}`}
                    style={block && project ? { background: project.color } : undefined}
                    onClick={() => onSlotClick(day, hour)}
                    title={
                      block && project
                        ? `${project.name} · ${DAY_LABELS[block.day]} ${formatSpan(block.startHour, block.durationHours)}`
                        : `Empty ${label} ${hour}:00 — click to place 1h`
                    }
                  >
                    {isStart && project ? project.name : ''}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </section>

      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault()
          submitBlock()
        }}
      >
        <p className="kicker">Add block</p>
        <div className="block-grid">
          <label>
            Project
            <select value={formProjectId} onChange={(event) => setBlockProject(event.target.value)}>
              {state.projects.length === 0 ? <option value="">No projects</option> : null}
              {state.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name} · {formatHours(remainingHours(project, state.blocks))} left
                </option>
              ))}
            </select>
          </label>
          <label>
            Day
            <select value={blockDay} onChange={(event) => setBlockDay(Number(event.target.value))}>
              {DAY_LABELS.map((label, day) => (
                <option key={label} value={day}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Start
            <select value={blockStart} onChange={(event) => setBlockStart(Number(event.target.value))}>
              {hours.map((hour) => (
                <option key={hour} value={hour}>
                  {hour}:00
                </option>
              ))}
            </select>
          </label>
          <label>
            Duration
            <input
              type="number"
              min={1}
              max={HOUR_END - HOUR_START}
              step={1}
              value={blockDuration}
              onChange={(event) => setBlockDuration(Number(event.target.value))}
            />
          </label>
          <button type="submit" className="solid" disabled={state.projects.length === 0}>
            Place
          </button>
        </div>
      </form>

      {selectedBlock && selectedBlockProject ? (
        <aside className="detail">
          <div>
            <p className="kicker">Selected block</p>
            <h2>{selectedBlockProject.name}</h2>
            <p className="when">
              {DAY_LABELS[selectedBlock.day]} {formatSpan(selectedBlock.startHour, selectedBlock.durationHours)} ·{' '}
              {formatHours(selectedBlock.durationHours)}
            </p>
          </div>
          <button
            type="button"
            className={
              pending.kind === 'remove-block' && pending.id === selectedBlock.id ? 'ghost warn' : 'ghost danger'
            }
            onClick={() => requestRemoveBlock(selectedBlock.id)}
          >
            {pending.kind === 'remove-block' && pending.id === selectedBlock.id ? 'Sure?' : 'Remove'}
          </button>
        </aside>
      ) : null}

      <p className="foot">Local week planner · hourcap-v1 · no calendar sync</p>
    </div>
  )
}
