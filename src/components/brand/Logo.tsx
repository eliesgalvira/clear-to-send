import { WORDMARK } from '@/components/brand/wordmark-paths.ts'

const AXIS = 128
const words = WORDMARK.words
const clear = words[0]
const to = words[1]
const send = words[2]
const gateX =
  clear === undefined || to === undefined ? 380 : (clear.x1 + to.x0) / 2

// Arrivals under CLEAR bunch the way a Poisson stream does: three clumps with
// uneven gaps. Departures under TO and SEND leave one service time apart.
const burst = [10, 58, 71, 80, 168, 183, 190, 197, 286, 300, 309, 316, 322, 328]
const evenStart = to === undefined ? 420 : to.x0 + 12
const evenEnd = send === undefined ? 860 : send.x1 - 4
const evenCount = 9
const even = Array.from(
  { length: evenCount },
  (_, i) => evenStart + (i * (evenEnd - evenStart)) / (evenCount - 1),
)

/**
 * The CLEAR TO SEND wordmark. Letters are Archivo SemiBold outlines; the time
 * axis under them carries a Poisson burst, the gate and evenly spaced
 * departures.
 */
export function Wordmark({
  className,
  compact = false,
}: {
  className?: string
  compact?: boolean
}) {
  const tick = compact ? 9 : 4
  const top = compact ? 108 : 112
  const ticks = compact ? burst.filter((_, i) => i % 2 === 0) : burst
  const deps = compact ? even.filter((_, i) => i % 2 === 0) : even
  return (
    <svg
      viewBox={`0 ${WORDMARK.capTop - 8} ${WORDMARK.width + 8} ${AXIS - WORDMARK.capTop + 12}`}
      className={className}
      role="img"
      aria-label="Clear to Send"
    >
      <g fill="var(--ink)">
        {WORDMARK.letters.map((l, i) => (
          <path key={i} d={l.d} />
        ))}
      </g>
      <line
        x1={0}
        x2={WORDMARK.width + 8}
        y1={AXIS}
        y2={AXIS}
        stroke="var(--rule-strong)"
        strokeWidth={compact ? 4 : 2}
      />
      <g stroke="var(--ink)" strokeWidth={tick}>
        {ticks.map((x) => (
          <line key={x} x1={x + 4} x2={x + 4} y1={AXIS} y2={top} />
        ))}
        {deps.map((x) => (
          <line key={x} x1={x} x2={x} y1={AXIS} y2={top} />
        ))}
      </g>
      <line
        x1={gateX}
        x2={gateX}
        y1={AXIS + 6}
        y2={WORDMARK.baseline + 2}
        stroke="var(--cyanotype)"
        strokeWidth={compact ? 10 : 6}
      />
    </svg>
  )
}
