import katex from 'katex'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'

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
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [scrollState, setScrollState] = useState({ left: false, right: false })

  useEffect(() => {
    const el = scrollerRef.current
    if (el === null) return
    let cancelled = false
    const update = () => {
      if (cancelled) return
      const maxScroll = el.scrollWidth - el.clientWidth
      const next = {
        left: maxScroll > 2 && el.scrollLeft > 2,
        right: maxScroll > 2 && el.scrollLeft < maxScroll - 2,
      }
      setScrollState((prev) =>
        prev.left === next.left && prev.right === next.right ? prev : next,
      )
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    if (el.firstElementChild !== null) observer.observe(el.firstElementChild)
    el.addEventListener('scroll', update, { passive: true })
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(update)
    }
    return () => {
      cancelled = true
      observer.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [html])

  const overflows = scrollState.left || scrollState.right

  return (
    <div className="relative my-7">
      <div className="relative">
        <div
          ref={scrollerRef}
          tabIndex={overflows ? 0 : undefined}
          className="eq-display overflow-x-auto overflow-y-hidden px-1 py-1"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {scrollState.left && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-paper via-paper/85 to-transparent"
          />
        )}
        {scrollState.right && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-paper via-paper/85 to-transparent"
          />
        )}
      </div>
      {overflows && (
        <div
          aria-hidden="true"
          className="num mt-0.5 text-right text-[11px] text-slate"
        >
          {scrollState.left && scrollState.right
            ? '← scroll →'
            : scrollState.right
              ? 'scroll →'
              : '← scroll'}
        </div>
      )}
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
