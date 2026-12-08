import { type PointerEvent } from 'react'
import { Figure, PanelLabel } from '@/components/figure/Figure.tsx'
import { Readouts } from '@/components/figure/Readouts.tsx'
import { Controls, Range } from '@/components/figure/Controls.tsx'
import { clamp, linear, log } from '@/components/figure/plot.ts'
import {
  npCsma,
  npCsmaBlocksPerSuccess,
  npCsmaSensesPerSuccess,
  npCsmaTransmissionsPerSuccess,
  pureAloha,
  slottedAloha,
} from '@/domain/access.ts'
import { fmt } from '@/lib/format.ts'
import { useWidth } from '@/lib/use-width.ts'

export type AccessState = { G: number; a: number }

const G_MIN = 0.01
const G_MAX = 100

type Curve = {
  id: string
  name: string
  S: (G: number, a: number) => number
  stroke: string
  dash?: string
  width: number
}

const curves: Curve[] = [
  {
    id: 'csma',
    name: 'non-persistent CSMA',
    S: (G, a) => npCsma(G, a),
    stroke: 'var(--cyanotype)',
    width: 2.5,
  },
  {
    id: 'slotted',
    name: 'slotted Aloha',
    S: (G) => slottedAloha(G),
    stroke: 'var(--ink)',
    width: 1.75,
  },
  {
    id: 'pure',
    name: 'pure Aloha',
    S: (G) => pureAloha(G),
    stroke: 'var(--glacier)',
    dash: '7 4',
    width: 2.5,
  },
]

export function AccessFigure({
  state,
  onState,
}: {
  state: AccessState
  onState: (s: AccessState) => void
}) {
  const { G, a } = state
  return (
    <Figure
      n="4.1"
      title="Throughput S against offered load G"
      label="Throughput of pure Aloha, slotted Aloha and non-persistent CSMA against offered load on a logarithmic axis"
    >
      <Plot state={state} onG={(g) => onState({ ...state, G: g })} />
      <Windows a={a} />
      <Readouts
        columns="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
        items={[
          {
            symbol: 'S_{\\text{pure}}',
            name: 'pure Aloha',
            value: fmt(pureAloha(G), 4),
          },
          {
            symbol: 'S_{\\text{slot}}',
            name: 'slotted Aloha',
            value: fmt(slottedAloha(G), 4),
          },
          {
            symbol: 'S_{\\text{CSMA}}',
            name: 'non-persistent',
            value: fmt(npCsma(G, a), 4),
            tone: 'cyanotype',
          },
          {
            symbol: 'G/S',
            name: 'senses per success',
            value: fmt(npCsmaSensesPerSuccess(G, a), 3),
          },
          {
            symbol: 'e^{aG}',
            name: 'transmissions / success',
            value: fmt(npCsmaTransmissionsPerSuccess(G, a), 3),
          },
          {
            symbol: 'G/S - e^{aG}',
            name: 'blocks per success',
            value: fmt(npCsmaBlocksPerSuccess(G, a), 3),
          },
        ]}
      />
      <Controls>
        <Range
          symbol="G"
          label="attempts per packet time"
          value={Math.log10(G)}
          display={fmt(G, G < 1 ? 3 : 2)}
          min={Math.log10(G_MIN)}
          max={Math.log10(G_MAX)}
          step={0.005}
          onChange={(v) => onState({ ...state, G: 10 ** v })}
        />
        <Range
          symbol="a"
          label="propagation ratio τ/T"
          value={a}
          display={fmt(a, 3)}
          min={0}
          max={0.5}
          step={0.005}
          onChange={(v) => onState({ ...state, a: v })}
        />
      </Controls>
    </Figure>
  )
}

