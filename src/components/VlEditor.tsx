import { useEffect, useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import type { Ps } from '@/data/types/ps'
import type { PsList } from '@/data/types/psList'
import type { ResList } from '@/data/types/res'
import type { VlList } from '@/data/types/vl'
import { createVlLookup } from '@/lib/vl'
import {
  applyVlDrop,
  clearVlSlot,
  countChangedVls,
  filterVlsByQuery,
  type VlSlotKind,
} from '@/lib/vlEdit'
import { saveVlList } from '@/lib/psDb'
import {
  VlEditorPalette,
  VlLineList,
  VlPsDragPreview,
} from './VlEditorPalette.tsx'
import { VlEditorLine } from './VlEditorLine.tsx'

interface Props {
  initialList: VlList
  psList: PsList
  resList: ResList
  onSaved: (list: VlList) => void
  onClose: () => void
}

/**
 * Редактор таблицы ВЛ: выбор линии из списка и перетаскивание ПС
 * из палитры в слоты «Начало», «Конец» и «Отпайки».
 */
export const VlEditor = ({
  initialList,
  psList,
  resList,
  onSaved,
  onClose,
}: Props) => {
  const [list, setList] = useState<VlList>(initialList)
  const [selectedVlId, setSelectedVlId] = useState<number | null>(
    initialList[0]?.id ?? null
  )
  const [vlQuery, setVlQuery] = useState('')
  const [activePs, setActivePs] = useState<Ps | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const lookup = useMemo(
    () => createVlLookup(psList, resList),
    [psList, resList]
  )

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
    useSensor(KeyboardSensor)
  )

  const selectedVl = list.find((vl) => vl.id === selectedVlId) ?? null

  const visibleVls = useMemo(
    () => filterVlsByQuery(list, lookup, vlQuery),
    [list, lookup, vlQuery]
  )

  const changedCount = countChangedVls(list, initialList)

  // Escape закрывает редактор (как в Quiz и ZoneSelect).
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const handleDragStart = ({ active }: DragStartEvent) => {
    const psId = active.data.current?.psId as number | undefined
    setActivePs(psList.find((ps) => ps.id === psId) ?? null)
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActivePs(null)
    if (!over) return
    const psId = active.data.current?.psId as number | undefined
    if (psId === undefined) return
    setList((prev) => applyVlDrop(prev, over.id, psId))
  }

  const handleClearSlot = (vlId: number, slot: VlSlotKind, psId?: number) => {
    setList((prev) => clearVlSlot(prev, vlId, slot, psId))
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      await saveVlList(list)
      onSaved(list)
      onClose()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 text-left">
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-slate-800 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-600 p-4">
          <div>
            <h2 className="text-2xl font-bold text-white">Редактор ВЛ</h2>
            <p className="text-sm text-slate-400">
              Перетащите ПС из списка слева в «Начало», «Конец» или «Отпайки».
              {changedCount > 0 && ` Изменено ВЛ: ${changedCount}.`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="rounded bg-slate-600 px-4 py-2 text-white hover:bg-slate-500"
              onClick={onClose}
            >
              Закрыть
            </button>
            <button
              className="rounded bg-teal-600 px-4 py-2 text-white hover:bg-teal-500 disabled:opacity-50"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-600 px-4 py-2 text-white">{error}</div>
        )}

        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActivePs(null)}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 md:grid md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:overflow-hidden">
            <VlEditorPalette psList={psList} lookup={lookup} />

            <div className="flex min-h-0 flex-col gap-2 md:h-full">
              {selectedVl ? (
                <VlEditorLine
                  vl={selectedVl}
                  lookup={lookup}
                  onClearSlot={handleClearSlot}
                />
              ) : (
                <p className="shrink-0 rounded-lg bg-slate-900/40 p-3 text-sm text-slate-400">
                  Выберите ВЛ из списка ниже.
                </p>
              )}
              <VlLineList
                list={visibleVls}
                selectedVlId={selectedVlId}
                query={vlQuery}
                onQueryChange={setVlQuery}
                onSelect={setSelectedVlId}
              />
            </div>
          </div>

          <DragOverlay>
            {activePs ? (
              <VlPsDragPreview ps={activePs} lookup={lookup} />
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  )
}
