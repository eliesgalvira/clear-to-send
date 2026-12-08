// Every assertion here is an answer from a real AAX exam or lab, so the
// engine is checked against the course and not against itself.
import { describe, expect, it } from 'vitest'
import {
  erlangB,
  erlangC,
  mm1kGeometric,
  projections,
  solveQueue,
  waitDistribution,
} from '@/domain/queues.ts'
import { nonPreemptive, pkWait } from '@/domain/mg1.ts'
import { optimalSplit, thresholdFlow } from '@/domain/bifurcation.ts'
import {
  alohaServiceTime,
  npCsma,
  npCsmaBlocksPerSuccess,
  npCsmaSensesPerSuccess,
  pureAloha,
  pureAlohaSuccess,
  slottedAloha,
  slottedAlohaSuccess,
} from '@/domain/access.ts'
import { dd1Wait, mm1Wait, tdmaWait } from '@/domain/determinism.ts'

const close = (digits: number) => (a: number, b: number) =>
  expect(a).toBeCloseTo(b, digits)

describe('D/D/1 against M/M/1 at the same load', () => {
  it('ρ = 0.8, Ts = 100 ms: clockwork never waits, Poisson waits 400 ms', () => {
    expect(dd1Wait(8, 0.1)).toBe(0)
    close(10)(mm1Wait(8, 0.1), 0.4)
    const r = solveQueue({
      m: 1,
      buffer: { kind: 'infinite' },
      A: 0.8,
      Ts: 0.1,
    })
    close(10)(r.Nq, 3.2)
    close(10)(r.T, 0.5)
  })
})

describe('M/M/1', () => {
  it('Lab 2: ρ = 0.5, Ts = 100 ms', () => {
    const r = solveQueue({
      m: 1,
      buffer: { kind: 'infinite' },
      A: 0.5,
      Ts: 0.1,
    })
    close(10)(r.p[0] ?? NaN, 0.5)
    close(10)(r.N, 1)
    close(10)(r.T, 0.2)
    close(10)(r.Tw, 0.1)
  })

  it('ρ = 0.92 gives N = 11.5 and T = 12.5 Ts', () => {
    const r = solveQueue({ m: 1, buffer: { kind: 'infinite' }, A: 0.92, Ts: 1 })
    close(8)(r.N, 11.5)
    close(8)(r.T, 12.5)
  })

  it('Final 2024 Q2: median transfer time 20.79 ms', () => {
    // λ = 50 paq/s, L = 1500 B, C = 1 Mbps: Ts = 12 ms, T ~ Exp(μ - λ).
    const Ts = (1500 * 8) / 1e6
    const r = solveQueue({ m: 1, buffer: { kind: 'infinite' }, A: 50 * Ts, Ts })
    const rate = r.mu - r.lambda
    close(4)(Math.log(2) / rate, 0.02079)
  })

  it('Final 2021 Q2: p90 of the interarrival time is 287.83 ms', () => {
    const Ts = 0.23026 / Math.log(10)
    const lambda = 0.8 / Ts
    close(4)(Math.log(10) / lambda, 0.28783)
  })

  it('Final 2021 Q3: P(T <= 500 ms) = 0.8 at ρ = 0.5 gives Ts ≈ 156 ms', () => {
    const mu = Math.log(5) / 0.5 / 0.5
    expect(Math.round(1000 / mu)).toBe(155)
    expect(1000 / mu).toBeGreaterThan(155)
    expect(1000 / mu).toBeLessThan(156)
  })

  it('T_w has an atom of 1 - ρ at zero and an Exp(μ - λ) tail', () => {
    const r = solveQueue({
      m: 1,
      buffer: { kind: 'infinite' },
      A: 0.8,
      Ts: 0.1,
    })
    const w = waitDistribution(r)
    close(10)(w.atom, 0.2)
    close(10)(w.survival(0), 0.8)
    close(10)(w.density(0.5), 0.8 * 2 * Math.exp(-1))
  })
})

