// Birth-death queues, M/M/m/K family. One product formula covers all five
// systems on the queues page: m servers, q waiting places (K = m + q), or an
// unlimited buffer.

export type Buffer = { kind: 'finite'; q: number } | { kind: 'infinite' }

export type QueueSpec = {
  /** Servers. */
  m: number
  buffer: Buffer
  /** Offered traffic A = λ·Ts, in erlangs. */
  A: number
  /** Mean service time, in seconds. */
  Ts: number
}

export type QueueResult = {
  m: number
  /** Capacity m + q, or Infinity. */
  K: number
  /** Per-server load ρ = A/m (offered). */
  rho: number
  lambda: number
  mu: number
  stable: boolean
  /** p_n for n = 0..K (finite) or a truncation that keeps 1 - 1e-9 of the mass. */
  p: number[]
  /** Probability an arrival is lost: p_K (PASTA). Zero for an infinite buffer. */
  PB: number
  /** Carried arrival rate λ(1 - P_B), the one Little's law uses. */
  lambdaC: number
  /** P(N >= m): every server busy. In M/M/m this is Erlang C. */
  PallBusy: number
  /** P(an arrival waits) over all arrivals: m <= n < K. Lost arrivals never wait. */
  Pwait: number
  /** P(T_w > 0 | accepted) = Pwait / (1 - P_B). */
  PwaitAccepted: number
  /** P(N_q >= 1) = P(N >= m + 1). */
  PqPositive: number
  N: number
  Nq: number
  Ns: number
  T: number
  Tw: number
}

const TAIL = 1e-9

/** Unnormalized weights of the product formula, log-free for K up to a few hundred. */
function weights(m: number, A: number, K: number): number[] {
  const w = [1]
  for (let n = 1; n <= K; n++) {
    const prev = w[n - 1] ?? 0
    w.push((prev * A) / Math.min(n, m))
  }
  return w
}

export function solveQueue(spec: QueueSpec): QueueResult {
  const { m, A, Ts } = spec
  const mu = 1 / Ts
  const lambda = A / Ts
  const rho = A / m
  const finite = spec.buffer.kind === 'finite'
  const K = spec.buffer.kind === 'finite' ? m + spec.buffer.q : Infinity
  const stable = finite || rho < 1

  if (!stable) {
    return {
      m,
      K,
      rho,
      lambda,
      mu,
      stable,
      p: [],
      PB: 0,
      lambdaC: lambda,
      PallBusy: 1,
      Pwait: 1,
      PwaitAccepted: 1,
      PqPositive: 1,
      N: Infinity,
      Nq: Infinity,
      Ns: m,
      T: Infinity,
      Tw: Infinity,
    }
  }

  let p: number[]
  // Erlang C in closed form for the infinite buffer, so it is not truncated.
  let closedC = NaN
  if (finite) {
    const w = weights(m, A, K)
    const sum = w.reduce((s, x) => s + x, 0)
    p = w.map((x) => x / sum)
  } else {
    // Exact normalization: sum_{n<m} A^n/n! + (A^m/m!)/(1-ρ).
    let head = 0
    let term = 1
    for (let n = 0; n < m; n++) {
      head += term
      term = (term * A) / (n + 1)
    }
    const pmWeight = term
    const p0 = 1 / (head + pmWeight / (1 - rho))
    closedC = (p0 * pmWeight) / (1 - rho)
    p = []
    let pn = p0
    let mass = 0
    for (let n = 0; ; n++) {
      p.push(pn)
      mass += pn
      if (n >= m && 1 - mass < TAIL) break
      pn = (pn * A) / Math.min(n + 1, m)
    }
  }

  const at = (n: number) => p[n] ?? 0
  const PB = finite ? at(K) : 0
  const lambdaC = lambda * (1 - PB)

  let N = 0
  let Nq = 0
  let Ns = 0
  let PallBusy = 0
  p.forEach((pn, n) => {
    N += n * pn
    Nq += Math.max(0, n - m) * pn
    Ns += Math.min(n, m) * pn
    if (n >= m) PallBusy += pn
  })
  if (!finite) {
    // Closed forms avoid the truncation error for N and N_q.
    PallBusy = closedC
    const C = closedC
    Nq = (C * rho) / (1 - rho)
    Ns = A
    N = Nq + Ns
  }
  // Arrivals that find n = K are lost, so they never wait.
  const Pwait = finite ? PallBusy - PB : PallBusy
  const PwaitAccepted = Pwait / (1 - PB)
  const PqPositive = PallBusy - at(m)

  const T = N / lambdaC
  const Tw = Nq / lambdaC

  return {
    m,
    K,
    rho,
    lambda,
    mu,
    stable,
    p,
    PB,
    lambdaC,
    PallBusy,
    Pwait,
    PwaitAccepted,
    PqPositive,
    N,
    Nq,
    Ns,
    T,
    Tw,
  }
}

