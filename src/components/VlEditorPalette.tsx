import { useMemo, useState } from 'react'
import { useDraggable } from '@dnd-kit/core'
import type { Ps } from '@/data/types/ps'
import type { PsList } from '@/data/types/psList'
import type { VlList } from '@/data/types/vl'
import type { VlLookup } from '@/lib/vl'
import { cn } from '@/lib/utils'

/** id draggable-элемента ПС в палитре редактора ВЛ. */
const psDragId = (psId: number): string => `ps:${psId}`

/** Презентационный чип ПС: палитра, превью перетаскивания. */
export const PsChip = ({ ps, lookup }: { ps: Ps; lookup: VlLookup }) => (
  <div className="flex w-full min-w-0 flex-col rounded-lg bg-slate-700 px-2 py-1.5 text-left ring-1 ring-white/10">
    <span className="break-words text-xs font-semibold leading-snug text-white">
      {ps.name}
    </span>
    <span className="text-[10px] text-slate-400">
      {lookup.psResName(ps.id)}
    </span>
  </div>
)

/** Превью перетаскиваемой ПС для DragOverlay. */
export const VlPsDragPreview = ({
  ps,
  lookup,
}: {
  ps: Ps
  lookup: VlLookup
}) => (
  <div className="w-56">
    <PsChip ps={ps} lookup={lookup} />
  </div>
)

/** Перетаскиваемая карточка ПС в палитре. */
const DraggablePs = ({ ps, lookup }: { ps: Ps; lookup: VlLookup }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: psDragId(ps.id),
    data: { psId: ps.id },
  })

  return (
    <li
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(
        'cursor-grab select-none transition active:cursor-grabbing',
        isDragging && 'opacity-40'
      )}
    >
      <PsChip ps={ps} lookup={lookup} />
    </li>
  )
}

interface Props {
  psList: PsList
  lookup: VlLookup
}

/** Левая колонка редактора ВЛ: поиск и перетаскиваемый список ПС. */
export const VlEditorPalette = ({ psList, lookup }: Props) => {
  const [query, setQuery] = useState('')

  const visibleList = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (!tokens.length) return psList
    return psList.filter((ps) => {
      const haystack = `${ps.name} ${lookup.psResName(ps.id)}`.toLowerCase()
      return tokens.every((token) => haystack.includes(token))
    })
  }, [psList, lookup, query])

  return (
    <div className="flex min-h-0 flex-col gap-2 md:h-full">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Поиск ПС или РЭС…"
        aria-label="Поиск подстанции для перетаскивания"
        className="shrink-0 rounded-lg border border-white/10 bg-slate-700 px-3 py-2 text-sm font-semibold text-white shadow placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
      />
      <div className="shrink-0 text-xs text-slate-400">
        Подстанции: {visibleList.length} из {psList.length}
      </div>
      <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto pr-1 md:max-h-none md:min-h-0 md:flex-1">
        {visibleList.map((ps) => (
          <DraggablePs key={ps.id} ps={ps} lookup={lookup} />
        ))}
        {visibleList.length === 0 && (
          <li className="p-2 text-xs text-slate-400">Ничего не найдено</li>
        )}
      </ul>
    </div>
  )
}

interface ListProps {
  list: VlList
  selectedVlId: number | null
  query: string
  onQueryChange: (query: string) => void
  onSelect: (vlId: number) => void
}

/** Поиск и список ВЛ для выбора редактируемой линии. */
export const VlLineList = ({
  list,
  selectedVlId,
  query,
  onQueryChange,
  onSelect,
}: ListProps) => (
  <div className="flex min-h-0 flex-col gap-2 md:flex-1">
    <input
      type="search"
      value={query}
      onChange={(e) => onQueryChange(e.target.value)}
      placeholder="Поиск ВЛ по названию, ПС или РЭС…"
      aria-label="Поиск линии электропередач"
      className="shrink-0 rounded-lg border border-white/10 bg-slate-700 px-3 py-2 text-sm font-semibold text-white shadow placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
    />
    <div className="min-h-0 max-h-64 overflow-y-auto pr-1 md:max-h-none md:flex-1">
      <ul className="flex flex-col gap-1">
        {list.map((vl) => (
          <li key={vl.id}>
            <button
              type="button"
              onClick={() => onSelect(vl.id)}
              className={cn(
                'w-full rounded-lg px-2 py-1.5 text-left text-xs font-medium transition',
                vl.id === selectedVlId
                  ? 'bg-blue-600 text-white shadow'
                  : 'bg-slate-700/60 text-slate-200 hover:bg-slate-700'
              )}
            >
              #{vl.id} · {vl.name}
            </button>
          </li>
        ))}
        {list.length === 0 && (
          <li className="p-2 text-xs text-slate-400">Ничего не найдено</li>
        )}
      </ul>
    </div>
  </div>
)
