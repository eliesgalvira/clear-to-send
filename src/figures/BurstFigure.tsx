import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Figure } from '@/components/figure/Figure.tsx'
import { Readouts } from '@/components/figure/Readouts.tsx'
import { Controls, Range, Segmented } from '@/components/figure/Controls.tsx'
import { HatchDefs } from '@/components/figure/Hatch.tsx'
import { clamp, linear, ticks } from '@/components/figure/plot.ts'
import {
  type Discipline,
  occupancy,
  samplePath,
  simulatedMeanWait,
} from '@/domain/sample-path.ts'
import { pkWait } from '@/domain/mg1.ts'
import { fmt, ms } from '@/lib/format.ts'
import { usePrefersReducedMotion, useWidth } from '@/lib/use-width.ts'

const TS = 0.1
const HORIZON = 6
const LONG_RUN_COUNT = 200_000
const LONG_RUN_CACHE = new Map<string, number>()

function cachedLongRun(
  discipline: Discipline,
  lambda: number,
  seed: number,
): number {
  const key = `${discipline}:${lambda}:${seed}`
  const hit = LONG_RUN_CACHE.get(key)
  if (hit !== undefined) return hit
  const value = simulatedMeanWait({
    discipline,
    lambda,
    Ts: TS,
    count: LONG_RUN_COUNT,
    seed: seed + 1000,
  })
  if (LONG_RUN_CACHE.size >= 64) {
    const oldest = LONG_RUN_CACHE.keys().next().value
    if (oldest !== undefined) LONG_RUN_CACHE.delete(oldest)
  }
  LONG_RUN_CACHE.set(key, value)
  return value
}

const modes = [
  { value: 'clockwork', label: 'Clockwork, D/D/1' },
  { value: 'poisson', label: 'Poisson, M/M/1' },
] as const

export function BurstFigure() {
  const [discipline, setDiscipline] = useState<Discipline>('poisson')
  const [lambda, setLambda] = useState(8)
  const [seed, setSeed] = useState(11)

  const rho = lambda * TS
  const Tw = discipline === 'clockwork' ? 0 : pkWait(lambda, TS, 1)
  const deferredLambda = useDeferredValue(lambda)

  const longRun = useMemo(
    () => cachedLongRun(discipline, deferredLambda, seed),
    [discipline, deferredLambda, seed],
  )

  return (
    <Figure
      n="0.1"
      title="Same mean load under clockwork and Poisson arrivals"
      label="Number of packets in a single-server system over six seconds, for clockwork or Poisson arrivals"
    >
      <Segmented
        name="discipline"
        legend="Arrival and service pattern"
        options={modes}
        value={discipline}
        onChange={setDiscipline}
      />
      <Trace
        key={`${discipline}-${lambda}-${seed}`}
        discipline={discipline}
        lambda={lambda}
        seed={seed}
      />
      <Readouts
        items={[
          { symbol: '\\rho', name: 'server load', value: fmt(rho, 2) },
          {
            symbol: 'T_w',
            name: 'mean wait',
            value: ms(Tw, 0),
            unit: 'ms',
            tone: Tw > 0 ? 'cyanotype' : 'ink',
          },
          {
            symbol: 'N_w',
            name: 'mean queue',
            value: fmt(lambda * Tw, 2),
            unit: 'paq',
          },
          {
            symbol: 'T',
            name: 'time in system',
            value: ms(Tw + TS, 0),
            unit: 'ms',
          },
          {
            symbol: '\\bar T_w',
            name: 'simulated mean',
            value: ms(longRun, 0),
            unit: 'ms',
          },
          { symbol: '1-\\rho', name: 'idle fraction', value: fmt(1 - rho, 2) },
        ]}
      />
      <Controls>
        <Range
          symbol="\lambda"
          label="arrival rate"
          value={lambda}
          display={fmt(lambda, 1)}
          unit="paq/s"
          min={1}
          max={9.5}
          step={0.5}
          onChange={setLambda}
        />
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="border-b border-ink pb-0.5 text-[14px] text-ink hover:text-cyanotype"
          >
            Draw another six seconds
          </button>
        </div>
      </Controls>
    </Figure>
  )
}

