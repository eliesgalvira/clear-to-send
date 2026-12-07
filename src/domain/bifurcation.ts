// Optimal bifurcation of one flow over two parallel links that already carry
// background traffic. Each link behaves as M/M/1, so a packet of the split
// flow sees a mean delay L / (C_i' - f_i) on link i, with C_i' = C_i - b_i the
// capacity the background traffic leaves free. Minimizing the flow's mean
// delay equalizes the marginal delays C_i' / (C_i' - f_i)² on the links in use.

export type Link = {
  /** Capacity, bit/s. */
  C: number
  /** Background traffic already on the link, bit/s. */
  background: number
}

export type SplitInput = {
  links: readonly [Link, Link]
  /** Flow to split, bit/s. */
  f: number
  /** Mean packet length, bits. */
  L: number
}

export type Split = {
  residual: [number, number]
  /** Flow above which the slower link starts carrying traffic, bit/s. */
  threshold: number
  /** Index of the link with the larger residual capacity. */
  fast: 0 | 1
  flows: [number, number]
  /** Packet rates λ_i = f_i / L. */
  rates: [number, number]
  /** Mean delay of the split flow's packets, seconds. */
  T: number
  feasible: boolean
}

export function residuals(links: readonly [Link, Link]): [number, number] {
  return [links[0].C - links[0].background, links[1].C - links[1].background]
}

/** Threshold flow f_u = C_fast' - sqrt(C_fast' C_slow'). */
export function thresholdFlow(r: readonly [number, number]): number {
  const hi = Math.max(r[0], r[1])
  const lo = Math.min(r[0], r[1])
  return hi - Math.sqrt(hi * lo)
}

/** Mean delay of the split flow for a given split, seconds. */
export function splitDelay(
  residual: readonly [number, number],
  flows: readonly [number, number],
  L: number,
): number {
  const f = flows[0] + flows[1]
  if (f <= 0) return 0
  let T = 0
  for (const i of [0, 1] as const) {
    const fi = flows[i]
    if (fi <= 0) continue
    const spare = residual[i] - fi
    if (spare <= 0) return Infinity
    T += (fi / f) * (L / spare)
  }
  return T
}

export function optimalSplit({ links, f, L }: SplitInput): Split {
  const residual = residuals(links)
  const fast: 0 | 1 = residual[0] >= residual[1] ? 0 : 1
  const slow: 0 | 1 = fast === 0 ? 1 : 0
  const threshold = thresholdFlow(residual)
  const flows: [number, number] = [0, 0]
  const feasible = f < residual[0] + residual[1]
  if (f <= threshold) {
    flows[fast] = f
  } else {
    // C_i' - f_i ∝ sqrt(C_i'): the spare capacity left on each link.
    const spare = residual[0] + residual[1] - f
    const roots = [Math.sqrt(residual[0]), Math.sqrt(residual[1])]
    const sum = (roots[0] ?? 0) + (roots[1] ?? 0)
    flows[fast] = residual[fast] - (spare * (roots[fast] ?? 0)) / sum
    flows[slow] = residual[slow] - (spare * (roots[slow] ?? 0)) / sum
  }
  return {
    residual,
    threshold,
    fast,
    flows,
    rates: [flows[0] / L, flows[1] / L],
    T: feasible ? splitDelay(residual, flows, L) : Infinity,
    feasible,
  }
}
