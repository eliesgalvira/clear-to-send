import { type ReactNode } from 'react'
import { Figure, PanelLabel } from '@/components/figure/Figure.tsx'
import { Readouts } from '@/components/figure/Readouts.tsx'
import { Controls, Range } from '@/components/figure/Controls.tsx'
import { linear, ticks } from '@/components/figure/plot.ts'
import { type Split } from '@/domain/bifurcation.ts'
import { type Highlight, type NetState, solveNet } from '@/figures/net-state.ts'
import { fmt, kbps, ms } from '@/lib/format.ts'
import { useWidth } from '@/lib/use-width.ts'

export function BifurcationFigure({
  state,
  onState,
  highlight,
}: {
  state: NetState
  onState: (s: NetState) => void
  highlight: Highlight
}) {
  const split = solveNet(state)
  const f = state.lambdaAB * state.L
  const bothSat = split.saturated[0] && split.saturated[1]
  const anySat = split.saturated[0] || split.saturated[1]
  const satLink = split.saturated[0] ? 1 : 2
  const allOnOne =
    split.residual[split.fast] > 0 && f < split.residual[split.fast]
      ? state.L / (split.residual[split.fast] - f)
      : Infinity
  const set = (patch: Partial<NetState>) => onState({ ...state, ...patch })
  const usableTotal =
    Math.max(0, split.residual[0]) + Math.max(0, split.residual[1])
  const maxAB = Math.max(0, Math.floor(usableTotal / state.L) - 1)

  return (
    <Figure
      n="3.1"
      title="Optimal split over two links with background traffic"
      label="Two links with background traffic and the split flow, above the marginal delay of each link"
    >
      <Links state={state} split={split} highlight={highlight} />
      <MarginalPlot state={state} split={split} highlight={highlight} />
      <Readouts
        columns="grid-cols-2 sm:grid-cols-4"
        items={[
          {
            symbol: "C_1',\\ C_2'",
            name: 'free capacity',
            value: `${kbps(split.residual[0], 0)}, ${kbps(split.residual[1], 0)}`,
            unit: 'kbps',
            tone: anySat ? 'signal' : 'ink',
            note: bothSat
              ? 'Both links saturated by C→D.'
              : anySat
                ? `Link ${satLink} saturated by C→D.`
                : undefined,
          },
          {
            symbol: 'f_u',
            name: 'threshold flow',
            value: kbps(split.threshold, 2),
            unit: 'kbps',
            tone: 'signal',
            note: bothSat
              ? 'No free capacity.'
              : anySat
                ? `Link ${satLink} cannot join.`
                : undefined,
          },
          {
            symbol: 'f_1,\\ f_2',
            name: 'optimal split',
            value: `${kbps(split.flows[0], 1)}, ${kbps(split.flows[1], 1)}`,
            unit: 'kbps',
          },
          {
            symbol: '\\lambda_1,\\ \\lambda_2',
            name: 'packet rates',
            value: `${fmt(split.rates[0], 1)}, ${fmt(split.rates[1], 1)}`,
            unit: 'paq/s',
            tone: 'cyanotype',
          },
          {
            symbol: 'T_{AB}',
            name: 'optimal mean delay',
            value: ms(split.T, 3),
            unit: 'ms',
            tone: split.feasible ? 'ink' : 'signal',
          },
          {
            symbol: 'T_{AB}^{\\text{one link}}',
            name: 'all on faster link',
            value: ms(allOnOne, 3),
            unit: 'ms',
          },
        ]}
      />
      <Controls>
        <Range
          symbol="\lambda_{AB}"
          label="A→B arrival rate"
          value={Math.min(state.lambdaAB, maxAB)}
          display={fmt(Math.min(state.lambdaAB, maxAB), 0)}
          unit="paq/s"
          min={0}
          max={maxAB}
          step={1}
          onChange={(lambdaAB) => set({ lambdaAB })}
        />
        <Range
          symbol="\lambda_{CD}"
          label="C→D arrival rate"
          value={state.lambdaCD}
          display={fmt(state.lambdaCD, 0)}
          unit="paq/s"
          min={0}
          max={900}
          step={10}
          onChange={(lambdaCD) =>
            set({
              lambdaCD,
              lambdaAB: Math.min(
                state.lambdaAB,
                maxABFor({ ...state, lambdaCD }),
              ),
            })
          }
        />
        <Range
          symbol="\text{share}"
          label="C→D on link 1"
          value={state.share1 * 100}
          display={fmt(state.share1 * 100, 0)}
          unit="%"
          min={0}
          max={100}
          step={5}
          onChange={(v) =>
            set({
              share1: v / 100,
              lambdaAB: Math.min(
                state.lambdaAB,
                maxABFor({ ...state, share1: v / 100 }),
              ),
            })
          }
        />
        <Range
          symbol="C_1"
          label="link 1 capacity"
          value={state.C1 / 1000}
          display={fmt(state.C1 / 1000, 0)}
          unit="kbps"
          min={500}
          max={2000}
          step={50}
          onChange={(v) =>
            set({
              C1: v * 1000,
              lambdaAB: Math.min(
                state.lambdaAB,
                maxABFor({ ...state, C1: v * 1000 }),
              ),
            })
          }
        />
        <Range
          symbol="C_2"
          label="link 2 capacity"
          value={state.C2 / 1000}
          display={fmt(state.C2 / 1000, 0)}
          unit="kbps"
          min={200}
          max={2000}
          step={50}
          onChange={(v) =>
            set({
              C2: v * 1000,
              lambdaAB: Math.min(
                state.lambdaAB,
                maxABFor({ ...state, C2: v * 1000 }),
              ),
            })
          }
        />
      </Controls>
    </Figure>
  )
}

