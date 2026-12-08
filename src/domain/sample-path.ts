// One FCFS single-server sample path, for the figures that draw a queue over time.
import { exponential, seeded } from '@/domain/random.ts'

export type Discipline = 'clockwork' | 'poisson'

export type Packet = { arrival: number; start: number; departure: number }

/**
 * Packets of a single-server FCFS queue. 'clockwork' is D/D/1 (arrivals every
 * 1/λ, service exactly Ts); 'poisson' is M/M/1 (exponential gaps and service).
 */
export function samplePath(opts: {
  discipline: Discipline
  lambda: number
  Ts: number
  count: number
  seed: number
  /** Time of the first arrival for the clockwork stream. */
  offset?: number
}): Packet[] {
  const { discipline, lambda, Ts, count, seed } = opts
  const rand = seeded(seed)
  const packets: Packet[] = []
  let t = discipline === 'clockwork' ? (opts.offset ?? 0) : 0
  let free = 0
  for (let i = 0; i < count; i++) {
    t +=
      discipline === 'clockwork'
        ? i === 0
          ? 0
          : 1 / lambda
        : exponential(rand, lambda)
    const service = discipline === 'clockwork' ? Ts : exponential(rand, 1 / Ts)
    const start = Math.max(t, free)
    free = start + service
    packets.push({ arrival: t, start, departure: free })
  }
  return packets
}

/** Mean wait in queue over a path, seconds. */
export function meanWait(packets: readonly Packet[]): number {
  if (packets.length === 0) return 0
  return packets.reduce((s, p) => s + (p.start - p.arrival), 0) / packets.length
}

/**
 * Streaming mean wait over a single-server FCFS sample path without allocating
 * packet objects. Matches meanWait(samplePath(opts)) for the same inputs.
 */
export function simulatedMeanWait(opts: {
  discipline: Discipline
  lambda: number
  Ts: number
  count: number
  seed: number
  offset?: number
}): number {
  const { discipline, lambda, Ts, count, seed } = opts
  if (count <= 0) return 0
  if (discipline === 'clockwork' && lambda * Ts <= 1) return 0
  const rand = seeded(seed)
  let t = discipline === 'clockwork' ? (opts.offset ?? 0) : 0
  let free = 0
  let waitSum = 0
  const invLambda = 1 / lambda
  for (let i = 0; i < count; i++) {
    t +=
      discipline === 'clockwork'
        ? i === 0
          ? 0
          : invLambda
        : -Math.log(1 - rand()) * invLambda
    const service = discipline === 'clockwork' ? Ts : -Math.log(1 - rand()) * Ts
    const start = t > free ? t : free
    free = start + service
    waitSum += start - t
  }
  return waitSum / count
}

/** N(t) as a step function: [time, count after that time]. */
export function occupancy(packets: readonly Packet[]): [number, number][] {
  const events: [number, number][] = []
  for (const p of packets) {
    events.push([p.arrival, 1])
    events.push([p.departure, -1])
  }
  // Departures before arrivals at equal times keep N from overshooting.
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const steps: [number, number][] = [[0, 0]]
  let n = 0
  for (const [t, d] of events) {
    n += d
    steps.push([t, n])
  }
  return steps
}
