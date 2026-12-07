/** SVG pattern for waiting states: frost ground with glacier diagonals. */
export function HatchDefs({ id }: { id: string }) {
  return (
    <defs>
      <pattern
        id={id}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="6" height="6" fill="var(--frost)" />
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="6"
          stroke="var(--glacier)"
          strokeWidth="2"
        />
      </pattern>
    </defs>
  )
}
