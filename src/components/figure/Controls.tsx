import { type ReactNode, useId } from 'react'
import { Tex } from '@/components/math/Tex.tsx'

/** A row of controls under the readouts. */
export function Controls({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
      {children}
    </div>
  )
}

export function Range({
  symbol,
  label,
  value,
  display,
  unit,
  min,
  max,
  step,
  onChange,
}: {
  symbol: string
  label: string
  value: number
  display: string
  unit?: string
  min: number
  max: number
  step: number
  onChange: (v: number) => void
}) {
  const id = useId()
  return (
    <div>
      <label
        htmlFor={id}
        className="flex items-baseline justify-between gap-3 text-[14px] text-ink"
      >
        <span className="flex items-baseline gap-2">
          <span className="whitespace-nowrap">
            <Tex>{symbol}</Tex>
          </span>
          <span className="text-slate">{label}</span>
        </span>
        <span className="num text-[14px]">
          {display}
          {unit !== undefined && (
            <span className="ml-1 text-[12px] text-slate">{unit}</span>
          )}
        </span>
      </label>
      <input
        id={id}
        className="range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

export type Option<T extends string> = { value: T; label: ReactNode }

/**
 * Radio group drawn as text with an underline for the selected option, the
 * way a printed table of contents marks the current entry.
 */
export function Segmented<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string
  legend: string
  options: readonly Option<T>[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="flex flex-wrap gap-x-3.5 gap-y-1 border-b border-rule sm:gap-x-5">
        {options.map((o) => {
          const checked = o.value === value
          return (
            <label
              key={o.value}
              className={`-mb-px cursor-pointer border-b-2 pt-1 pb-2 text-[13px] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-cyanotype sm:text-[14px] ${
                checked
                  ? 'border-cyanotype text-ink'
                  : 'border-transparent text-slate hover:text-ink'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function Symbol({ children }: { children: string }) {
  return <Tex>{children}</Tex>
}
