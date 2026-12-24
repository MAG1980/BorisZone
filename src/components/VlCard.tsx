import type { Vl } from '@/data/types/vl'
import type { VlLookup } from '@/lib/vl'
import { getVlKind, getVlVoltage } from '@/lib/vl'
import { cn } from '@/lib/utils'

interface Props {
  vl: Vl
  lookup: VlLookup
  /** Клик по ПС (начало, конец или отпайка) — показать её отходящие ВЛ. */
  onPsClick?: (psId: number) => void
}

/** Цвета бейджа класса напряжения. */
const voltageClass = (voltage: number | null): string => {
  if (voltage === 110) return 'bg-cyan-500/20 text-cyan-200 ring-cyan-400/30'
  if (voltage === 35)
    return 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/30'
  return 'bg-slate-700 text-slate-200 ring-white/10'
}

/** Тон узла схемы: начало — голубой, конец — сиреневый. */
const nodeTone = {
  start: 'bg-cyan-500/15 ring-cyan-400/30 text-cyan-100',
  end: 'bg-violet-500/15 ring-violet-400/30 text-violet-100',
} as const

interface PsNodeProps {
  role: string
  psId: number | null
  lookup: VlLookup
  tone: keyof typeof nodeTone
  onPsClick?: (psId: number) => void
}

/** Узел схемы — подстанция с ролью (начало/конец) и названием РЭС. */
const PsNode = ({ role, psId, lookup, tone, onPsClick }: PsNodeProps) => {
  const resName = lookup.psResName(psId)
  const className = cn(
    'min-w-0 flex-1 rounded-lg px-2 py-1.5 text-left ring-1',
    nodeTone[tone]
  )
  const content = (
    <>
      <div className="text-[10px] font-semibold uppercase tracking-wide opacity-70">
        {role}
      </div>
      <div className="break-words text-xs font-semibold leading-snug">
        {lookup.psName(psId)}
      </div>
      {resName && (
        <div className="mt-0.5 break-words text-[10px] opacity-70">
          {resName}
        </div>
      )}
    </>
  )

  if (onPsClick && psId !== null) {
    return (
      <button
        type="button"
        onClick={() => onPsClick(psId)}
        title="Показать ПС и отходящие ВЛ"
        className={cn(
          className,
          'cursor-pointer transition hover:ring-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400'
        )}
      >
        {content}
      </button>
    )
  }

  return <div className={className}>{content}</div>
}

/** Соединительная линия между началом и концом; точка — если есть отпайки. */
const Connector = ({ withBranch }: { withBranch: boolean }) => (
  <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
    <span className="h-0.5 w-3 rounded-full bg-cyan-400/60 sm:w-4" />
    {withBranch && (
      <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
    )}
    <span className="h-0.5 w-3 rounded-full bg-cyan-400/60 sm:w-4" />
  </span>
)

/** Карточка ВЛ: название, бейджи и мини-схема «начало — конец» с отпайками. */
export const VlCard = ({ vl, lookup, onPsClick }: Props) => {
  const voltage = getVlVoltage(vl.name)
  const kind = getVlKind(vl.name)
  const linked = vl.startPsId !== null && vl.endPsId !== null

  return (
    <article className="flex flex-col rounded-xl bg-slate-800/60 p-3 shadow-lg ring-1 ring-white/10">
      <header className="flex items-start gap-2">
        <span className="mt-0.5 shrink-0 rounded-md bg-slate-700 px-1.5 py-0.5 text-[11px] font-semibold text-slate-400 ring-1 ring-white/10">
          #{vl.id}
        </span>
        <h3 className="min-w-0 flex-1 break-words text-left text-sm font-semibold leading-snug text-white">
          {vl.name}
        </h3>
      </header>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span
          className={cn(
            'rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1',
            voltageClass(voltage)
          )}
        >
          {voltage === null ? 'кВ не указано' : `${voltage} кВ`}
        </span>
        <span className="rounded-md bg-slate-700 px-1.5 py-0.5 text-[11px] font-semibold text-slate-200 ring-1 ring-white/10">
          {kind}
        </span>
        {vl.branchPsIds.length > 0 && (
          <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/30">
            отпаек: {vl.branchPsIds.length}
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-2">
        {linked ? (
          <div className="flex items-center gap-1.5 sm:gap-2">
            <PsNode
              role="Начало"
              psId={vl.startPsId}
              lookup={lookup}
              tone="start"
              onPsClick={onPsClick}
            />
            <Connector withBranch={vl.branchPsIds.length > 0} />
            <PsNode
              role="Конец"
              psId={vl.endPsId}
              lookup={lookup}
              tone="end"
              onPsClick={onPsClick}
            />
          </div>
        ) : (
          <p className="rounded-lg bg-slate-900/40 px-2 py-1.5 text-left text-xs text-slate-400 ring-1 ring-white/5">
            Пара «начало – конец» не задана: в таблице указан только
            диспетчерский код.
          </p>
        )}

        {vl.branchPsIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-300/80">
              Отпайки:
            </span>
            {vl.branchPsIds.map((psId) => {
              const chipClass =
                'rounded-md bg-amber-500/15 px-2 py-0.5 text-left text-[11px] font-medium text-amber-100 ring-1 ring-amber-400/30'
              const title = lookup.psResName(psId) || undefined

              return onPsClick ? (
                <button
                  key={psId}
                  type="button"
                  onClick={() => onPsClick(psId)}
                  title="Показать ПС и отходящие ВЛ"
                  className={cn(
                    chipClass,
                    'cursor-pointer transition hover:ring-amber-300 focus:outline-none focus:ring-2 focus:ring-blue-400'
                  )}
                >
                  {lookup.psName(psId)}
                </button>
              ) : (
                <span key={psId} title={title} className={chipClass}>
                  {lookup.psName(psId)}
                </span>
              )
            })}
          </div>
        )}
      </div>
    </article>
  )
}
