// Fixed-cycle access and deterministic queues: D/D/1, M/D/1, TDMA.
import { pkWait } from '@/domain/mg1.ts'

/** D/D/1: arrivals every 1/λ, service Ts. No one ever waits while λTs < 1. */
export function dd1Wait(lambda: number, Ts: number): number {
  return lambda * Ts < 1 ? 0 : Infinity
}

/** M/M/1 mean wait ρTs/(1-ρ). */
export function mm1Wait(lambda: number, Ts: number): number {
  return pkWait(lambda, Ts, 1)
}

/**
 * TDMA station that owns one slot every `cycle` seconds (slots evenly spread).
 * A packet first waits for its slot boundary (cycle/2 on average), then queues
 * as M/D/1 with service time equal to the cycle.
 */
export function tdmaWait(lambda: number, cycle: number): number {
  return cycle / 2 + pkWait(lambda, cycle, 0)
}
