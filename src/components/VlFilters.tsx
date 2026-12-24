import type { ZoneList } from '@/data/types/zone'
import { actionBtnClass } from '@/lib/uiClasses'
import { cn } from '@/lib/utils'
import type { VlFilter } from '@/lib/vl'

interface Props {
  filter: VlFilter
  zonesList: ZoneList
  /** Активен ли хотя бы один фильтр — показывать кнопку сброса. */
  active: boolean
  /** Обновляет одно или несколько полей фильтра. */
  onChange: (patch: Partial<VlFilter>) => void
  onReset: () => void
}

/** Общие классы полей фильтра (поиск и выпадающие списки). */
const fieldClass =
  'rounded-lg border border-white/10 bg-slate-700 px-3 py-2 text-base font-semibold text-white shadow focus:outline-none focus:ring-2 focus:ring-blue-400'

/** Стиль чекбокса-фильтра. */
const checkLabelClass =
  'flex cursor-pointer select-none items-center gap-2 text-sm font-semibold text-slate-200'

/** Панель поиска и фильтров списка ВЛ. */
export const VlFilters = ({
  filter,
  zonesList,
  active,
  onChange,
  onReset,
}: Props) => {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-xl bg-slate-800/60 p-2 shadow-lg ring-1 ring-white/10 sm:p-3">
      <input
        type="search"
        value={filter.query}
        onChange={(e) => onChange({ query: e.target.value })}
        placeholder="Поиск по ВЛ, ПС или РЭС…"
        aria-label="Поиск по линиям электропередач"
        className={cn(
          fieldClass,
          'min-w-0 grow font-medium placeholder:text-slate-400 sm:min-w-64'
        )}
      />
      <select
        aria-label="Напряжение"
        value={filter.voltage}
        onChange={(e) =>
          onChange({ voltage: e.target.value as VlFilter['voltage'] })
        }
        className={fieldClass}
      >
        <option value="all">Все напряжения</option>
        <option value="110">110 кВ</option>
        <option value="35">35 кВ</option>
      </select>
      <select
        aria-label="Зона"
        value={filter.zoneId ?? ''}
        onChange={(e) =>
          onChange({
            zoneId: e.target.value === '' ? null : Number(e.target.value),
          })
        }
        className={fieldClass}
      >
        <option value="">Все зоны</option>
        {zonesList.map((zone) => (
          <option key={zone.id} value={zone.id}>
            {zone.name}
          </option>
        ))}
      </select>
      <label className={checkLabelClass}>
        <input
          type="checkbox"
          checked={filter.onlyBranches}
          onChange={(e) => onChange({ onlyBranches: e.target.checked })}
          className="h-4 w-4 cursor-pointer accent-blue-500"
        />
        С отпайками
      </label>
      <label className={checkLabelClass}>
        <input
          type="checkbox"
          checked={filter.onlyUnlinked}
          onChange={(e) => onChange({ onlyUnlinked: e.target.checked })}
          className="h-4 w-4 cursor-pointer accent-blue-500"
        />
        Без пары начало–конец
      </label>
      {active && (
        <button
          type="button"
          className={cn(actionBtnClass, 'bg-slate-600 hover:bg-slate-500')}
          onClick={onReset}
        >
          Сбросить фильтры
        </button>
      )}
    </div>
  )
}
