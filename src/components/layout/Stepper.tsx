import { type ReactNode } from 'react'
import { MathText } from '@/components/math/Tex.tsx'

/** An exam statement set between two hairlines, its source above it. */
export function Statement({
  source,
  children,
}: {
  source: string
  children: ReactNode
}) {
  return (
    <div>
      <div className="num text-[13px] text-cyanotype">{source}</div>
      <blockquote className="mt-2 border-y border-rule py-4 text-[17px] leading-relaxed text-ink">
        {children}
      </blockquote>
    </div>
  )
}

/**
 * Worked steps. Steps up to the active one are shown in full; later ones show
 * only their title, so the solution builds one step at a time.
 */
export function Stepper({
  steps,
  active,
  onActive,
}: {
  steps: { title: string; body: string }[]
  active: number
  onActive: (i: number) => void
}) {
  return (
    <div>
      <ol className="border-t border-rule">
        {steps.map((s, i) => {
          const open = i <= active
          const current = i === active
          return (
            <li key={s.title} className="border-b border-rule">
              <button
                type="button"
                onClick={() => onActive(i)}
                aria-current={current ? 'step' : undefined}
                className="flex w-full items-baseline gap-4 py-4 text-left"
              >
                <span
                  className={`num text-[14px] ${current ? 'text-signal' : 'text-cyanotype'}`}
                >
                  {i + 1}/{steps.length}
                </span>
                <span
                  className={`font-display text-[19px] font-medium ${
                    open ? 'text-ink' : 'text-slate'
                  } ${current ? 'underline decoration-signal decoration-2 underline-offset-6' : ''}`}
                >
                  {s.title}
                </span>
              </button>
              {open && (
                <p
                  className={`pb-5 pl-[3.25rem] ${current ? 'text-ink' : 'text-slate'}`}
                >
                  <MathText>{s.body}</MathText>
                </p>
              )}
            </li>
          )
        })}
      </ol>
      {active < steps.length - 1 && (
        <button
          type="button"
          onClick={() => onActive(active + 1)}
          className="mt-5 bg-ink px-4 py-2 text-[15px] text-paper hover:bg-cyanotype"
        >
          Next step
        </button>
      )}
    </div>
  )
}
