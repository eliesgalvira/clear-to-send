import { type Split, optimalSplit } from '@/domain/bifurcation.ts'

export type NetState = {
  /** Link capacities, bit/s. */
  C1: number
  C2: number
  /** Background flow C→D, packets per second, and the share sent over link 1. */
  lambdaCD: number
  share1: number
  /** Flow A→B to split, packets per second. */
  lambdaAB: number
  /** Packet length, bits. */
  L: number
}

export const exam2024: NetState = {
  C1: 1e6,
  C2: 0.5e6,
  lambdaCD: 500,
  share1: 0.8,
  lambdaAB: 700,
  L: 800,
}

export type Highlight = 'none' | 'residual' | 'threshold' | 'split'

export function solveNet(s: NetState): Split {
  const bCD = s.lambdaCD * s.L
  return optimalSplit({
    links: [
      { C: s.C1, background: bCD * s.share1 },
      { C: s.C2, background: bCD * (1 - s.share1) },
    ],
    f: s.lambdaAB * s.L,
    L: s.L,
  })
}