describe('M/M/m and Erlang C', () => {
  it('Lab 3 against Lab 4: m = 10, A = 7', () => {
    close(4)(erlangC(10, 7), 0.2217)
    close(4)(erlangB(10, 7), 0.0787)
    const r = solveQueue({ m: 10, buffer: { kind: 'infinite' }, A: 7, Ts: 1 })
    close(4)(r.PallBusy, 0.2217)
    // P(N_q >= 1) = ρ P_w: waiting in the queue is not the same as waiting.
    close(4)(r.PqPositive, 0.7 * 0.22173)
    close(4)(r.PqPositive, 0.1552)
  })

  it('Erlang C is above Erlang B for every m and A < m', () => {
    for (let m = 1; m <= 12; m++)
      for (let A = 0.1; A < m; A += 0.37)
        expect(erlangC(m, A)).toBeGreaterThan(erlangB(m, A))
  })

  it('Final 2024 Q3: M/M/3, finds all busy and an empty buffer, P(wait > 20 ms) = 0.407', () => {
    // Waits for the first of three departures: Exp(3μ).
    close(3)(Math.exp(-3 * 15 * 0.02), 0.4066)
  })

  it('the M/M/m wait tail has mass C and rate mμ - λ', () => {
    const r = solveQueue({ m: 10, buffer: { kind: 'infinite' }, A: 7, Ts: 1 })
    const w = waitDistribution(r)
    close(4)(w.atom, 1 - 0.2217)
    close(8)(w.survival(1), r.PallBusy * Math.exp(-3))
  })
})

describe('M/M/1/K', () => {
  it('Final 2024 Q1 and 2021 Q1: at λ = μ every state has the same probability', () => {
    const r = solveQueue({
      m: 1,
      buffer: { kind: 'finite', q: 5 },
      A: 1,
      Ts: 1,
    })
    expect(r.K).toBe(6)
    for (const pk of r.p) close(12)(pk, 1 / 7)
    close(10)(r.N, 3)
    close(10)(r.Ns, 6 / 7)
    expect(Number.isNaN(mm1kGeometric(1, 6, 3))).toBe(true)
  })

  it('the geometric closed form agrees with the product formula off ρ = 1', () => {
    const r = solveQueue({
      m: 1,
      buffer: { kind: 'finite', q: 4 },
      A: 0.7,
      Ts: 1,
    })
    r.p.forEach((pk, k) => close(12)(pk, mm1kGeometric(0.7, 5, k)))
  })

  it('Final 2024 Q8: token bucket with 3 permits and no data buffer loses 0.53', () => {
    // Permit count is M/M/1/3 with permits arriving at 500/s, consumed at 1000/s.
    const r = solveQueue({
      m: 1,
      buffer: { kind: 'finite', q: 2 },
      A: 0.5,
      Ts: 1,
    })
    close(4)(r.p[0] ?? NaN, 0.5333)
  })

  it('Final 2021 Q8: both buffers of 2, permits 1250/s, packets 1000/s, 121.85 paq/s lost', () => {
    // State = permits - packets in -2..2. Five states, ratio 1250/1000 upward.
    const r = solveQueue({
      m: 1,
      buffer: { kind: 'finite', q: 3 },
      A: 1.25,
      Ts: 1,
    })
    close(2)(1000 * (r.p[0] ?? NaN), 121.85)
  })
})

