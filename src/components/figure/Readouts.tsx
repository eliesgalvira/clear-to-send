import { type ReactNode } from 'react'
import { Tex } from '@/components/math/Tex.tsx'

export type Readout = {
  /** KaTeX symbol. */
  symbol: string
  /** What it is, in words. */
  name: string
  value: string
  unit?: string
  tone?: 'ink' | 'cyanotype' | 'signal'
  note?: ReactNode
}

const toneClass = {
  ink: 'text-ink',
  cyanotype: 'text-cyanotype',
  signal: 'text-signal',
} as const

/**
 * Computed values as a ruled table: hairlines between cells, no boxes.
 * Columns reflow from six to two as the plate narrows.
 */
export function Readouts({
  items,
  columns = 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
}: {
  items: Readout[]
  columns?: string
}) {
  return (
    <dl
      className={`mt-6 grid border-t border-rule ${columns}`}
      aria-live="polite"
    >
      {items.map((r) => (
        <div
          key={r.symbol}
          className="border-b border-rule py-3 pr-3 [&:not(:first-child)]:pl-0"
        >
          <dt className="flex items-baseline gap-2 text-[13px] leading-snug text-slate">
            <span className="whitespace-nowrap text-ink">
              <Tex>{r.symbol}</Tex>
            </span>
            <span>{r.name}</span>
          </dt>
          <dd
            className={`num mt-1 text-[19px] leading-tight ${toneClass[r.tone ?? 'ink']}`}
          >
            {r.value}
            {r.unit !== undefined && (
              <span className="ml-1 text-[13px] text-slate">{r.unit}</span>
            )}
          </dd>
          {r.note !== undefined && (
            <dd className="mt-1 text-[12px] leading-snug text-slate">
              {r.note}
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
}
