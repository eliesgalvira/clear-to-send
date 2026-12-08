import { type PointerEvent, useMemo, useState } from 'react'
import { Figure, PanelLabel } from '@/components/figure/Figure.tsx'
import { Readouts, type Readout } from '@/components/figure/Readouts.tsx'
import { Controls, Range, Segmented } from '@/components/figure/Controls.tsx'
import { HatchDefs } from '@/components/figure/Hatch.tsx'
import { clamp, linear, ticks } from '@/components/figure/plot.ts'
import { Tex } from '@/components/math/Tex.tsx'
import {
  type QueueResult,
  projections,
  solveQueue,
  waitDistribution,
} from '@/domain/queues.ts'
import {
  type QueueState,
  maxA,
  normalize,
  specOf,
  systemOf,
  systems,
} from '@/figures/queue-systems.ts'
import { fmt, ms, prob } from '@/lib/format.ts'
import { useWidth } from '@/lib/use-width.ts'

export type Projection = 'N' | 'Nq' | 'Ns' | 'Tw'

const projectionOptions = [
  { value: 'N', label: <Tex>{'N'}</Tex> },
  { value: 'Nq', label: <Tex>{'N_q = \\max(0,\\,N-m)'}</Tex> },
  { value: 'Ns', label: <Tex>{'N_s = \\min(N,\\,m)'}</Tex> },
  { value: 'Tw', label: <Tex>{'T_w'}</Tex> },
] as const

export function ChainFigure({
  state,
  onState,
  projection,
  onProjection,
}: {
  state: QueueState
  onState: (s: QueueState) => void
  projection: Projection
  onProjection: (p: Projection) => void
}) {
  const r = useMemo(() => solveQueue(specOf(state)), [state])
  const sys = systemOf(state.system)
  const finite = Number.isFinite(r.K)
  const [wrapRef, plateWidth] = useWidth<HTMLDivElement>()
  const narrow = plateWidth < 560
  const shown = finite
    ? r.K
    : narrow
      ? Math.max(state.m + 3, 6)
      : Math.max(state.m + 6, 10)
  const [cut, setCut] = useState(() => Math.min(state.m, shown))
  const k = clamp(cut, 1, shown)

  const set = (patch: Partial<QueueState>) =>
    onState(normalize({ ...state, ...patch }))

  const readouts: Readout[] = [
    { symbol: '\\rho = A/m', name: 'load', value: fmt(r.rho, 3) },
    { symbol: 'p_0', name: 'empty', value: prob(r.p[0] ?? 0) },
    {
      symbol: 'P_B = p_K',
      name: 'lost',
      value: finite ? prob(r.PB) : '0',
      tone: r.PB > 0 ? 'signal' : 'ink',
    },
    {
      symbol: '\\lambda_c',
      name: 'carried',
      value: fmt(r.lambdaC, 1),
      unit: 'paq/s',
      note: r.PB > 0 ? <>Little's law uses this rate.</> : undefined,
    },
    {
      symbol: 'P_w',
      name: 'arrival waits',
      value: prob(r.Pwait),
    },
    {
      symbol: 'P(T_w>0\\mid\\text{acc.})',
      name: '',
      value: prob(r.PwaitAccepted),
    },
    {
      symbol: 'P(N_q \\ge 1)',
      name: '',
      value: prob(r.PqPositive),
    },
    { symbol: 'N', name: 'in system', value: fmt(r.N, 3), unit: 'paq' },
    { symbol: 'N_q', name: 'in queue', value: fmt(r.Nq, 3), unit: 'paq' },
    { symbol: 'N_s', name: 'in service', value: fmt(r.Ns, 3), unit: 'paq' },
    { symbol: 'T', name: 'in system', value: ms(r.T, 2), unit: 'ms' },
    { symbol: 'T_w', name: 'waiting', value: ms(r.Tw, 2), unit: 'ms' },
  ]

  return (
    <Figure
      n="2.1"
      title="Birth-death chain and steady-state distribution"
      label="State diagram of a birth-death queue with a draggable balance cut, and the probability of each state below it"
    >
      <div ref={wrapRef} />
      <Segmented
        name="system"
        legend="Queueing system"
        options={systems.map((s) => ({ value: s.id, label: s.label }))}
        value={state.system}
        onChange={(system) => set({ system })}
      />
      <Chain r={r} shown={shown} k={k} onCut={setCut} projection={projection} />
      <div className="mt-2">
        <Segmented
          name="projection"
          legend="Random variable shown under the chain"
          options={projectionOptions}
          value={projection}
          onChange={onProjection}
        />
      </div>
      {projection === 'Tw' ? (
        <WaitPanel r={r} />
      ) : (
        <Bars r={r} shown={shown} k={k} projection={projection} />
      )}
      <Readouts
        items={readouts}
        columns="grid-cols-2 sm:grid-cols-4 lg:grid-cols-6"
      />
      <Controls>
        <Range
          symbol="A"
          label="offered traffic"
          value={state.A}
          display={fmt(state.A, 2)}
          unit="Er"
          min={0.05}
          max={maxA(state)}
          step={0.01}
          onChange={(A) => set({ A })}
        />
        {sys.m === 'many' && (
          <Range
            symbol="m"
            label="servers"
            value={state.m}
            display={String(state.m)}
            min={2}
            max={10}
            step={1}
            onChange={(m) => set({ m })}
          />
        )}
        {sys.q === 'finite' && (
          <Range
            symbol="q"
            label={`queue places, K = ${state.m + state.q}`}
            value={state.q}
            display={String(state.q)}
            min={1}
            max={10}
            step={1}
            onChange={(q) => set({ q })}
          />
        )}
        <Range
          symbol="T_s"
          label="service time"
          value={state.Ts * 1000}
          display={fmt(state.Ts * 1000, 0)}
          unit="ms"
          min={1}
          max={200}
          step={1}
          onChange={(v) => set({ Ts: v / 1000 })}
        />
        <Range
          symbol="k"
          label="balance cut"
          value={k}
          display={String(k)}
          min={1}
          max={shown}
          step={1}
          onChange={setCut}
        />
      </Controls>
    </Figure>
  )
}