function Plot({
  state,
  onG,
}: {
  state: AccessState
  onG: (G: number) => void
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const narrow = width < 560
  const H = narrow ? 260 : 320
  const left = 40
  const right = 14
  const top = 26
  const bottom = H - 36
  const x = log([G_MIN, G_MAX], [left, width - right])
  const y = linear([0, 1], [bottom, top])
  const { G, a } = state

  const path = (c: Curve) => {
    const n = 240
    let d = ''
    for (let i = 0; i <= n; i++) {
      const g = G_MIN * (G_MAX / G_MIN) ** (i / n)
      d += `${i === 0 ? 'M' : 'L'}${x(g).toFixed(1)},${y(c.S(g, a)).toFixed(1)}`
    }
    return d
  }

  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return
    const box = e.currentTarget.getBoundingClientRect()
    onG(clamp(x.invert(e.clientX - box.left), G_MIN, G_MAX))
  }

  // Each curve is labelled at its own peak, where it is easiest to tell apart.
  const peakOf = (c: Curve) => {
    let best = { g: G_MIN, s: 0 }
    for (let i = 0; i <= 400; i++) {
      const g = G_MIN * (G_MAX / G_MIN) ** (i / 400)
      const s = c.S(g, a)
      if (s > best.s) best = { g, s }
    }
    return best
  }

  return (
    <div ref={ref}>
      <svg
        width={width}
        height={H}
        role="img"
        aria-label="Throughput curves"
        className="cursor-ew-resize touch-pan-y"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag(e)
        }}
        onPointerMove={drag}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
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
              {fmt(v, 2)}
            </text>
          </g>
        ))}
        {[0.01, 0.1, 1, 10, 100].map((g) => (
          <g key={g}>
            <line
              x1={x(g)}
              x2={x(g)}
              y1={top}
              y2={bottom}
              stroke="var(--rule)"
            />
            <text
              x={x(g)}
              y={bottom + 16}
              textAnchor="middle"
              className="plot-label"
            >
              {g}
            </text>
          </g>
        ))}
        <line
          x1={left}
          x2={width - right}
          y1={bottom}
          y2={bottom}
          stroke="var(--ink)"
        />
        <text
          x={width - right}
          y={bottom + 31}
          textAnchor="end"
          className="plot-label"
        >
          G, offered load, log scale
        </text>
        <text x={left - 30} y={top - 14} className="plot-label">
          S, throughput
        </text>

        {curves.map((c) => (
          <path
            key={c.id}
            d={path(c)}
            fill="none"
            stroke={c.stroke}
            strokeWidth={c.width}
            strokeDasharray={c.dash}
          />
        ))}
        {curves.map((c) => {
          const p = peakOf(c)
          const text = narrow
            ? `${c.name} ${fmt(p.s, 3)}`
            : `${c.name}, peak ${fmt(p.s, 3)} at G = ${fmt(p.g, 2)}`
          if (c.id === 'pure') {
            // Pure Aloha sits under the other two; its label goes out to the
            // right, where the slotted curve has already dropped, with a leader.
            const lx = x(3)
            const ly = y(0.24)
            return (
              <g key={c.id}>
                <line
                  x1={x(p.g)}
                  y1={y(p.s)}
                  x2={lx - 2}
                  y2={ly - 4}
                  stroke="var(--slate)"
                  strokeWidth={0.75}
                />
                <text
                  x={lx}
                  y={ly}
                  className="plot-label plot-halo"
                  style={{ fill: 'var(--slate)' }}
                >
                  {text}
                </text>
              </g>
            )
          }
          if (c.id === 'slotted' && narrow) {
            const lx = x(p.g) + 10
            return (
              <text
                key={c.id}
                x={lx}
                y={y(p.s) - 17}
                textAnchor="start"
                className="plot-label plot-halo"
                style={{ fill: c.stroke }}
              >
                <tspan x={lx}>{c.name}</tspan>
                <tspan x={lx} dy={13}>
                  {fmt(p.s, 3)}
                </tspan>
              </text>
            )
          }
          const anchorRight = x(p.g) > width * 0.6
          return (
            <text
              key={c.id}
              x={x(p.g) + (anchorRight ? -6 : 6)}
              y={y(p.s) - 8}
              textAnchor={anchorRight ? 'end' : 'start'}
              className="plot-label plot-halo"
              style={{ fill: c.stroke }}
            >
              {text}
            </text>
          )
        })}

        <line
          x1={x(G)}
          x2={x(G)}
          y1={top}
          y2={bottom}
          stroke="var(--ink)"
          strokeDasharray="3 3"
        />
        {curves.map((c) => (
          <circle
            key={c.id}
            cx={x(G)}
            cy={y(c.S(G, a))}
            r={4}
            fill="var(--paper)"
            stroke={c.stroke}
            strokeWidth={2}
          />
        ))}
        <rect
          x={x(G) - 6}
          y={bottom - 6}
          width={12}
          height={12}
          fill="var(--ink)"
        />
      </svg>
    </div>
  )
}

