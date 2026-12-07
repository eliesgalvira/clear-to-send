export type Scale = ((v: number) => number) & {
  domain: readonly [number, number]
  range: readonly [number, number]
  invert: (px: number) => number
}

export function linear(
  domain: readonly [number, number],
  range: readonly [number, number],
): Scale {
  const [d0, d1] = domain
  const [r0, r1] = range
  const k = (r1 - r0) / (d1 - d0)
  const f = (v: number) => r0 + (v - d0) * k
  return Object.assign(f, {
    domain,
    range,
    invert: (px: number) => d0 + (px - r0) / k,
  })
}

/** Log10 scale; domain values must be positive. */
export function log(
  domain: readonly [number, number],
  range: readonly [number, number],
): Scale {
  const l0 = Math.log10(domain[0])
  const l1 = Math.log10(domain[1])
  const inner = linear([l0, l1], range)
  const f = (v: number) => inner(Math.log10(v))
  return Object.assign(f, {
    domain,
    range,
    invert: (px: number) => 10 ** inner.invert(px),
  })
}

/** Round tick values covering a domain, about `count` of them. */
export function ticks(domain: readonly [number, number], count = 5): number[] {
  const [a, b] = domain
  const raw = (b - a) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw
  const out: number[] = []
  for (let v = Math.ceil(a / step) * step; v <= b + step * 1e-9; v += step)
    out.push(Math.round(v / step) * step)
  return out
}

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v))