function maxABFor(s: NetState): number {
  const r = solveNet({ ...s, lambdaAB: 0 }).residual
  const usable = Math.max(0, r[0]) + Math.max(0, r[1])
  return Math.max(0, Math.floor(usable / s.L) - 1)
}

const linkTone = ['var(--cyanotype)', 'var(--glacier)'] as const

/** Each link as a bar as long as its capacity: background, split flow, spare. */
function Links({
  state,
  split,
  highlight,
}: {
  state: NetState
  split: Split
  highlight: Highlight
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const narrow = width < 560
  const labelW = narrow ? 0 : 150
  const x = linear([0, Math.max(state.C1, state.C2)], [labelW, width - 4])
  const rowH = 26
  const rows = [
    {
      C: state.C1,
      b: state.C1 - split.residual[0],
      f: split.flows[0],
      name: 'Link 1',
    },
    {
      C: state.C2,
      b: state.C2 - split.residual[1],
      f: split.flows[1],
      name: 'Link 2',
    },
  ]
  const H = narrow ? 2 * (rowH + 46) : 2 * (rowH + 30) + 6
  const strong = highlight === 'residual'

  return (
    <div ref={ref}>
      <PanelLabel>
        <span>Link capacities, kbps</span>
        <span className="flex flex-wrap gap-x-4">
          <Key swatch="border border-slate bg-paper bg-[repeating-linear-gradient(-45deg,var(--slate)_0_1px,transparent_1px_4px)]">
            background C→D
          </Key>
          <Key swatch="bg-cyanotype">A→B on link 1</Key>
          <Key swatch="bg-glacier">A→B on link 2</Key>
        </span>
      </PanelLabel>
      <svg
        width={width}
        height={H}
        role="img"
        aria-label="Link capacities split into background, A to B flow and spare capacity"
      >
        <defs>
          <pattern
            id="bg-hatch"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-45)"
          >
            <rect width="5" height="5" fill="var(--paper)" />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="5"
              stroke="var(--slate)"
              strokeWidth="1.2"
            />
          </pattern>
        </defs>
        {rows.map((r, i) => {
          const y0 = narrow ? i * (rowH + 46) + 18 : i * (rowH + 30) + 6
          const sat = split.saturated[i] ?? false
          const bClamped = Math.min(r.b, r.C)
          const xb = x(bClamped)
          const xf = x(Math.min(bClamped + r.f, r.C))
          const xc = x(r.C)
          const alignLeft = xc - x(0) < 140
          return (
            <g key={r.name}>
              <text
                x={narrow ? 0 : 0}
                y={narrow ? y0 - 6 : y0 + 17}
                className="plot-label"
                style={{ fill: 'var(--ink)' }}
              >
                {`${r.name}, C${i + 1} = ${kbps(r.C, 0)}`}
              </text>
              <rect
                x={x(0)}
                y={y0}
                width={xc - x(0)}
                height={rowH}
                fill="var(--paper)"
                stroke="var(--rule-strong)"
              />
              <rect
                x={x(0)}
                y={y0}
                width={xb - x(0)}
                height={rowH}
                fill="url(#bg-hatch)"
                stroke={sat ? 'var(--signal)' : 'var(--rule-strong)'}
                strokeWidth={sat ? 1.5 : 1}
              />
              {!sat && (
                <rect
                  x={xb}
                  y={y0}
                  width={Math.max(0, xf - xb)}
                  height={rowH}
                  fill={linkTone[i]}
                />
              )}
              {strong && !sat && (
                <g>
                  <line
                    x1={xb}
                    x2={xc}
                    y1={y0 + rowH + 7}
                    y2={y0 + rowH + 7}
                    stroke="var(--signal)"
                    strokeWidth={1.5}
                  />
                  <line
                    x1={xb}
                    x2={xb}
                    y1={y0 + rowH + 3}
                    y2={y0 + rowH + 11}
                    stroke="var(--signal)"
                    strokeWidth={1.5}
                  />
                  <line
                    x1={xc}
                    x2={xc}
                    y1={y0 + rowH + 3}
                    y2={y0 + rowH + 11}
                    stroke="var(--signal)"
                    strokeWidth={1.5}
                  />
                </g>
              )}
              <text
                x={alignLeft ? x(0) : xc}
                y={y0 + rowH + (strong && !sat ? 22 : 14)}
                textAnchor={alignLeft ? 'start' : 'end'}
                className="plot-label"
                style={{
                  fill: sat || strong ? 'var(--signal)' : 'var(--slate)',
                }}
              >
                {sat
                  ? `saturated, C${i + 1}' = ${kbps(r.C - r.b, 0)}`
                  : `free C${i + 1}' = ${kbps(r.C - r.b, 0)}`}
              </text>
              {!sat && r.f > 0 && xf - xb > 60 && (
                <text
                  x={(xb + xf) / 2}
                  y={y0 + 17}
                  textAnchor="middle"
                  className="plot-label"
                  style={{ fill: 'var(--paper)' }}
                >
                  {`f${i + 1} = ${kbps(r.f, 0)}`}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function Key({ swatch, children }: { swatch: string; children: ReactNode }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span className={`inline-block h-2.5 w-2.5 translate-y-px ${swatch}`} />
      {children}
    </span>
  )
}

/**
 * Marginal delay of each link against the flow it carries. The optimum is a
 * horizontal level: every link in use sits at the same marginal delay, and a
 * link joins only when the level reaches the start of its curve.
 */
function MarginalPlot({
  state,
  split,
  highlight,
}: {
  state: NetState
  split: Split
  highlight: Highlight
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const narrow = width < 560
  const H = narrow ? 250 : 300
  const left = 44
  const right = 16
  const top = 16
  const bottom = H - 36
  const L = state.L
  const r = split.residual
  const bothSat = split.saturated[0] && split.saturated[1]
  const slow: 0 | 1 = split.fast === 0 ? 1 : 0
  const slowSat = split.saturated[slow]
  const marginal = (i: 0 | 1, fi: number) => (L * r[i]) / (r[i] - fi) ** 2
  const start = [
    split.saturated[0] ? Infinity : L / r[0],
    split.saturated[1] ? Infinity : L / r[1],
  ] as const
  const f = state.lambdaAB * L
  const level = bothSat
    ? Infinity
    : f <= 0
      ? start[split.fast]
      : split.feasible
        ? marginal(split.fast, split.flows[split.fast])
        : Infinity
  const refStart = bothSat
    ? 0.002
    : slowSat
      ? start[split.fast]
      : Math.max(start[0], start[1])
  const yMaxMs = bothSat
    ? 10
    : Math.max(
        refStart * 3.2,
        (Number.isFinite(level) ? level : refStart * 2.5) * 1.35,
      ) * 1000
  const xMax = bothSat
    ? Math.max(state.C1, state.C2)
    : Math.max(1, r[split.fast], slowSat ? 0 : r[slow])
  const x = linear([0, xMax], [left, width - right])
  const y = linear([0, yMaxMs], [bottom, top])
  const yS = (sec: number) => y(Math.min(sec * 1000, yMaxMs * 1.05))

  const curve = (i: 0 | 1) => {
    if (split.saturated[i]) return ''
    const n = 160
    let d = ''
    for (let k = 0; k <= n; k++) {
      const fi = (r[i] * 0.995 * k) / n
      const m = marginal(i, fi)
      if (m * 1000 > yMaxMs * 1.05) break
      d += `${d === '' ? 'M' : 'L'}${x(fi)},${yS(m)}`
    }
    return d
  }

  const levelY = Number.isFinite(level) ? yS(level) : top
  const showLevel =
    !bothSat && f > 0 && split.feasible && Number.isFinite(level)
  const thresholdFocus = highlight === 'threshold'
  const activeDots = ([0, 1] as const)
    .filter((i) => split.flows[i] > 0)
    .map((i) => x(split.flows[i]))
  const rightmostDotX = activeDots.length > 0 ? Math.max(...activeDots) : left
  const levelSingleText = `common level ${ms(level, 2)} ms`
  const stackLevel =
    width - right - levelSingleText.length * 6.8 < rightmostDotX + 16
  const levelAbove = levelY - (stackLevel ? 24 : 8) >= top + (slowSat ? 22 : 6)

  return (
    <div ref={ref} className="mt-6">
      <PanelLabel>
        <span>Marginal delay on each link, ms</span>
      </PanelLabel>
      <svg
        width={width}
        height={H}
        role="img"
        aria-label="Marginal delay curves with the common level of the optimal split"
      >
        {ticks([0, yMaxMs], 4).map((v) => (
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
              {fmt(v, v < 10 ? 1 : 0)}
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
        {ticks([0, xMax / 1000], narrow ? 4 : 6).map((v) => (
          <text
            key={v}
            x={x(v * 1000)}
            y={bottom + 16}
            textAnchor="middle"
            className="plot-label"
          >
            {fmt(v, 0)}
          </text>
        ))}
        <text
          x={width - right}
          y={bottom + 31}
          textAnchor="end"
          className="plot-label"
        >
          flow on the link (kbps)
        </text>

        {bothSat ? (
          <text
            x={(left + width - right) / 2}
            y={(top + bottom) / 2}
            textAnchor="middle"
            className="plot-label plot-halo"
            style={{ fill: 'var(--signal)' }}
          >
            both links saturated by C→D
          </text>
        ) : (
          <>
            {!split.saturated[0] && (
              <path
                d={curve(0)}
                fill="none"
                stroke={linkTone[0]}
                strokeWidth={2}
              />
            )}
            {!split.saturated[1] && (
              <path
                d={curve(1)}
                fill="none"
                stroke={linkTone[1]}
                strokeWidth={2.5}
                strokeDasharray="7 4"
              />
            )}
            {([0, 1] as const).map((i) => {
              if (split.saturated[i]) return null
              // Label each curve near its far end, where the two are apart.
              const m = (yMaxMs / 1000) * (i === 0 ? 0.82 : 0.9)
              const fl = r[i] - Math.sqrt((L * r[i]) / m)
              if (!Number.isFinite(fl) || fl < 0) return null
              return (
                <text
                  key={i}
                  x={x(fl) - 8}
                  y={yS(m)}
                  textAnchor="end"
                  className="plot-label plot-halo"
                  style={{ fill: i === 0 ? 'var(--cyanotype)' : 'var(--ink)' }}
                >
                  {`link ${i + 1}`}
                </text>
              )
            })}

            {([0, 1] as const).map((i) =>
              split.saturated[i] ? null : (
                <g key={`s${i}`}>
                  <circle
                    cx={x(0)}
                    cy={yS(start[i])}
                    r={3.5}
                    fill={linkTone[i]}
                  />
                </g>
              ),
            )}
            {slowSat ? (
              <text
                x={left + 6}
                y={top + 10}
                textAnchor="start"
                className="plot-label plot-halo"
                style={{ fill: 'var(--signal)' }}
              >
                {`link ${slow + 1} saturated by C→D`}
              </text>
            ) : (
              <>
                <line
                  x1={x(0)}
                  x2={width - right}
                  y1={yS(start[slow])}
                  y2={yS(start[slow])}
                  stroke={thresholdFocus ? 'var(--signal)' : 'var(--ink)'}
                  strokeDasharray="1 3"
                />
                <text
                  x={width - right}
                  y={yS(start[slow]) + 15}
                  textAnchor="end"
                  className="plot-label plot-halo"
                  style={{
                    fill: thresholdFocus ? 'var(--signal)' : 'var(--ink)',
                  }}
                >
                  {narrow
                    ? `L/C${slow + 1}' = ${ms(start[slow], 2)} ms, link ${slow + 1} joins above`
                    : `L/C${slow + 1}' = ${ms(start[slow], 2)} ms, link ${slow + 1} joins above this`}
                </text>
              </>
            )}

            {showLevel && (
              <g>
                <line
                  x1={left}
                  x2={width - right}
                  y1={levelY}
                  y2={levelY}
                  stroke="var(--signal)"
                  strokeWidth={1.5}
                  strokeDasharray="5 3"
                />
                {stackLevel ? (
                  <text
                    x={width - right}
                    y={levelAbove ? levelY - 21 : levelY + 14}
                    textAnchor="end"
                    className="plot-label plot-halo"
                    style={{ fill: 'var(--signal)' }}
                  >
                    <tspan x={width - right}>common level</tspan>
                    <tspan x={width - right} dy={13}>
                      {`${ms(level, 2)} ms`}
                    </tspan>
                  </text>
                ) : (
                  <text
                    x={width - right}
                    y={levelAbove ? levelY - 8 : levelY + 15}
                    textAnchor="end"
                    className="plot-label plot-halo"
                    style={{ fill: 'var(--signal)' }}
                  >
                    {levelSingleText}
                  </text>
                )}
                {([0, 1] as const).map((i) =>
                  split.flows[i] > 0 ? (
                    <g key={`f${i}`}>
                      <line
                        x1={x(split.flows[i])}
                        x2={x(split.flows[i])}
                        y1={levelY}
                        y2={bottom}
                        stroke={linkTone[i]}
                        strokeDasharray="2 3"
                      />
                      <circle
                        cx={x(split.flows[i])}
                        cy={levelY}
                        r={5}
                        fill="var(--paper)"
                        stroke={linkTone[i]}
                        strokeWidth={2}
                      />
                      <text
                        x={x(split.flows[i]) + 6}
                        y={bottom - 6}
                        className="plot-label plot-halo"
                        style={{ fill: 'var(--ink)' }}
                      >
                        {`f${i + 1}`}
                      </text>
                    </g>
                  ) : null,
                )}
              </g>
            )}
          </>
        )}
      </svg>
    </div>
  )
}

/** The same two panels, driven by the steps of a worked exam question. */
export function ExamBifurcationFigure({
  n,
  title,
  state,
  highlight,
}: {
  n: string
  title: string
  state: NetState
  highlight: Highlight
}) {
  const split = solveNet(state)
  return (
    <Figure
      n={n}
      title={title}
      label="Two links of the exam network and their marginal delays at the current step"
    >
      <Links state={state} split={split} highlight={highlight} />
      <MarginalPlot state={state} split={split} highlight={highlight} />
    </Figure>
  )
}
