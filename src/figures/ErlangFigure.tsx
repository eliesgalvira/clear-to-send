import { type PointerEvent, useState } from 'react'
import { Figure } from '@/components/figure/Figure.tsx'
import { Readouts } from '@/components/figure/Readouts.tsx'
import { Controls, Range } from '@/components/figure/Controls.tsx'
import { clamp, linear, ticks } from '@/components/figure/plot.ts'
import { erlangB, erlangC } from '@/domain/queues.ts'
import { fmt, prob } from '@/lib/format.ts'
import { useWidth } from '@/lib/use-width.ts'

export function ErlangFigure() {
  const [m, setM] = useState(10)
  const [A, setA] = useState(7)
  const a = Math.min(A, m - 0.01)
  const B = erlangB(m, a)
  const C = erlangC(m, a)

  return (
    <Figure
      n="2.2"
      title="Erlang B against Erlang C at the same load"
      label="Blocking probability of M/M/m/m and waiting probability of M/M/m against offered traffic"
    >
      <Plot m={m} A={a} onA={setA} />
      <Readouts
        columns="grid-cols-2 sm:grid-cols-4"
        items={[
          { symbol: 'A', name: 'offered', value: fmt(a, 2), unit: 'Er' },
          {
            symbol: 'P_B',
            name: 'Erlang B, M/M/m/m',
            value: prob(B),
            tone: 'signal',
          },
          {
            symbol: 'P_D',
            name: 'Erlang C, M/M/m',
            value: prob(C),
            tone: 'cyanotype',
          },
          { symbol: 'P_D / P_B', name: 'ratio', value: fmt(C / B, 2) },
        ]}
      />
      <Controls>
        <Range
          symbol="m"
          label="servers"
          value={m}
          display={String(m)}
          min={1}
          max={12}
          step={1}
          onChange={(v) => {
            setM(v)
            setA((x) => Math.min(x, v - 0.05))
          }}
        />
        <Range
          symbol="A"
          label="offered traffic"
          value={a}
          display={fmt(a, 2)}
          unit="Er"
          min={0.05}
          max={m - 0.01}
          step={0.01}
          onChange={setA}
        />
      </Controls>
    </Figure>
  )
}

function Plot({
  m,
  A,
  onA,
}: {
  m: number
  A: number
  onA: (A: number) => void
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const narrow = width < 520
  const H = narrow ? 230 : 280
  const left = 40
  const right = 16
  const top = 16
  const bottom = H - 34
  const x = linear([0, m], [left, width - right])
  const y = linear([0, 1], [bottom, top])
  const n = 200
  const curve = (f: (A: number) => number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (m * i) / n
      return `${i === 0 ? 'M' : 'L'}${x(a)},${y(f(Math.min(a, m - 1e-6)))}`
    }).join('')
  const B = erlangB(m, A)
  const C = erlangC(m, A)

  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return
    const box = e.currentTarget.getBoundingClientRect()
    onA(clamp(x.invert(e.clientX - box.left), 0.05, m - 0.01))
  }

  // Label each curve where it is well separated from the other and the probe.
  let aC = m * 0.5
  while (aC < m * 0.99 && erlangC(m, aC) < 0.55) aC += m / 200
  const labelB = {
    x: x(m) - 4,
    y: y(erlangB(m, m - 1e-6)) - (narrow ? 22 : 12),
  }
  const labelC = narrow
    ? { x: Math.min(x(aC) - 10, x(m * 0.65)), y: y(0.62) }
    : { x: x(aC) - 10, y: y(erlangC(m, aC)) }

  return (
    <div ref={ref}>
      <svg
        width={width}
        height={H}
        role="img"
        aria-label="Erlang B and Erlang C curves"
        className="cursor-ew-resize touch-pan-y"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag(e)
        }}
        onPointerMove={drag}
      >
        {ticks([0, 1], 4).map((v) => (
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
        <line
          x1={left}
          x2={width - right}
          y1={bottom}
          y2={bottom}
          stroke="var(--ink)"
        />
        {ticks([0, m], width < 520 ? 4 : 6).map((v) => (
          <text
            key={v}
            x={x(v)}
            y={bottom + 16}
            textAnchor="middle"
            className="plot-label"
          >
            {fmt(v, Number.isInteger(v) ? 0 : 1)}
          </text>
        ))}
        <text
          x={width - right}
          y={bottom + 30}
          textAnchor="end"
          className="plot-label"
        >
          A (Er)
        </text>

        <path
          d={curve((a) => erlangC(m, a))}
          fill="none"
          stroke="var(--cyanotype)"
          strokeWidth={2}
        />
        <path
          d={curve((a) => erlangB(m, a))}
          fill="none"
          stroke="var(--signal)"
          strokeWidth={2}
          strokeDasharray="6 4"
        />
        <text
          x={labelC.x}
          y={labelC.y}
          textAnchor="end"
          className="plot-label plot-halo"
          style={{ fill: 'var(--cyanotype)' }}
        >
          Erlang C, they wait
        </text>
        <text
          x={labelB.x}
          y={labelB.y}
          textAnchor="end"
          className="plot-label plot-halo"
          style={{ fill: 'var(--signal)' }}
        >
          {narrow ? (
            <>
              <tspan x={labelB.x}>Erlang B,</tspan>
              <tspan x={labelB.x} dy={13}>
                they leave
              </tspan>
            </>
          ) : (
            'Erlang B, they leave'
          )}
        </text>

        <line
          x1={x(A)}
          x2={x(A)}
          y1={top}
          y2={bottom}
          stroke="var(--ink)"
          strokeDasharray="3 3"
        />
        <line
          x1={x(A)}
          x2={x(A)}
          y1={y(C)}
          y2={y(B)}
          stroke="var(--ink)"
          strokeWidth={3}
        />
        <circle cx={x(A)} cy={y(C)} r={4} fill="var(--cyanotype)" />
        <circle cx={x(A)} cy={y(B)} r={4} fill="var(--signal)" />
        <rect
          x={x(A) - 6}
          y={bottom - 6}
          width={12}
          height={12}
          fill="var(--ink)"
        />
      </svg>
    </div>
  )
}