/** Horizontal layout shared by the chain and the bars, so state n sits above its bar. */
function useLayout(width: number, shown: number, infinite: boolean) {
  const pad = 22
  const slots = shown + (infinite ? 1 : 0)
  const x = linear([0, slots], [pad, width - pad])
  const dx = x(1) - x(0)
  return { x, dx, pad }
}

function Chain({
  r,
  shown,
  k,
  onCut,
  projection,
}: {
  r: QueueResult
  shown: number
  k: number
  onCut: (k: number) => void
  projection: Projection
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const infinite = !Number.isFinite(r.K)
  const { x, dx } = useLayout(width, shown, infinite)
  const radius = Math.min(15, dx * 0.32)
  const H = 166
  const cy = 78
  const roomy = dx >= 48
  const states = Array.from({ length: shown + 1 }, (_, n) => n)
  const muLabel = (n: number) => {
    const c = Math.min(n, r.m)
    return c === 1 ? 'μ' : `${c}μ`
  }
  const flowIn = r.lambda * (r.p[k - 1] ?? 0)
  const flowOut = Math.min(k, r.m) * r.mu * (r.p[k] ?? 0)
  const cutX = (x(k - 1) + x(k)) / 2

  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return
    const box = e.currentTarget.getBoundingClientRect()
    const n = Math.round(x.invert(e.clientX - box.left) + 0.5)
    onCut(clamp(n, 1, shown))
  }

  const nodeFill = (n: number) =>
    n === r.K ? 'var(--signal)' : n >= r.m ? 'var(--frost)' : 'var(--paper)'

  return (
    <div ref={ref} className="relative mt-4 select-none">
      <svg
        width={width}
        height={H}
        role="img"
        aria-label={`Birth-death chain with states 0 to ${infinite ? 'infinity' : r.K}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag(e)
        }}
        onPointerMove={drag}
        className="cursor-ew-resize touch-pan-y"
      >
        <defs>
          <marker
            id="arrow-fwd"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0,0L8,4L0,8Z" fill="var(--cyanotype)" />
          </marker>
          <marker
            id="arrow-back"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0,0L8,4L0,8Z" fill="var(--ink)" />
          </marker>
        </defs>

        {states.slice(0, -1).map((n) => {
          const a = x(n) + radius * 0.7
          const b = x(n + 1) - radius * 0.7
          const mid = (a + b) / 2
          const near = n === k - 1
          return (
            <g key={n} opacity={projection === 'N' || near ? 1 : 0.85}>
              <path
                d={`M${a},${cy - radius * 0.7} Q${mid},${cy - radius - 20} ${b},${cy - radius * 0.7}`}
                fill="none"
                stroke="var(--cyanotype)"
                strokeWidth={near ? 2 : 1.25}
                markerEnd="url(#arrow-fwd)"
              />
              <path
                d={`M${b},${cy + radius * 0.7} Q${mid},${cy + radius + 20} ${a},${cy + radius * 0.7}`}
                fill="none"
                stroke="var(--ink)"
                strokeWidth={near ? 2 : 1.25}
                markerEnd="url(#arrow-back)"
              />
            </g>
          )
        })}
        {infinite && (
          <text
            x={x(shown + 0.75)}
            y={cy + 4}
            textAnchor="middle"
            className="plot-label"
            style={{ fill: 'var(--ink)' }}
          >
            …
          </text>
        )}

        <line
          x1={cutX}
          x2={cutX}
          y1={30}
          y2={H - 14}
          stroke="var(--signal)"
          strokeWidth={2}
          strokeDasharray="5 3"
        />
        <rect
          x={cutX - 6}
          y={H - 14}
          width={12}
          height={12}
          fill="var(--signal)"
        />

        {states.slice(0, -1).map((n) => {
          const a = x(n) + radius * 0.7
          const b = x(n + 1) - radius * 0.7
          const mid = (a + b) / 2
          const near = n === k - 1
          if (!roomy && !near) return null
          return (
            <g key={`lbl-${n}`} opacity={projection === 'N' || near ? 1 : 0.85}>
              <text
                x={mid}
                y={cy - radius - 16}
                textAnchor="middle"
                className="plot-label plot-halo"
                style={{ fill: 'var(--cyanotype)' }}
              >
                λ
              </text>
              <text
                x={mid}
                y={cy + radius + 24}
                textAnchor="middle"
                className="plot-label plot-halo"
                style={{ fill: 'var(--ink)' }}
              >
                {muLabel(n + 1)}
              </text>
            </g>
          )
        })}

        {states.map((n) => (
          <g key={n}>
            <circle
              cx={x(n)}
              cy={cy}
              r={radius}
              fill={nodeFill(n)}
              stroke={n === r.K ? 'var(--signal)' : 'var(--ink)'}
              strokeWidth={1.25}
            />
            <text
              x={x(n)}
              y={cy + 4}
              textAnchor="middle"
              className="plot-label"
              style={{
                fill: n === r.K ? 'var(--paper)' : 'var(--ink)',
                fontSize: radius < 11 ? 10 : 12,
              }}
            >
              {n}
            </text>
          </g>
        ))}
      </svg>
      <CutFlows
        x={cutX}
        width={width}
        k={k}
        m={r.m}
        flowIn={flowIn}
        flowOut={flowOut}
      />
    </div>
  )
}

/** The two flows across the cut, set in KaTeX right at the cut. */
function CutFlows({
  x,
  width,
  k,
  m,
  flowIn,
  flowOut,
}: {
  x: number
  width: number
  k: number
  m: number
  flowIn: number
  flowOut: number
}) {
  const box = 300
  const left = clamp(x - box / 2, 0, Math.max(0, width - box))
  const c = Math.min(k, m)
  const mu = c === 1 ? '\\mu' : `${c}\\mu`
  return (
    <div
      className="pointer-events-none absolute top-0 text-center text-[13px] leading-tight whitespace-nowrap text-signal"
      style={{ left, width: box }}
    >
      <span className="bg-ice px-1">
        <Tex>{`\\lambda p_{${k - 1}} = ${fmt(flowIn, 3)}`}</Tex>
        <span className="mx-1.5 text-slate">and</span>
        <Tex>{`${mu}\\, p_{${k}} = ${fmt(flowOut, 3)}`}</Tex>
      </span>
    </div>
  )
}

function Bars({
  r,
  shown,
  k,
  projection,
}: {
  r: QueueResult
  shown: number
  k: number
  projection: Exclude<Projection, 'Tw'>
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const infinite = !Number.isFinite(r.K)
  const { x, dx } = useLayout(width, shown, infinite)
  const hatchId = 'bars-hatch'
  const H = 200
  const top = 26
  const bottom = H - 36
  const { nq, ns } = useMemo(() => projections(r), [r])
  const barW = Math.max(4, Math.min(26, dx * 0.55))

  // Each bar: where it sits (state position), its height, and its zone.
  type Bar = {
    at: number
    value: number
    label: string
    zone: 'free' | 'wait' | 'lost'
  }
  const zone = (n: number): Bar['zone'] =>
    n === r.K ? 'lost' : n >= r.m ? 'wait' : 'free'
  let bars: Bar[]
  let ghosts: number[] = []
  if (projection === 'N') {
    bars = Array.from({ length: shown + 1 }, (_, n) => ({
      at: n,
      value: r.p[n] ?? 0,
      label: String(n),
      zone: zone(n),
    }))
  } else if (projection === 'Nq') {
    bars = Array.from({ length: shown - r.m + 1 }, (_, j) => ({
      at: r.m + j,
      value: nq[j] ?? 0,
      label: String(j),
      zone: j === 0 ? 'free' : zone(r.m + j),
    }))
    ghosts = Array.from({ length: r.m }, (_, n) => n)
  } else {
    bars = Array.from({ length: r.m + 1 }, (_, j) => ({
      at: j,
      value: ns[j] ?? 0,
      label: String(j),
      zone: 'free',
    }))
    ghosts = Array.from({ length: shown - r.m }, (_, i) => r.m + 1 + i)
  }
  const yMax = Math.max(0.05, ...bars.map((b) => b.value)) * 1.12
  const y = linear([0, yMax], [bottom, top])
  const fill = (z: Bar['zone']) =>
    z === 'lost'
      ? 'var(--signal)'
      : z === 'wait'
        ? `url(#${hatchId})`
        : 'var(--cyanotype)'
  const tail = infinite
    ? 1 - r.p.slice(0, shown + 1).reduce((s, p) => s + p, 0)
    : 0
  const uniform =
    projection === 'N' &&
    !infinite &&
    r.p.every((p) => Math.abs(p - 1 / (r.K + 1)) < 1e-9)
  const variable =
    projection === 'N' ? 'n' : projection === 'Nq' ? 'n_q' : 'n_s'

  return (
    <div ref={ref} className="mt-3">
      <PanelLabel>
        <span>
          {projection === 'N'
            ? 'State probabilities P(N = n)'
            : projection === 'Nq'
              ? 'Queue occupancy P(N_q = n_q), states 0 to m merge at 0'
              : 'Busy servers P(N_s = n_s), states m and above merge at m'}
        </span>
        {projection !== 'Ns' && (
          <ZoneKey hasLoss={!infinite} projection={projection} />
        )}
      </PanelLabel>
      <svg
        width={width}
        height={H}
        role="img"
        aria-label="Probability of each value"
      >
        <HatchDefs id={hatchId} />
        {ticks([0, yMax], 3).map((v) => (
          <g key={v}>
            <line
              x1={x(0) - 14}
              x2={width - 4}
              y1={y(v)}
              y2={y(v)}
              stroke="var(--rule)"
              strokeWidth={v === 0 ? 0 : 1}
            />
            {v > 0 && (
              <text x={x(0) - 14} y={y(v) - 3} className="plot-label">
                {fmt(v, 2)}
              </text>
            )}
          </g>
        ))}
        {ghosts.map((n) => (
          <rect
            key={`g${n}`}
            x={x(n) - barW / 2}
            y={y(r.p[n] ?? 0)}
            width={barW}
            height={bottom - y(r.p[n] ?? 0)}
            fill="none"
            stroke="var(--rule-strong)"
            strokeDasharray="3 2"
          />
        ))}
        {bars.map((b) => (
          <rect
            key={b.at}
            x={x(b.at) - barW / 2}
            y={y(b.value)}
            width={barW}
            height={Math.max(0, bottom - y(b.value))}
            fill={fill(b.zone)}
            stroke={b.zone === 'wait' ? 'var(--glacier)' : 'none'}
          />
        ))}
        {projection === 'N' &&
          [k - 1, k].map((n) => {
            const v = r.p[n] ?? 0
            return (
              <text
                key={n}
                x={x(n)}
                y={y(v) - 5}
                textAnchor="middle"
                className="plot-label plot-halo"
                style={{ fill: 'var(--signal)' }}
              >
                {fmt(v, 3)}
              </text>
            )
          })}
        <line
          x1={x(0) - 14}
          x2={width - 4}
          y1={bottom}
          y2={bottom}
          stroke="var(--ink)"
        />
        {bars.map((b) => (
          <text
            key={b.at}
            x={x(b.at)}
            y={bottom + 15}
            textAnchor="middle"
            className="plot-label"
          >
            {b.label}
          </text>
        ))}
        <text x={x(0) - 14} y={bottom + 32} className="plot-label">
          {variable}
        </text>
        {infinite && projection !== 'Ns' && (
          <text
            x={width - 4}
            y={top - 8}
            textAnchor="end"
            className="plot-label plot-halo"
          >
            {`P(N > ${shown}) = ${fmt(tail, 3)}, off the right edge`}
          </text>
        )}
        {uniform && (
          <text
            x={(x(0) + x(r.K)) / 2}
            y={y(1 / (r.K + 1)) - 22}
            textAnchor="middle"
            className="plot-label plot-halo"
            style={{ fill: 'var(--ink)' }}
          >
            {`every state 1/(K+1) = ${fmt(1 / (r.K + 1), 4)}`}
          </text>
        )}
      </svg>
    </div>
  )
}

function ZoneKey({
  hasLoss,
  projection,
}: {
  hasLoss: boolean
  projection: 'N' | 'Nq'
}) {
  const swatch = 'inline-block h-2.5 w-2.5 translate-y-px'
  return (
    <span className="flex flex-wrap gap-x-4">
      <span className="flex items-baseline gap-1.5">
        <span className={`${swatch} bg-cyanotype`} />
        {projection === 'N' ? 'arrival served at once' : 'queue empty'}
      </span>
      <span className="flex items-baseline gap-1.5">
        <span
          className={`${swatch} border border-glacier bg-frost bg-[repeating-linear-gradient(45deg,var(--glacier)_0_1.5px,transparent_1.5px_4px)]`}
        />
        arrival waits
      </span>
      {hasLoss && (
        <span className="flex items-baseline gap-1.5">
          <span className={`${swatch} bg-signal`} />
          arrival lost
        </span>
      )}
    </span>
  )
}

function WaitPanel({ r }: { r: QueueResult }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const w = useMemo(() => waitDistribution(r), [r])
  const H = 210
  const left = 26
  const right = 12
  const top = 26
  const bottom = H - 40
  const spikeX = left + 6

  // Show the time axis out to where 99% of the waiting mass has gone.
  const rate = r.m * r.mu
  let tMax = 5 / rate
  while (w.survival(tMax) > 0.01 * Math.max(1e-6, 1 - w.atom) && tMax < 1e4)
    tMax *= 1.5
  const xs = linear([0, tMax], [spikeX, width - right])
  const samples = 160
  const pts = Array.from({ length: samples + 1 }, (_, i) => {
    const t = (tMax * i) / samples
    return [t, i === 0 ? w.density(1e-12) : w.density(t)] as const
  })
  const dMax = Math.max(1e-9, ...pts.map((p) => p[1])) * 1.1
  const y = linear([0, dMax], [bottom, top])
  const area =
    `M${xs(0)},${bottom}` +
    pts.map(([t, d]) => `L${xs(t)},${y(d)}`).join('') +
    `L${xs(tMax)},${bottom}Z`
  const atomY = linear([0, 1], [bottom, top])(w.atom)
  const waitMass = 1 - w.atom

  return (
    <div ref={ref} className="mt-3">
      <PanelLabel>Waiting time of an accepted packet</PanelLabel>
      <svg
        width={width}
        height={H}
        role="img"
        aria-label="Waiting time distribution with a point mass at zero"
      >
        <line
          x1={left}
          x2={width - right}
          y1={bottom}
          y2={bottom}
          stroke="var(--ink)"
        />
        <path
          d={area}
          fill="var(--frost)"
          stroke="var(--cyanotype)"
          strokeWidth={1.5}
        />
        <line
          x1={spikeX}
          x2={spikeX}
          y1={bottom}
          y2={atomY + 6}
          stroke="var(--ink)"
          strokeWidth={2.5}
        />
        <path
          d={`M${spikeX - 5},${atomY + 8}L${spikeX},${atomY}L${spikeX + 5},${atomY + 8}Z`}
          fill="var(--ink)"
        />
        <text
          x={spikeX + 10}
          y={Math.max(top + 4, atomY + 4)}
          className="plot-label plot-halo"
          style={{ fill: 'var(--ink)' }}
        >
          {`P(T_w = 0) = ${fmt(w.atom, 4)}, spike at t = 0`}
        </text>
        {waitMass > 0.002 && (
          <text
            x={xs(tMax * 0.18)}
            y={Math.min(bottom - 8, y(w.density(tMax * 0.18)) - 8)}
            className="plot-label plot-halo"
            style={{ fill: 'var(--cyanotype)' }}
          >
            {`tail area ${fmt(waitMass, 4)}`}
          </text>
        )}
        {ticks([0, tMax * 1000], width < 520 ? 3 : 5).map((v) => (
          <text
            key={v}
            x={xs(v / 1000)}
            y={bottom + 16}
            textAnchor="middle"
            className="plot-label"
          >
            {fmt(v, v < 10 ? 1 : 0)}
          </text>
        ))}
        <text
          x={width - right}
          y={bottom + 32}
          textAnchor="end"
          className="plot-label"
        >
          t (ms)
        </text>
      </svg>
    </div>
  )
}
