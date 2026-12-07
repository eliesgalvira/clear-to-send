import { MathText } from '@/components/math/Tex.tsx'

export type ExamItem = {
  id: string
  source: string
  question: string
  answer: string
  action?: { label: string; onClick: () => void }
}

/** Exam questions as ruled rows: source, question, computed answer. */
export function ExamList({ items }: { items: ExamItem[] }) {
  return (
    <ol className="border-t border-rule">
      {items.map((it) => (
        <li key={it.id} className="border-b border-rule py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="num text-[13px] text-cyanotype">{it.source}</span>
            {it.action !== undefined && (
              <button
                type="button"
                onClick={it.action.onClick}
                className="border-b border-ink pb-0.5 text-[14px] text-ink hover:text-cyanotype"
              >
                {it.action.label}
              </button>
            )}
          </div>
          <p className="mt-2 text-ink">
            <MathText>{it.question}</MathText>
          </p>
          <p className="mt-1 text-[16px] text-slate">
            <MathText>{it.answer}</MathText>
          </p>
        </li>
      ))}
    </ol>
  )
}
