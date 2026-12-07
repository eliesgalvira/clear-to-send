/** Fixed decimals with a real minus sign; '∞' for non-finite values. */
export function fmt(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '∞'
  const s = x.toFixed(digits)
  return s.startsWith('-') ? `−${s.slice(1)}` : s
}

/** Seconds shown as milliseconds. */
export function ms(seconds: number, digits = 1): string {
  return fmt(seconds * 1000, digits)
}

/** bit/s shown as kbps. */
export function kbps(bps: number, digits = 1): string {
  return fmt(bps / 1000, digits)
}

/** Probability with four decimals, the precision exam options use. */
export function prob(p: number): string {
  return fmt(p, 4)
}
