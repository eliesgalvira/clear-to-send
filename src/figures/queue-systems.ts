import { type QueueSpec } from '@/domain/queues.ts'

export type SystemId = 'mm1' | 'mmm' | 'mm1k' | 'mmmm' | 'mmmk'

export type QueueState = {
  system: SystemId
  A: number
  m: number
  q: number
  /** Service time, seconds. */
  Ts: number
}

export const systems: readonly {
  id: SystemId
  label: string
  /** Which knobs this system exposes. */
  m: 'one' | 'many'
  q: 'infinite' | 'zero' | 'finite'
}[] = [
  { id: 'mm1', label: 'M/M/1', m: 'one', q: 'infinite' },
  { id: 'mmm', label: 'M/M/m', m: 'many', q: 'infinite' },
  { id: 'mm1k', label: 'M/M/1/K', m: 'one', q: 'finite' },
  { id: 'mmmm', label: 'M/M/m/m', m: 'many', q: 'zero' },
  { id: 'mmmk', label: 'M/M/m/K', m: 'many', q: 'finite' },
]

export function systemOf(id: SystemId) {
  const s = systems.find((x) => x.id === id)
  if (s === undefined) throw new Error(`unknown system ${id}`)
  return s
}

/** Largest offered traffic the sliders allow; below m when the buffer is infinite. */
export function maxA(state: Pick<QueueState, 'system' | 'm'>): number {
  const s = systemOf(state.system)
  return s.q === 'infinite'
    ? Math.round((state.m - 0.02) * 100) / 100
    : Math.max(3, state.m * 1.5)
}

/** Bring m, q and A inside the ranges of the chosen system. */
export function normalize(state: QueueState): QueueState {
  const s = systemOf(state.system)
  const m = s.m === 'one' ? 1 : Math.max(2, state.m)
  const q =
    s.q === 'zero' ? 0 : s.q === 'finite' ? Math.max(1, state.q) : state.q
  const A = Math.min(state.A, maxA({ system: state.system, m }))
  return { ...state, m, q, A }
}

export function specOf(state: QueueState): QueueSpec {
  const s = systemOf(state.system)
  return {
    m: state.m,
    A: state.A,
    Ts: state.Ts,
    buffer:
      s.q === 'infinite'
        ? { kind: 'infinite' }
        : { kind: 'finite', q: s.q === 'zero' ? 0 : state.q },
  }
}

export type Preset = {
  id: string
  source: string
  question: string
  state: QueueState
}

export const presets: readonly Preset[] = [
  {
    id: 'final-2024-q1',
    source: 'Final 2024 Q1, Final 2021 Q1',
    question: 'M/M/1/K with λ = μ. Which statement holds?',
    state: { system: 'mm1k', A: 1, m: 1, q: 5, Ts: 0.01 },
  },
  {
    id: 'control-2021',
    source: 'Practical control 2021',
    question:
      'Three servers, a queue of 2, offered traffic 4 Er. Loss and waiting probability?',
    state: { system: 'mmmk', A: 4, m: 3, q: 2, Ts: 0.01 },
  },
  {
    id: 'labs-3-4',
    source: 'Labs 3 and 4',
    question: 'Ten servers at 7 Er, with an unlimited queue and with no queue.',
    state: { system: 'mmm', A: 7, m: 10, q: 0, Ts: 0.01 },
  },
  {
    id: 'lab-2',
    source: 'Lab 2',
    question: 'M/M/1 at ρ = 0.5 with Ts = 100 ms.',
    state: { system: 'mm1', A: 0.5, m: 1, q: 0, Ts: 0.1 },
  },
]
