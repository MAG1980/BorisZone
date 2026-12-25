import { useMemo, type ReactNode } from 'react'
import type { Ps } from '@/data/types/ps'
import type { VlList } from '@/data/types/vl'
import type { VlLookup } from '@/lib/vl'
import { countPsVlRoles, getPsVlLinks } from '@/lib/psVl'
import { cn } from '@/lib/utils'
import { PsVlCanvas } from './PsVlCanvas.tsx'

/** Бейдж-плашка для компактной метаинформации. */
const Badge = ({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) => (
  <span
    className={cn(
      'rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1',
      className
    )}
  >
    {children}
  </span>
)

interface Props {
  ps: Ps
  vlList: VlList
  lookup: VlLookup
}

/** Карточка ПС с отходящими (связанными) ВЛ и ролями ПС в каждой линии. */
export const PsVlCard = ({ ps, vlList, lookup }: Props) => {
  const links = useMemo(() => getPsVlLinks(ps.id, vlList), [ps.id, vlList])
  const counts = useMemo(() => countPsVlRoles(links), [links])
  const resName = lookup.psResName(ps.id)

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl bg-cyan-500/15 p-3 text-left ring-1 ring-cyan-400/30">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-slate-900/40 text-slate-300 ring-white/10">
            #{ps.id}
          </Badge>
          <h3 className="min-w-0 flex-1 break-words text-base font-bold leading-snug text-white">
            {ps.name}
          </h3>
        </div>
        {resName && (
          <div className="mt-1 text-xs text-cyan-100/80">{resName}</div>
        )}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge className="bg-slate-900/40 text-slate-200 ring-white/10">
            Всего ВЛ: {links.length}
          </Badge>
          <Badge className="bg-slate-900/40 text-cyan-200 ring-white/10">
            начало: {counts.start}
          </Badge>
          <Badge className="bg-slate-900/40 text-violet-200 ring-white/10">
            конец: {counts.end}
          </Badge>
          <Badge className="bg-slate-900/40 text-amber-200 ring-white/10">
            отпайки: {counts.branch}
          </Badge>
        </div>
      </div>

      {links.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/15 bg-slate-800/40 p-4 text-center text-sm text-slate-400">
          У этой подстанции нет привязанных ВЛ.
        </p>
      ) : (
        <div className="rounded-xl bg-slate-800/60 p-2 shadow ring-1 ring-white/10">
          <PsVlCanvas ps={ps} vlList={vlList} lookup={lookup} />
        </div>
      )}
    </div>
  )
}
