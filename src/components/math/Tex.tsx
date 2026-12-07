import katex from 'katex'
import { Fragment, useMemo } from 'react'

function render(tex: string, display: boolean): string {
  return katex.renderToString(tex, {
    displayMode: display,
    throwOnError: false,
    strict: 'ignore',
    output: 'htmlAndMathml',
  })
}

/** Inline KaTeX. */
export function Tex({ children }: { children: string }) {
  const html = useMemo(() => render(children, false), [children])
  return <span dangerouslySetInnerHTML={{ __html: html }} />
}

/** Display equation set on the paper with its number in the margin. */
export function Eq({ children, n }: { children: string; n?: string }) {
  const html = useMemo(() => render(children, true), [children])
  return (
    <div className="relative my-7 overflow-x-auto overflow-y-hidden px-1 py-1">
      <div dangerouslySetInnerHTML={{ __html: html }} />
      {n !== undefined && (
        <span className="num absolute top-1/2 right-0 -translate-y-1/2 text-[13px] text-slate max-sm:hidden">
          ({n})
        </span>
      )}
    </div>
  )
}

/** Text with $inline math$ segments. */
export function MathText({ children }: { children: string }) {
  const parts = children.split(/(\$[^$]+\$)/g)
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('$') && part.endsWith('$') && part.length > 2 ? (
          <Tex key={i}>{part.slice(1, -1)}</Tex>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}
