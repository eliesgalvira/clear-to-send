declare module 'opentype.js' {
  export type BoundingBox = { x1: number; y1: number; x2: number; y2: number }
  export type PathData = {
    toPathData(decimals?: number): string
    getBoundingBox(): BoundingBox
  }
  export type Glyph = {
    advanceWidth: number
    getPath(x: number, y: number, fontSize: number): PathData
  }
  export type Font = {
    unitsPerEm: number
    ascender: number
    charToGlyph(char: string): Glyph
    getKerningValue(left: Glyph, right: Glyph): number
  }
  const opentype: { parse(buffer: ArrayBuffer): Font }
  export default opentype
}
