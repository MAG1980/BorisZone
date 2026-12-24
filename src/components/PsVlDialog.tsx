import { useEffect } from 'react'
import type { Ps } from '@/data/types/ps'
import type { VlList } from '@/data/types/vl'
import type { VlLookup } from '@/lib/vl'
import { PsVlCard } from './PsVlCard.tsx'

interface Props {
  ps: Ps
  vlList: VlList
  lookup: VlLookup
  onClose: () => void
}

/** Модальное окно «ПС и отходящие ВЛ»; Escape закрывает. */
export const PsVlDialog = ({ ps, vlList, lookup, onClose }: Props) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ПС ${ps.name} и отходящие ВЛ`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-slate-800 text-left shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-600 p-4">
          <h2 className="text-xl font-bold text-white">ПС и отходящие ВЛ</h2>
          <button
            type="button"
            className="rounded bg-slate-600 px-4 py-2 text-white hover:bg-slate-500"
            onClick={onClose}
          >
            Закрыть
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <PsVlCard ps={ps} vlList={vlList} lookup={lookup} />
        </div>
      </div>
    </div>
  )
}