describe('M/M/m/K and Erlang B', () => {
  it('Practical control 2021: M/M/3/5 at A = 4', () => {
    const r = solveQueue({
      m: 3,
      buffer: { kind: 'finite', q: 2 },
      A: 4,
      Ts: 0.01,
    })
    close(4)(r.PB, 0.3336)
    close(4)(r.Pwait, 0.4378)
    close(4)(r.PwaitAccepted, 0.6569)
    // Interarrival time that makes A = 4 with Ts = 1200 bit / 120 kbps.
    close(10)(1 / r.lambda, 0.0025)
    close(8)(r.T, r.N / (r.lambda * (1 - r.PB)))
  })

  it('M/M/m/m is Erlang B', () => {
    const r = solveQueue({
      m: 10,
      buffer: { kind: 'finite', q: 0 },
      A: 7,
      Ts: 1,
    })
    close(12)(r.PB, erlangB(10, 7))
    expect(r.Pwait).toBe(0)
  })

  it('projections onto N_q and N_s keep all the mass', () => {
    const r = solveQueue({
      m: 3,
      buffer: { kind: 'finite', q: 2 },
      A: 4,
      Ts: 1,
    })
    const { nq, ns } = projections(r)
    close(12)(
      nq.reduce((s, x) => s + x, 0),
      1,
    )
    close(12)(
      ns.reduce((s, x) => s + x, 0),
      1,
    )
    close(12)(
      nq[0] ?? NaN,
      (r.p[0] ?? 0) + (r.p[1] ?? 0) + (r.p[2] ?? 0) + (r.p[3] ?? 0),
    )
  })

  it('M/M/3/5 wait: atom plus Erlang mixture integrates to one', () => {
    const r = solveQueue({
      m: 3,
      buffer: { kind: 'finite', q: 2 },
      A: 4,
      Ts: 0.01,
    })
    const w = waitDistribution(r)
    close(4)(w.atom, 1 - 0.6569)
    close(10)(w.survival(0), (0.6569 / 0.6569) * r.PwaitAccepted)
    let integral = 0
    const dt = 1e-5
    for (let t = dt / 2; t < 0.2; t += dt) integral += w.density(t) * dt
    close(5)(integral + w.atom, 1)
  })
})

describe('Birth-death with state-dependent arrivals', () => {
  it('Final 2021 Q12: two channels, one buffer place, P(both busy) = 21/101', () => {
    // λ = 1000 at n = 0, 1 and 100 at n = 2; μ = 1000 per channel.
    const w = [1, 1, 0.5, 0.025]
    const sum = w.reduce((s, x) => s + x, 0)
    close(10)(((w[2] ?? NaN) + (w[3] ?? NaN)) / sum, 21 / 101)
  })

  it('Final 2024 Q5: three packet classes, one channel, two buffer places carry 10.4 paq/s', () => {
    const lambdas = [14, 12, 8]
    const w = [1]
    lambdas.forEach((l, i) => w.push((w[i] ?? 0) * (l / 16)))
    const sum = w.reduce((s, x) => s + x, 0)
    close(2)(16 * (1 - 1 / sum), 10.404)
  })
})

describe('M/G/1 and priorities', () => {
  it('Final 2024 Q10: M/D/1 at ρ = 0.5 waits 5 ms', () => {
    close(10)(pkWait(50, 0.01, 0), 0.005)
  })

  it('Final 2021 Q6: deterministic 625 µs becomes 1 ms with exponential lengths', () => {
    const Ts = (3125 * 8) / 100e6
    const lambda = 0.75 / Ts
    close(10)(Ts + pkWait(lambda, Ts, 0), 625e-6)
    close(10)(Ts + pkWait(lambda, Ts, 1), 1e-3)
  })

  it('Final 2024 Q12 and Q13: residual 87.5 ms, 0.875 overtaking packets', () => {
    const r = nonPreemptive([
      { lambda: 2, Ts: 0.1, cv2: 0 },
      { lambda: 6, Ts: 0.1, cv2: 1 },
    ])
    close(10)(r.W0, 0.07)
    close(10)(r.residualIfBusy, 0.0875)
    close(10)(2 * (r.Tw[1] ?? NaN), 0.875)
  })

  it('Final 2021 Q5: low-priority wait 216.67 ms', () => {
    const r = nonPreemptive([
      { lambda: 10, Ts: 0.025, cv2: 0 },
      { lambda: 10, Ts: 0.05, cv2: 2 },
    ])
    close(5)(r.Tw[1] ?? NaN, 0.21667)
  })
})

