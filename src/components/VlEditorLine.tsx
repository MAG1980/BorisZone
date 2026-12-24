import { useDroppable } from '@dnd-kit/core'
import type { Vl } from '@/data/types/vl'
import type { VlLookup } from '@/lib/vl'
import { vlSlotId, type VlSlotKind } from '@/lib/vlEdit'
import { cn } from '@/lib/utils'

interface EndpointSlotProps {
  vlId: number
  slot: 'start' | 'end'
  label: string
  psId: number | null
  lookup: VlLookup
  onClear: () => void
}

/** Droppable-слот начала или конца ВЛ. */
const EndpointSlot = ({
  vlId,
  slot,
  label,
  psId,
  lookup,
  onClear,
}: EndpointSlotProps) => {
  const { isOver, setNodeRef } = useDroppable({ id: vlSlotId(vlId, slot) })
  const tone =
    slot === 'start'
      ? 'bg-cyan-500/10 ring-cyan-400/30'
      : 'bg-violet-500/10 ring-violet-400/30'

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'min-w-0 flex-1 rounded-lg p-2 text-left ring-2 transition',
        psId === null ? 'bg-slate-900/40 ring-white/10' : tone,
        isOver && 'bg-blue-500/20 ring-blue-400'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </span>
        {psId !== null && (
          <button
            type="button"
            onClick={onClear}
            aria-label={`Очистить: ${label}`}
            title="Убрать ПС"
            className="rounded px-1 text-xs font-bold text-red-300 transition hover:text-red-200"
          >
            ✕
          </button>
        )}
      </div>
      {psId === null ? (
        <p className="mt-1 text-xs text-slate-400">Перетащите ПС сюда</p>
      ) : (
        <>
          <div className="break-words text-xs font-semibold leading-snug text-white">
            {lookup.psName(psId)}
          </div>
          <div className="text-[10px] text-slate-400">
            {lookup.psResName(psId)}
          </div>
        </>
      )}
    </div>
  )
}

interface BranchSlotProps {
  vlId: number
  branchPsIds: number[]
  lookup: VlLookup
  onClear: (psId: number) => void
}

/** Droppable-слот отпаек ВЛ: чипы ПС с удалением. */
const BranchSlot = ({
  vlId,
  branchPsIds,
  lookup,
  onClear,
}: BranchSlotProps) => {
  const { isOver, setNodeRef } = useDroppable({ id: vlSlotId(vlId, 'branch') })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'rounded-lg p-2 text-left ring-2 transition',
        isOver
          ? 'bg-blue-500/20 ring-blue-400'
          : 'bg-slate-900/40 ring-white/10'
      )}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        Отпайки
      </span>
      {branchPsIds.length === 0 ? (
        <p className="mt-1 text-xs text-slate-400">
          Перетащите ПС сюда, чтобы добавить отпайку
        </p>
      ) : (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {branchPsIds.map((psId) => (
            <span
              key={psId}
              className="flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-100 ring-1 ring-amber-400/30"
            >
              {lookup.psName(psId)}
              <button
                type="button"
                onClick={() => onClear(psId)}
                aria-label={`Убрать отпайку: ${lookup.psName(psId)}`}
                title="Убрать отпайку"
                className="font-bold text-amber-300 transition hover:text-red-300"
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

interface Props {
  vl: Vl
  lookup: VlLookup
  onClearSlot: (vlId: number, slot: VlSlotKind, psId?: number) => void
}

/** Схема выбранной ВЛ с droppable-слотами начала, конца и отпаек. */
export const VlEditorLine = ({ vl, lookup, onClearSlot }: Props) => (
  <div className="shrink-0 rounded-xl bg-slate-800/80 p-3 ring-1 ring-white/10">
    <h3 className="break-words text-left text-sm font-semibold leading-snug text-white">
      #{vl.id} · {vl.name}
    </h3>
    <div className="mt-2 flex items-center gap-2">
      <EndpointSlot
        vlId={vl.id}
        slot="start"
        label="Начало"
        psId={vl.startPsId}
        lookup={lookup}
        onClear={() => onClearSlot(vl.id, 'start')}
      />
      <span className="shrink-0 text-slate-500" aria-hidden="true">
        —
      </span>
      <EndpointSlot
        vlId={vl.id}
        slot="end"
        label="Конец"
        psId={vl.endPsId}
        lookup={lookup}
        onClear={() => onClearSlot(vl.id, 'end')}
      />
    </div>
    <div className="mt-2">
      <BranchSlot
        vlId={vl.id}
        branchPsIds={vl.branchPsIds}
        lookup={lookup}
        onClear={(psId) => onClearSlot(vl.id, 'branch', psId)}
      />
    </div>
  </div>
)
