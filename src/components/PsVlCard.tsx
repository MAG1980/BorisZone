import { useMemo, type ReactNode } from 'react'
import type { Ps } from '@/data/types/ps'
import type { VlList } from '@/data/types/vl'
import type { VlLookup } from '@/lib/vl'
import { getVlKind, getVlVoltage } from '@/lib/vl'
import { countPsVlRoles, getPsVlLinks, type PsVlRole } from '@/lib/psVl'
import { cn } from '@/lib/utils'

/** Подписи и цвета бейджей ролей ПС в линии. */
const roleMeta: Record<PsVlRole, { label: string; className: string }> = {
  start: {
    label: 'Начало',
    className: 'bg-cyan-500/20 text-cyan-200 ring-cyan-400/30',
  },
  end: {
    label: 'Конец',
    className: 'bg-violet-500/20 text-violet-200 ring-violet-400/30',
  },
  branch: {
    label: 'Отпайка',
    className: 'bg-amber-500/15 text-amber-200 ring-amber-400/30',
  },
}

/** Цвета бейджа класса напряжения. */
const voltageClass = (voltage: number | null): string => {
  if (voltage === 110) return 'bg-cyan-500/20 text-cyan-200 ring-cyan-400/30'
  if (voltage === 35)
    return 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/30'
  return 'bg-slate-700 text-slate-200 ring-white/10'
}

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
        <ul className="flex flex-col gap-2">
          {links.map(({ vl, roles }) => {
            const voltage = getVlVoltage(vl.name)
            const kind = getVlKind(vl.name)
            return (
              <li
                key={vl.id}
                className="rounded-xl bg-slate-800/60 p-3 text-left shadow ring-1 ring-white/10"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {roles.map((role) => (
                    <Badge key={role} className={roleMeta[role].className}>
                      {roleMeta[role].label}
                    </Badge>
                  ))}
                  <Badge className={voltageClass(voltage)}>
                    {voltage === null ? 'кВ не указано' : `${voltage} кВ`}
                  </Badge>
                  <Badge className="bg-slate-700 text-slate-200 ring-white/10">
                    {kind}
                  </Badge>
                  <span className="ml-auto text-[11px] font-semibold text-slate-500">
                    #{vl.id}
                  </span>
                </div>
                <div className="mt-1.5 break-words text-xs font-semibold leading-snug text-white">
                  {vl.name}
                </div>
                <div className="mt-1 break-words text-[11px] text-slate-400">
                  {lookup.psName(vl.startPsId)} — {lookup.psName(vl.endPsId)}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