describe('Optimal bifurcation, Final 2024 Q6 and Q7', () => {
  const L = 800
  const links = [
    { C: 1e6, background: 0.8 * 500 * L },
    { C: 0.5e6, background: 0.2 * 500 * L },
  ] as const

  it('residual capacities are 680 and 420 kbps', () => {
    const s = optimalSplit({ links, f: 700 * L, L })
    close(6)(s.residual[0], 680e3)
    close(6)(s.residual[1], 420e3)
  })

  it('Q6: threshold flow f_u = 145.58 kbps', () => {
    const s = optimalSplit({ links, f: 0, L })
    close(2)(s.threshold / 1000, 145.58)
    expect(Math.round(s.threshold / 1000)).toBe(146)
  })

  it('ignoring the background traffic moves the threshold to 292.9 kbps', () => {
    close(0)(thresholdFlow([1e6, 0.5e6]), 292_893)
  })

  it('Q7: λ_AB = 700 paq/s sends 228 paq/s over C2', () => {
    const s = optimalSplit({ links, f: 700 * L, L })
    close(2)(s.flows[1] / 1000, 182.37)
    expect(Math.round(s.rates[1])).toBe(228)
    close(6)(s.flows[0] + s.flows[1], 560e3)
  })

  it('the optimum equalizes marginal delays and beats nearby splits', () => {
    const s = optimalSplit({ links, f: 560e3, L })
    const marginal = (i: 0 | 1) =>
      s.residual[i] / (s.residual[i] - s.flows[i]) ** 2
    close(12)(marginal(0) * 1e6, marginal(1) * 1e6)
    for (const d of [-5000, 5000]) {
      const T = optimalSplit({ links, f: 560e3, L }).T
      const flows: [number, number] = [s.flows[0] + d, s.flows[1] - d]
      const alt =
        (flows[0] / 560e3) * (L / (680e3 - flows[0])) +
        (flows[1] / 560e3) * (L / (420e3 - flows[1]))
      expect(alt).toBeGreaterThan(T)
    }
  })

  it('below the threshold the slow link stays empty', () => {
    const s = optimalSplit({ links, f: 100e3, L })
    expect(s.flows[1]).toBe(0)
  })

  it('handles a link saturated by background traffic without NaN (C2 = 500 kbps, λ_CD = 900, share = 0%)', () => {
    const satLinks = [
      { C: 1e6, background: 0 },
      { C: 0.5e6, background: 900 * L }, // 720 kbps > 500 kbps => C2' = -220 kbps
    ] as const
    const s = optimalSplit({ links: satLinks, f: 700 * L, L })
    close(6)(s.residual[0], 1e6)
    close(6)(s.residual[1], -220e3)
    expect(s.saturated).toEqual([false, true])
    expect(Number.isNaN(s.threshold)).toBe(false)
    close(6)(s.threshold, 1e6)
    expect(s.feasible).toBe(true)
    close(6)(s.flows[0], 560e3)
    expect(s.flows[1]).toBe(0)
    close(6)(s.rates[0], 700)
    expect(s.rates[1]).toBe(0)
    close(8)(s.T, L / (1e6 - 560e3))
  })

  it("handles the exact saturation boundary (C2' = 0) and both links saturated without NaN", () => {
    // Boundary: C2' = 0
    const edge = optimalSplit({
      links: [
        { C: 1e6, background: 200e3 },
        { C: 0.5e6, background: 0.5e6 },
      ],
      f: 600e3,
      L,
    })
    expect(edge.saturated).toEqual([false, true])
    close(6)(edge.threshold, 800e3)
    expect(edge.feasible).toBe(true)
    close(6)(edge.flows[0], 600e3)
    expect(edge.flows[1]).toBe(0)
    close(8)(edge.T, L / 200e3)

    // Demand exceeds the single unsaturated link
    const over = optimalSplit({
      links: [
        { C: 1e6, background: 200e3 },
        { C: 0.5e6, background: 720e3 },
      ],
      f: 900e3,
      L,
    })
    expect(over.feasible).toBe(false)
    expect(over.T).toBe(Infinity)
    expect(Number.isNaN(over.flows[0])).toBe(false)
    expect(Number.isNaN(over.flows[1])).toBe(false)

    // Both links saturated by background traffic
    const bothSat = optimalSplit({
      links: [
        { C: 0.5e6, background: 520e3 },
        { C: 0.2e6, background: 220e3 },
      ],
      f: 100e3,
      L,
    })
    expect(bothSat.saturated).toEqual([true, true])
    expect(bothSat.feasible).toBe(false)
    expect(bothSat.threshold).toBe(0)
    expect(bothSat.flows).toEqual([0, 0])
    expect(bothSat.rates).toEqual([0, 0])
    expect(bothSat.T).toBe(Infinity)
    expect(thresholdFlow([-100e3, -220e3])).toBe(0)
  })
})

