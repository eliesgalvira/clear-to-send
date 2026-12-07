import { type ReactNode } from 'react'

/** The text column. Figures inside it break out to the full width. */
export function Column({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[680px] px-4 sm:px-0">{children}</div>
}

export function PageHead({
  tema,
  title,
  children,
}: {
  tema: string
  title: string
  children?: ReactNode
}) {
  return (
    <header className="pt-14 pb-4 sm:pt-20">
      <div className="num text-[13px] tracking-wide text-cyanotype">
        Tema {tema}
      </div>
      <h1 className="mt-3 text-[34px] text-ink sm:text-[44px]">{title}</h1>
      {children !== undefined && (
        <div className="mt-5 text-[19px] leading-relaxed text-ink">
          {children}
        </div>
      )}
    </header>
  )
}

export function Section({
  n,
  title,
  children,
}: {
  n: string
  title: string
  children: ReactNode
}) {
  return (
    <section className="mt-16">
      <h2 className="flex items-baseline gap-4 border-t border-rule pt-6 text-[26px] text-ink">
        <span className="num text-[14px] font-normal text-cyanotype">{n}</span>
        <span>{title}</span>
      </h2>
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  )
}

export function P({ children }: { children: ReactNode }) {
  return <p className="text-ink">{children}</p>
}
