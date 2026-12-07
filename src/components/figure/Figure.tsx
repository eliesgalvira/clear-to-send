import { type ReactNode } from 'react'

/**
 * A numbered figure on a full-width ice band. No box: a hairline above and
 * below, the number set in the margin, the caption under the drawing.
 */
export function Figure({
  n,
  title,
  label,
  children,
}: {
  n: string
  title: ReactNode
  label: string
  children: ReactNode
}) {
  return (
    <figure
      aria-label={label}
      className="relative my-14 border-y border-rule bg-ice [width:100vw] [margin-left:calc(50%-50vw)]"
    >
      <div className="mx-auto max-w-[1120px] px-4 pt-6 pb-8 sm:px-8 sm:pt-8 sm:pb-10">
        <figcaption className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="num text-[13px] tracking-wide text-cyanotype">
            Fig. {n}
          </span>
          <span className="font-display text-[17px] font-medium text-ink">
            {title}
          </span>
        </figcaption>
        {children}
      </div>
    </figure>
  )
}

/** Sub-panel heading inside a figure, a mono label over a hairline. */
export function PanelLabel({ children }: { children: ReactNode }) {
  return (
    <div className="num mb-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-rule pb-1 text-[12px] text-slate">
      {children}
    </div>
  )
}