function Trace({
  discipline,
  lambda,
  seed,
}: {
  discipline: Discipline
  lambda: number
  seed: number
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const reduced = usePrefersReducedMotion()
  const progress = useReveal(reduced ? 0 : HORIZON * 1000)

  const packets = useMemo(
    () =>
      samplePath({
        discipline,
        lambda,
        Ts: TS,
        count: Math.ceil(lambda * HORIZON * 3) + 40,
        seed,
        offset: 0.08,
      }).filter((p) => p.arrival < HORIZON),
    [discipline, lambda, seed],
  )
  const steps = useMemo(() => occupancy(packets), [packets])

  const narrow = width < 560
  const H = narrow ? 230 : 280
  const left = 30
  const right = 10
  const laneY = 22
  const top = 66
  const bottom = H - 26
  const peak = steps.reduce(
    (best, s) => (s[0] <= HORIZON && s[1] > best[1] ? s : best),
    [0, 0],
  )
  const yMax = Math.max(6, peak[1] + 1)
  const x = linear([0, HORIZON], [left, width - right])
  const y = linear([0, yMax], [bottom, top])

  const area = (cap: number) => {
    let d = `M${x(0)},${y(0)}`
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i]
      const next = steps[i + 1]
      if (s === undefined) continue
      const t0 = Math.min(s[0], HORIZON)
      const t1 = Math.min(next === undefined ? HORIZON : next[0], HORIZON)
      const n = Math.min(s[1], cap)
      d += `L${x(t0)},${y(n)}L${x(t1)},${y(n)}`
    }
    return `${d}L${x(HORIZON)},${y(0)}Z`
  }

  const revealX = x(HORIZON * progress)
  const clipId = `reveal-${discipline}`
  const hatchId = `hatch-${discipline}`

  // Direct labels: the tallest stack under Poisson, one idle gap under clockwork.
  const gap = packets[2]
  const nextArrival = packets[3]
  const label =
    discipline === 'poisson' && peak[1] >= 2
      ? {
          x: x(peak[0]),
          y: y(peak[1]),
          text: narrow
            ? `${peak[1]} in system, ${peak[1] - 1} waiting`
            : `${peak[1]} in system, 1 in service and ${peak[1] - 1} waiting`,
        }
      : null

  return (
    <div ref={ref} className="mt-4">
      <svg width={width} height={H} role="img" aria-label="Occupancy trace">
        <HatchDefs id={hatchId} />
        <defs>
          <clipPath id={clipId}>
            <rect x={0} y={0} width={revealX} height={H} />
          </clipPath>
        </defs>

        <text x={left} y={12} className="plot-label">
          arrivals
        </text>
        <line
          x1={left}
          x2={width - right}
          y1={laneY + 8}
          y2={laneY + 8}
          stroke="var(--rule-strong)"
        />
        <g clipPath={`url(#${clipId})`}>
          {packets.map((p, i) => (
            <line
              key={i}
              x1={x(p.arrival)}
              x2={x(p.arrival)}
              y1={laneY + 8}
              y2={laneY - 4}
              stroke="var(--cyanotype)"
              strokeWidth={2}
            />
          ))}
        </g>

        {ticks([0, yMax], narrow ? 3 : 4).map((v) => (
          <g key={v}>
            <line
              x1={left}
              x2={width - right}
              y1={y(v)}
              y2={y(v)}
              stroke="var(--rule)"
              strokeWidth={v === 0 ? 0 : 1}
            />
            <text
              x={left - 8}
              y={y(v) + 4}
              textAnchor="end"
              className="plot-label"
            >
              {v}
            </text>
          </g>
        ))}
        <text x={left} y={top - 8} className="plot-label">
          packets in the system
        </text>

        <g clipPath={`url(#${clipId})`}>
          <path d={area(Infinity)} fill={`url(#${hatchId})`} />
          <path d={area(1)} fill="var(--cyanotype)" />
        </g>

        <line
          x1={left}
          x2={width - right}
          y1={y(0)}
          y2={y(0)}
          stroke="var(--ink)"
        />
        {ticks([0, HORIZON], 6).map((t) => (
          <text
            key={t}
            x={x(t)}
            y={bottom + 18}
            textAnchor="middle"
            className="plot-label"
          >
            {t} s
          </text>
        ))}
        {progress < 1 && (
          <line
            x1={revealX}
            x2={revealX}
            y1={laneY - 6}
            y2={bottom}
            stroke="var(--ink)"
            strokeWidth={1}
          />
        )}

        {progress >= 1 && label !== null && (
          <PeakLabel {...label} width={width} top={top} />
        )}
        {progress >= 1 &&
          discipline === 'clockwork' &&
          gap !== undefined &&
          nextArrival !== undefined &&
          nextArrival.arrival > gap.departure && (
            <g>
              <line
                x1={x(gap.departure)}
                x2={x(nextArrival.arrival)}
                y1={y(1) - 10}
                y2={y(1) - 10}
                stroke="var(--ink)"
              />
              <line
                x1={x(gap.departure)}
                x2={x(gap.departure)}
                y1={y(1) - 14}
                y2={y(1) - 6}
                stroke="var(--ink)"
              />
              <line
                x1={x(nextArrival.arrival)}
                x2={x(nextArrival.arrival)}
                y1={y(1) - 14}
                y2={y(1) - 6}
                stroke="var(--ink)"
              />
              <text
                x={x(gap.departure)}
                y={y(1) - 20}
                className="plot-label plot-halo"
                style={{ fill: 'var(--ink)' }}
              >
                idle {ms(nextArrival.arrival - gap.departure, 0)} ms before next
                packet
              </text>
            </g>
          )}

        <g transform={`translate(${width - right - 150}, ${top - 30})`}>
          <rect width={10} height={10} fill="var(--cyanotype)" />
          <text x={15} y={9} className="plot-label">
            in service
          </text>
          <rect x={92} width={10} height={10} fill={`url(#${hatchId})`} />
          <text x={107} y={9} className="plot-label">
            waiting
          </text>
        </g>
      </svg>
    </div>
  )
}

function PeakLabel({
  x,
  y,
  text,
  width,
  top,
}: {
  x: number
  y: number
  text: string
  width: number
  top: number
}) {
  const charW = 6.6
  const w = text.length * charW
  const toLeft = x + w + 16 > width
  const tx = toLeft
    ? clamp(x - 10, w + 4, width - 4)
    : clamp(x + 10, 4, width - w - 4)
  const ty = Math.max(top + 12, y - 6)
  return (
    <g>
      <line x1={x} x2={x} y1={y - 2} y2={ty + 4} stroke="var(--ink)" />
      <text
        x={tx}
        y={ty}
        textAnchor={toLeft ? 'end' : 'start'}
        className="plot-label plot-halo"
        style={{ fill: 'var(--ink)' }}
      >
        {text}
      </text>
    </g>
  )
}

/** 0 → 1 over `duration` ms, driven by requestAnimationFrame. */
function useReveal(duration: number): number {
  const [progress, setProgress] = useState(duration === 0 ? 1 : 0)
  const start = useRef<number | null>(null)
  useEffect(() => {
    if (duration === 0) return
    let frame = 0
    const tick = (now: number) => {
      if (start.current === null) start.current = now
      const p = Math.min(1, (now - start.current) / duration)
      setProgress(p)
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [duration])
  return progress
}
