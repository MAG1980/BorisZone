import type { Ps } from '@/data/types/ps'
import type { VlLookup } from '@/lib/vl'
import { getVlKind, getVlVoltage } from '@/lib/vl'
import type { PsVlLink, PsVlRole } from '@/lib/psVl'
import { drawPill, fitLine, roundRect, wrapText } from './canvasText'

/** Отступ диаграммы от краёв canvas. */
export const DIAGRAM_PAD = 16

/** Высота одной строки (ВЛ) в диаграмме. */
export const DIAGRAM_ROW_H = 84

/** Минимальная высота диаграммы. */
export const DIAGRAM_MIN_H = 140

/** Высота canvas под список связанных ВЛ. */
export const getPsVlDiagramHeight = (linkCount: number): number =>
  Math.max(DIAGRAM_MIN_H, DIAGRAM_PAD * 2 + linkCount * DIAGRAM_ROW_H)

const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif'

interface RoleStyle {
  line: string
  bg: string
  border: string
  text: string
  label: string
}

/** Цвета и подписи ролей ПС в линии. */
const ROLE_STYLES: Record<PsVlRole, RoleStyle> = {
  start: {
    line: '#22d3ee',
    bg: 'rgba(6, 182, 212, 0.2)',
    border: 'rgba(34, 211, 238, 0.45)',
    text: '#a5f3fc',
    label: 'Начало',
  },
  end: {
    line: '#a78bfa',
    bg: 'rgba(139, 92, 246, 0.2)',
    border: 'rgba(167, 139, 250, 0.45)',
    text: '#ddd6fe',
    label: 'Конец',
  },
  branch: {
    line: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.18)',
    border: 'rgba(251, 191, 36, 0.4)',
    text: '#fde68a',
    label: 'Отпайка',
  },
}

/** Текст второй стороны линии для текущей ПС. */
const otherSideText = (link: PsVlLink, lookup: VlLookup): string => {
  const { vl, roles } = link
  const isStart = roles.includes('start')
  const isEnd = roles.includes('end')
  if (isStart && !isEnd) return `→ ${lookup.psName(vl.endPsId)}`
  if (isEnd && !isStart) return `← ${lookup.psName(vl.startPsId)}`
  return `${lookup.psName(vl.startPsId)} — ${lookup.psName(vl.endPsId)}`
}

export interface PsVlDiagramOptions {
  width: number
  height: number
  ps: Ps
  links: PsVlLink[]
  lookup: VlLookup
}

/** Рисует на canvas схему «ПС — шина — отходящие ВЛ». */
export const drawPsVlDiagram = (
  ctx: CanvasRenderingContext2D,
  { width, height, ps, links, lookup }: PsVlDiagramOptions
): void => {
  ctx.clearRect(0, 0, width, height)

  const pad = DIAGRAM_PAD
  const hubW = Math.min(200, Math.max(128, width * 0.32))
  const hubH = 76
  const hubX = pad
  const hubY = height / 2 - hubH / 2
  const trunkX = hubX + hubW + 20
  const contentX = trunkX + 14
  const contentW = Math.max(100, width - contentX - pad)
  const rowCenters = links.map((_, i) => pad + (i + 0.5) * DIAGRAM_ROW_H)
  const hubCenterY = height / 2

  // Соединение ПС с вертикальной шиной и сама шина.
  if (rowCenters.length > 0) {
    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(hubX + hubW, hubCenterY)
    ctx.lineTo(trunkX, hubCenterY)
    ctx.moveTo(trunkX, rowCenters[0])
    ctx.lineTo(trunkX, rowCenters[rowCenters.length - 1])
    ctx.stroke()
  }

  links.forEach((link, i) => {
    const { vl, roles } = link
    const rowTop = pad + i * DIAGRAM_ROW_H
    const centerY = rowCenters[i]
    const roleStyle = ROLE_STYLES[roles[0]]

    // Отвод от шины к строке ВЛ.
    ctx.strokeStyle = roleStyle.line
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(trunkX, centerY)
    ctx.lineTo(contentX, centerY)
    ctx.stroke()
    ctx.fillStyle = roleStyle.line
    ctx.beginPath()
    ctx.arc(trunkX, centerY, 3.5, 0, Math.PI * 2)
    ctx.fill()

    // Бейджи ролей и метаинформация строки.
    let badgeX = contentX
    const badgeY = rowTop + 10
    for (const role of roles) {
      const style = ROLE_STYLES[role]
      badgeX +=
        drawPill(ctx, badgeX, badgeY, style.label, {
          font: FONT,
          bg: style.bg,
          border: style.border,
          color: style.text,
        }) + 6
    }

    const voltage = getVlVoltage(vl.name)
    const meta = [
      voltage === null ? 'кВ —' : `${voltage} кВ`,
      getVlKind(vl.name),
      `#${vl.id}`,
      vl.branchPsIds.length > 0 ? `отпаек: ${vl.branchPsIds.length}` : null,
    ]
      .filter(Boolean)
      .join(' · ')
    ctx.font = `500 11px ${FONT}`
    ctx.fillStyle = '#94a3b8'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    const metaX = badgeX + 2
    const metaMax = contentX + contentW - metaX
    if (metaMax > 24) {
      ctx.fillText(fitLine(ctx, meta, metaMax), metaX, badgeY + 9)
    }

    // Название ВЛ (до двух строк).
    ctx.font = `600 12px ${FONT}`
    ctx.fillStyle = '#f8fafc'
    ctx.textBaseline = 'alphabetic'
    wrapText(ctx, vl.name, contentW, 2).forEach((line, lineIndex) => {
      ctx.fillText(line, contentX, rowTop + 44 + lineIndex * 15)
    })

    // Вторая сторона линии.
    ctx.font = `500 11px ${FONT}`
    ctx.fillStyle = '#94a3b8'
    ctx.fillText(
      fitLine(ctx, otherSideText(link, lookup), contentW),
      contentX,
      rowTop + 76
    )
  })

  // Узел ПС (хаб).
  roundRect(ctx, hubX, hubY, hubW, hubH, 10)
  ctx.fillStyle = 'rgba(6, 182, 212, 0.16)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.4)'
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `600 10px ${FONT}`
  ctx.fillStyle = '#94a3b8'
  ctx.fillText(`#${ps.id}`, hubX + 10, hubY + 16)

  ctx.font = `700 12px ${FONT}`
  ctx.fillStyle = '#f8fafc'
  wrapText(ctx, ps.name, hubW - 20, 2).forEach((line, i) => {
    ctx.fillText(line, hubX + 10, hubY + 33 + i * 15)
  })

  const resName = lookup.psResName(ps.id)
  if (resName) {
    ctx.font = `500 11px ${FONT}`
    ctx.fillStyle = 'rgba(165, 243, 252, 0.8)'
    ctx.fillText(fitLine(ctx, resName, hubW - 20), hubX + 10, hubY + 64)
  }
}
