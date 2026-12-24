import type { PsList } from '@/data/types/psList'
import type { ResList } from '@/data/types/res'
import type { Vl, VlList } from '@/data/types/vl'

/** Класс напряжения ВЛ, извлечённый из названия (например, 110 или 35 кВ). */
export type VlVoltage = number | null

/** Вид линии по названию: воздушная, кабельно-воздушная или кабельная. */
export type VlKind = 'ВЛ' | 'КВЛ' | 'КЛ'

/** Фильтр списка ВЛ на странице визуализации. */
export interface VlFilter {
  query: string
  voltage: 'all' | '110' | '35'
  zoneId: number | null
  onlyBranches: boolean
  onlyUnlinked: boolean
}

/** Пустой фильтр — показываются все ВЛ. */
export const DEFAULT_VL_FILTER: VlFilter = {
  query: '',
  voltage: 'all',
  zoneId: null,
  onlyBranches: false,
  onlyUnlinked: false,
}

/** Активен ли хотя бы один фильтр. */
export const isVlFilterActive = (filter: VlFilter): boolean =>
  filter.query.trim() !== '' ||
  filter.voltage !== 'all' ||
  filter.zoneId !== null ||
  filter.onlyBranches ||
  filter.onlyUnlinked

/** Напряжение из названия ВЛ («ВЛ 110 кВ …» → 110); null — если не найдено. */
export const getVlVoltage = (name: string): VlVoltage => {
  const kvMatch = name.match(/(\d+)\s*кВ/i)
  if (kvMatch) return Number(kvMatch[1])
  // Диспетчерский код вида «ВЛ-35-5» или «КВЛ-35-27».
  const codeMatch = name.match(/^[А-ЯЁ]+-(\d{2,3})(?:-|$)/i)
  return codeMatch ? Number(codeMatch[1]) : null
}

/** Вид линии по названию. */
export const getVlKind = (name: string): VlKind => {
  const upper = name.trim().toUpperCase()
  if (upper.startsWith('КВЛ')) return 'КВЛ'
  if (upper.startsWith('КЛ')) return 'КЛ'
  return 'ВЛ'
}

/** Есть ли у ВЛ заданная пара «начало – конец». */
export const isVlLinked = (vl: Vl): boolean =>
  vl.startPsId !== null && vl.endPsId !== null

/** Сводка по всей таблице ВЛ. */
export interface VlStats {
  total: number
  linked: number
  unlinked: number
  withBranches: number
  branches: number
  v110: number
  v35: number
  other: number
}

/** Считает статистику по списку ВЛ (для плиток над списком). */
export const getVlStats = (list: VlList): VlStats => {
  const stats: VlStats = {
    total: list.length,
    linked: 0,
    unlinked: 0,
    withBranches: 0,
    branches: 0,
    v110: 0,
    v35: 0,
    other: 0,
  }
  for (const vl of list) {
    if (isVlLinked(vl)) stats.linked += 1
    else stats.unlinked += 1
    if (vl.branchPsIds.length > 0) stats.withBranches += 1
    stats.branches += vl.branchPsIds.length
    const voltage = getVlVoltage(vl.name)
    if (voltage === 110) stats.v110 += 1
    else if (voltage === 35) stats.v35 += 1
    else stats.other += 1
  }
  return stats
}

/** Способы получить названия ПС/РЭС и зоны ВЛ по внешним ключам. */
export interface VlLookup {
  /** Название ПС по id; «Не задано» для null, «ПС #id» для отсутствующей записи. */
  psName: (id: number | null) => string
  /** Название РЭС, которому принадлежит ПС; пустая строка — если не найдено. */
  psResName: (id: number | null) => string
  /** Уникальные id зон, к которым относятся ПС линии (начало, конец, отпайки). */
  zoneIds: (vl: Vl) => number[]
}

/** Строит индекс ПС и РЭС для быстрого разрешения внешних ключей ВЛ. */
export const createVlLookup = (psList: PsList, resList: ResList): VlLookup => {
  const psById = new Map(psList.map((ps) => [ps.id, ps]))
  const resById = new Map(resList.map((res) => [res.id, res]))

  const psName = (id: number | null): string => {
    if (id === null) return 'Не задано'
    return psById.get(id)?.name ?? `ПС #${id}`
  }

  const psResName = (id: number | null): string => {
    if (id === null) return ''
    const ps = psById.get(id)
    if (!ps) return ''
    return resById.get(ps.resId)?.name ?? ''
  }

  const zoneIds = (vl: Vl): number[] => {
    const ids = new Set<number>()
    const psIds = [vl.startPsId, vl.endPsId, ...vl.branchPsIds]
    for (const psId of psIds) {
      if (psId === null) continue
      const ps = psById.get(psId)
      if (!ps) continue
      const res = resById.get(ps.resId)
      if (res) ids.add(res.zoneId)
    }
    return [...ids]
  }

  return { psName, psResName, zoneIds }
}

/** Совпадает ли ВЛ с фильтром (поиск идёт по названию ВЛ, ПС и РЭС). */
export const matchesVlFilter = (
  vl: Vl,
  lookup: VlLookup,
  filter: VlFilter
): boolean => {
  if (
    filter.voltage !== 'all' &&
    String(getVlVoltage(vl.name)) !== filter.voltage
  ) {
    return false
  }
  if (filter.onlyBranches && vl.branchPsIds.length === 0) return false
  if (filter.onlyUnlinked && isVlLinked(vl)) return false
  if (filter.zoneId !== null && !lookup.zoneIds(vl).includes(filter.zoneId)) {
    return false
  }

  const tokens = filter.query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!tokens.length) return true

  const psIds = [vl.startPsId, vl.endPsId, ...vl.branchPsIds]
  const haystack = [
    vl.name,
    ...psIds.flatMap((id) => [lookup.psName(id), lookup.psResName(id)]),
  ]
    .join(' ')
    .toLowerCase()

  return tokens.every((token) => haystack.includes(token))
}