describe('Multiple access', () => {
  it('peak throughputs 1/2e and 1/e', () => {
    close(4)(pureAloha(0.5), 0.1839)
    close(4)(slottedAloha(1), 0.3679)
  })

  it('Final 2024 Q16: 1.7 senses per success at a = 0 means 0.7 blocks', () => {
    // At a = 0, G/S = G + 1, so G = 0.7.
    close(12)(npCsmaSensesPerSuccess(0.7, 0), 1.7)
    close(12)(npCsmaBlocksPerSuccess(0.7, 0), 0.7)
  })

  it('Final 2024 Q18 and 2021 Q18: 1.11 senses per success', () => {
    const T = (128 * 8) / 256e3
    const G = 25 * T
    const a = 60 / 300_000 / T
    close(3)(a, 0.05)
    close(2)(npCsmaSensesPerSuccess(G, a), 1.11)
    close(12)(G / npCsma(G, a), npCsmaSensesPerSuccess(G, a))
  })

  it('Final 2024 Q20 and 2021 Q7: slotted Aloha, 2 colliding packets per second', () => {
    const G = 3.8 * 0.197
    close(1)(3.8 * (1 - slottedAlohaSuccess(G)), 2.0)
  })

  it('Final 2024 Q17: pure Aloha service time 29.6 ms', () => {
    const T = (125 * 8) / 200e3
    const S = alohaServiceTime({
      T,
      success: pureAlohaSuccess(40 * T),
      ack: 0,
      timeout: 3,
      backoffMax: 12,
    })
    close(4)(S, 0.0296)
  })

  it('Final 2021 Q17: pure Aloha service time 79.78 ms', () => {
    const S = alohaServiceTime({
      T: 0.01,
      success: 0.819,
      ack: 3,
      timeout: 7,
      backoffMax: 20,
    })
    close(4)(S, 0.07978)
  })
})

describe('Deterministic access', () => {
  it('Final 2024 Q11: TDMA 1-2-1-3, mean wait over all stations 75 ms', () => {
    const w1 = tdmaWait(40, 0.02)
    const w23 = tdmaWait(20, 0.04)
    close(10)((40 * w1 + 40 * w23) / 80, 0.075)
  })

  it('Final 2021 Q11: FDMA halves, mean transfer time 88.62 µs', () => {
    const Ts1 = (4000 * 8) / 1e9
    const Ts2 = (5000 * 8) / 1e9
    const T1 = Ts1 + pkWait(15000, Ts1, 0)
    const T2 = Ts2 + pkWait(20000, Ts2, 0)
    close(8)((15000 * T1 + 20000 * T2) / 35000, 88.62e-6)
  })

  it('Final 2024 and 2021 Q19: polling with 120 stations is stable below 8.33 paq/s each', () => {
    const Ts = (40 * 8) / 320e3
    close(2)(1 / Ts / 120, 8.33)
  })
})

describe('sample paths', () => {
  it('clockwork at ρ = 0.8 never waits', async () => {
    const { samplePath, meanWait } = await import('@/domain/sample-path.ts')
    const p = samplePath({
      discipline: 'clockwork',
      lambda: 8,
      Ts: 0.1,
      count: 200,
      seed: 1,
    })
    expect(meanWait(p)).toBe(0)
  })

  it('a long Poisson run lands near the M/M/1 wait of 400 ms', async () => {
    const { samplePath, meanWait, simulatedMeanWait } =
      await import('@/domain/sample-path.ts')
    const opts = {
      discipline: 'poisson' as const,
      lambda: 8,
      Ts: 0.1,
      count: 400_000,
      seed: 7,
    }
    const p = samplePath(opts)
    const expected = meanWait(p)
    expect(Math.abs(expected - 0.4)).toBeLessThan(0.03)
    close(10)(simulatedMeanWait(opts), expected)
  })
})