/** Erlang B: blocking of M/M/m/m. Stable recursion B(k) = A·B(k-1) / (k + A·B(k-1)). */
export function erlangB(m: number, A: number): number {
  let B = 1
  for (let k = 1; k <= m; k++) B = (A * B) / (k + A * B)
  return B
}

/** Erlang C: probability of waiting in M/M/m, valid for A < m. */
export function erlangC(m: number, A: number): number {
  if (A >= m) return 1
  const B = erlangB(m, A)
  return (m * B) / (m - A * (1 - B))
}

/**
 * The geometric closed form of M/M/1/K, p_k = (1-ρ)ρ^k / (1-ρ^{K+1}).
 * At ρ = 1 it is 0/0; the limit is the uniform 1/(K+1). Returns NaN there on
 * purpose so the page can show why the formula breaks.
 */
export function mm1kGeometric(rho: number, K: number, k: number): number {
  return ((1 - rho) * rho ** k) / (1 - rho ** (K + 1))
}

/**
 * Waiting time of an accepted arrival, FCFS. An arrival that finds n >= m
 * waits for n - m + 1 departures at rate mμ: an Erlang(n-m+1, mμ) wait.
 * Returns the atom at t = 0 and a density for t > 0.
 */
export function waitDistribution(r: QueueResult): {
  atom: number
  density: (t: number) => number
  survival: (t: number) => number
} {
  const { m, mu, p, PB, K } = r
  const rate = m * mu
  const accepted = 1 - PB
  const finite = Number.isFinite(K)
  if (!finite) {
    // M/M/m: exponential tail with rate mμ - λ and total mass C(m, A).
    const C = r.PallBusy
    const tail = rate - r.lambda
    return {
      atom: 1 - C,
      density: (t) => (t <= 0 ? 0 : C * tail * Math.exp(-tail * t)),
      survival: (t) => (t < 0 ? 1 : C * Math.exp(-tail * t)),
    }
  }
  let atom = 0
  const mix: { k: number; w: number }[] = []
  p.forEach((pn, n) => {
    if (n === K) return
    if (n < m) atom += pn / accepted
    else mix.push({ k: n - m + 1, w: pn / accepted })
  })
  const erlangPdf = (k: number, t: number) => {
    let logFact = 0
    for (let i = 2; i < k; i++) logFact += Math.log(i)
    return Math.exp(
      k * Math.log(rate) + (k - 1) * Math.log(t) - rate * t - logFact,
    )
  }
  const erlangSurvival = (k: number, t: number) => {
    let s = 0
    let term = 1
    for (let i = 0; i < k; i++) {
      s += term
      term = (term * rate * t) / (i + 1)
    }
    return Math.exp(-rate * t) * s
  }
  return {
    atom,
    density: (t) =>
      t <= 0 ? 0 : mix.reduce((s, { k, w }) => s + w * erlangPdf(k, t), 0),
    survival: (t) =>
      t < 0 ? 1 : mix.reduce((s, { k, w }) => s + w * erlangSurvival(k, t), 0),
  }
}

/** Distribution of N_q = max(0, N - m) and N_s = min(N, m). */
export function projections(r: QueueResult): { nq: number[]; ns: number[] } {
  const nq: number[] = []
  const ns: number[] = new Array<number>(r.m + 1).fill(0)
  r.p.forEach((pn, n) => {
    const q = Math.max(0, n - r.m)
    nq[q] = (nq[q] ?? 0) + pn
    const s = Math.min(n, r.m)
    ns[s] = (ns[s] ?? 0) + pn
  })
  return { nq, ns }
}
