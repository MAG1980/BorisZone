import { useEffect, useMemo, useRef, useState } from 'react'
import type { Ps } from '@/data/types/ps'
import type { VlList } from '@/data/types/vl'
import type { VlLookup } from '@/lib/vl'
import { getPsVlLinks, type PsVlRole } from '@/lib/psVl'
import { drawPsVlDiagram, getPsVlDiagramHeight } from '@/lib/psVlCanvas'

const ROLE_LABELS: Record<PsVlRole, string> = {
  start: 'Начало',
  end: 'Конец',
  branch: 'Отпайка',
}

interface Props {
  ps: Ps
  vlList: VlList
  lookup: VlLookup
}

/** Canvas-схема «ПС и отходящие ВЛ» (адаптивная ширина, учёт DPR). */
export const PsVlCanvas = ({ ps, vlList, lookup }: Props) => {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)

  const links = useMemo(() => getPsVlLinks(ps.id, vlList), [ps.id, vlList])
  const height = getPsVlDiagramHeight(links.length)

  // Ширина canvas следует за контейнером (ResizeObserver).
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const update = () => {
      setWidth(Math.max(240, Math.floor(el.clientWidth || 240)))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Перерисовка при изменении размеров, данных или ПС.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || width === 0) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.floor(width * dpr)
    canvas.height = Math.floor(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawPsVlDiagram(ctx, { width, height, ps, links, lookup })
  }, [width, height, ps, links, lookup])

  return (
    <div ref={wrapRef} className="w-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`ПС ${ps.name} и отходящие ВЛ: ${links.length}`}
        className="block"
      />
      {/* Текстовая версия схемы для скринридеров. */}
      <ul className="sr-only">
        {links.map(({ vl, roles }) => (
          <li key={vl.id}>
            {roles.map((role) => ROLE_LABELS[role]).join(', ')}: {vl.name}
          </li>
        ))}
      </ul>
    </div>
  )
}
