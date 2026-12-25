/** Рисует скруглённый прямоугольник. */
export const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void => {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/** Обрезает строку с многоточием под ширину maxWidth. */
export const fitLine = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string => {
  if (ctx.measureText(text).width <= maxWidth) return text
  let cut = text
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1)
  }
  return `${cut.trimEnd()}…`
}

/** Переносит текст по словам, не более maxLines строк. */
export const wrapText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] => {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (!current || ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
      continue
    }
    lines.push(current)
    current = word
  }
  if (current) lines.push(current)
  if (lines.length <= maxLines) {
    return lines.map((line) => fitLine(ctx, line, maxWidth))
  }
  const trimmed = lines.slice(0, maxLines)
  trimmed[maxLines - 1] = fitLine(ctx, `${trimmed[maxLines - 1]} …`, maxWidth)
  return trimmed
}

/** Плашка-бейдж; возвращает её ширину. */
export const drawPill = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  style: { font: string; bg: string; border: string; color: string }
): number => {
  ctx.font = `600 10px ${style.font}`
  const w = ctx.measureText(text).width + 12
  const h = 18
  roundRect(ctx, x, y, w, h, 5)
  ctx.fillStyle = style.bg
  ctx.fill()
  ctx.strokeStyle = style.border
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = style.color
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x + 6, y + h / 2 + 0.5)
  return w
}
