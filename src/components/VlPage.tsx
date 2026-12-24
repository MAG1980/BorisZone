import { useMemo, useState } from 'react'
import { usePsDb } from '@/lib/usePsDb'
import { actionBtnClass } from '@/lib/uiClasses'
import {
  DEFAULT_VL_FILTER,
  createVlLookup,
  getVlStats,
  isVlFilterActive,
  matchesVlFilter,
  type VlFilter,
} from '@/lib/vl'
import { VlCard } from './VlCard.tsx'
import { VlFilters } from './VlFilters.tsx'
import { VlEditor } from './VlEditor.tsx'
import { PsVlDialog } from './PsVlDialog.tsx'

/** Плитка статистики: значение, подпись и необязательная деталь. */
interface StatCard {
  label: string
  value: number
  hint?: string
}

/**
 * Страница визуализации таблицы ВЛ (data/vlDb.ts): статистика, поиск,
 * фильтры и карточки линий с мини-схемой «начало — конец» и отпайками.
 */
export const VlPage = () => {
  const { psDb, resList, zonesList, vlDb, loading, error, setVlDb } = usePsDb()
  const [filter, setFilter] = useState<VlFilter>(DEFAULT_VL_FILTER)
  const [editorOpen, setEditorOpen] = useState(false)
  /** ПС, для которой открыто окно «ПС и отходящие ВЛ». */
  const [selectedPsId, setSelectedPsId] = useState<number | null>(null)

  /** Индекс ПС и РЭС для разрешения внешних ключей ВЛ. */
  const lookup = useMemo(() => createVlLookup(psDb, resList), [psDb, resList])

  /** Статистика по всей таблице (не зависит от фильтров). */
  const stats = useMemo(() => getVlStats(vlDb), [vlDb])

  /** ВЛ, прошедшие текущий фильтр. */
  const visibleList = useMemo(
    () => vlDb.filter((vl) => matchesVlFilter(vl, lookup, filter)),
    [vlDb, lookup, filter]
  )

  const filterActive = isVlFilterActive(filter)

  const selectedPs =
    selectedPsId === null
      ? null
      : (psDb.find((ps) => ps.id === selectedPsId) ?? null)

  /** Обновляет одно или несколько полей фильтра. */
  const updateFilter = (patch: Partial<VlFilter>) =>
    setFilter((prev) => ({ ...prev, ...patch }))

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="flex items-center gap-3 text-2xl font-semibold text-white">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          Загрузка линий электропередач…
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-6 py-4 text-2xl font-semibold text-red-300 shadow-lg">
          Ошибка загрузки: {error.message}
        </div>
      </div>
    )
  }

  const statCards: StatCard[] = [
    {
      label: 'Всего ВЛ',
      value: stats.total,
      hint: `с парой начало–конец: ${stats.linked}`,
    },
    { label: '110 кВ', value: stats.v110 },
    { label: '35 кВ', value: stats.v35 },
    ...(stats.other > 0
      ? [{ label: 'Другое напряжение', value: stats.other }]
      : []),
    {
      label: 'С отпайками',
      value: stats.withBranches,
      hint: `отпаек: ${stats.branches}`,
    },
    {
      label: 'Без пары',
      value: stats.unlinked,
      hint: 'начало–конец не заданы',
    },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 text-left">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Линии электропередач (ВЛ)
          </h1>
          <p className="text-sm text-slate-400">
            Визуализация таблицы vlDb: начало и конец линии, отпайки и привязка
            к подстанциям. Нажмите на ПС в карточке, чтобы увидеть её отходящие
            ВЛ.
          </p>
        </div>
        <button
          type="button"
          className={actionBtnClass}
          onClick={() => setEditorOpen(true)}
        >
          Редактировать ВЛ
        </button>
      </header>

      <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map(({ label, value, hint }) => (
          <div
            key={label}
            className="rounded-xl bg-slate-800/60 px-3 py-2 shadow ring-1 ring-white/10"
          >
            <div className="text-2xl font-bold leading-tight text-white">
              {value}
            </div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {label}
            </div>
            {hint && <div className="text-[11px] text-slate-500">{hint}</div>}
          </div>
        ))}
      </div>

      <VlFilters
        filter={filter}
        zonesList={zonesList}
        active={filterActive}
        onChange={updateFilter}
        onReset={() => setFilter(DEFAULT_VL_FILTER)}
      />

      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="flex shrink-0 items-center justify-between text-sm text-slate-400">
          <span>
            Показано: {visibleList.length} из {vlDb.length}
          </span>
          {filterActive && <span>Фильтры активны</span>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {visibleList.length > 0 ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {visibleList.map((vl) => (
                <VlCard
                  key={vl.id}
                  vl={vl}
                  lookup={lookup}
                  onPsClick={setSelectedPsId}
                />
              ))}
            </div>
          ) : (
            <div className="flex h-full min-h-40 items-center justify-center rounded-xl border border-dashed border-white/15 bg-slate-800/40 p-6 text-center text-slate-300">
              {vlDb.length === 0
                ? 'В таблице пока нет ни одной ВЛ.'
                : 'По заданным фильтрам ничего не найдено.'}
            </div>
          )}
        </div>
      </div>

      {editorOpen && (
        <VlEditor
          initialList={vlDb}
          psList={psDb}
          resList={resList}
          onSaved={setVlDb}
          onClose={() => setEditorOpen(false)}
        />
      )}

      {selectedPs && (
        <PsVlDialog
          ps={selectedPs}
          vlList={vlDb}
          lookup={lookup}
          onClose={() => setSelectedPsId(null)}
        />
      )}
    </div>
  )
}
