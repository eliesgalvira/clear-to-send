// Semi-Markov single-server results: Pollaczek-Khinchin and non-preemptive
// priorities. Service variability enters only through E[S²] = Ts²(1 + CV²).

/** Mean wait of M/G/1 (Pollaczek-Khinchin). cv2 = σ²/Ts². */
export function pkWait(lambda: number, Ts: number, cv2: number): number {
  const rho = lambda * Ts
  if (rho >= 1) return Infinity
  return (rho * Ts * (1 + cv2)) / (2 * (1 - rho))
}

export type PriorityClass = { lambda: number; Ts: number; cv2: number }

/**
 * Non-preemptive priorities, classes listed from highest priority to lowest.
 * W0 = ½ Σ λ_i E[S_i²] is the mean residual service seen by any arrival;
 * W0/ρ is the residual seen by an arrival that finds the server busy.
 */
export function nonPreemptive(classes: PriorityClass[]): {
  W0: number
  rho: number
  residualIfBusy: number
  Tw: number[]
} {
  const W0 =
    0.5 * classes.reduce((s, c) => s + c.lambda * c.Ts * c.Ts * (1 + c.cv2), 0)
  const rho = classes.reduce((s, c) => s + c.lambda * c.Ts, 0)
  const Tw: number[] = []
  let above = 0
  for (const c of classes) {
    const withThis = above + c.lambda * c.Ts
    Tw.push(W0 / ((1 - above) * (1 - withThis)))
    above = withThis
  }
  return { W0, rho, residualIfBusy: W0 / rho, Tw }
}