/**
 * Vulnerable period of a packet sent at t = 0 under each scheme. Another
 * transmission that starts inside the hatched stretch destroys it.
 */
function Windows({ a }: { a: number }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const narrow = width < 560
  const labelW = narrow ? 0 : 170
  const x = linear([-1.25, narrow ? 1.35 : 1.6], [labelW + 8, width - 8])
  const rowH = 14
  const gap = narrow ? 36 : 24
  const rows = [
    { name: 'pure Aloha', from: -1, to: 1, note: '2T' },
    {
      name: 'slotted Aloha',
      from: 0,
      to: 1,
      note: narrow ? 'T' : 'T, the same slot',
    },
    {
      name: 'non-persistent CSMA',
      from: 0,
      to: Math.max(a, 0.004),
      note: narrow ? 'aT' : `aT = ${fmt(a, 3)}T`,
    },
  ]
  const H = rows.length * (rowH + gap) + 18
  return (
    <div ref={ref} className="mt-6">
      <PanelLabel>
        <span>Vulnerable period of a packet sent at t = 0</span>
        <span className="flex items-baseline gap-1.5">
          <span className="inline-block h-2.5 w-2.5 translate-y-px border border-signal bg-[repeating-linear-gradient(45deg,var(--signal)_0_1.5px,transparent_1.5px_4px)]" />
          collision window
        </span>
      </PanelLabel>
      <svg
        width={width}
        height={H}
        role="img"
        aria-label="Vulnerable periods of pure Aloha, slotted Aloha and CSMA"
      >
        <defs>
          <pattern
            id="collide"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="5" height="5" fill="var(--ice)" />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="5"
              stroke="var(--signal)"
              strokeWidth="1.5"
            />
          </pattern>
        </defs>
        {rows.map((r, i) => {
          const y0 = i * (rowH + gap) + (narrow ? 16 : 6)
          return (
            <g key={r.name}>
              <text
                x={0}
                y={narrow ? y0 - 4 : y0 + 11}
                className="plot-label"
                style={{ fill: 'var(--ink)' }}
              >
                {r.name}
              </text>
              <line
                x1={x(-1.25)}
                x2={width - 8}
                y1={y0 + rowH}
                y2={y0 + rowH}
                stroke="var(--rule-strong)"
              />
              <rect
                x={x(r.from)}
                y={y0}
                width={x(r.to) - x(r.from)}
                height={rowH}
                fill="url(#collide)"
                stroke="var(--signal)"
              />
              <rect
                x={x(0)}
                y={y0 + 3}
                width={x(1) - x(0)}
                height={rowH - 6}
                fill="var(--cyanotype)"
                opacity={0.9}
              />
              <text
                x={x(Math.max(r.to, 1)) + 6}
                y={y0 + 11}
                className="plot-label"
                style={{ fill: 'var(--signal)' }}
              >
                {r.note}
              </text>
            </g>
          )
        })}
        {[-1, 0, 1].map((t) => (
          <text
            key={t}
            x={x(t)}
            y={H - 2}
            textAnchor="middle"
            className="plot-label"
          >
            {t === 0 ? '0' : t === 1 ? 'T' : '−T'}
          </text>
        ))}
      </svg>
    </div>
  )
}
