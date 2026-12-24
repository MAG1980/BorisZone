import type { VlList } from '@/data/types/vl'
import type { VlLookup } from './vl'

/** Слот ВЛ, в который можно перетащить подстанцию. */
export type VlSlotKind = 'start' | 'end' | 'branch'

/** Префикс id droppable-слотов ВЛ (используется в DnD). */
const SLOT_PREFIX = 'vl-slot'

/** id droppable-слота ВЛ для @dnd-kit. */
export const vlSlotId = (vlId: number, slot: VlSlotKind): string =>
  `${SLOT_PREFIX}:${vlId}:${slot}`

/** Разбирает id droppable-слота ВЛ; null — если id не относится к слотам. */
export const parseVlSlotId = (
  id: string | number
): { vlId: number; slot: VlSlotKind } | null => {
  if (typeof id !== 'string' || !id.startsWith(`${SLOT_PREFIX}:`)) return null
  const [, vlIdRaw, slot] = id.split(':')
  const vlId = Number(vlIdRaw)
  if (!Number.isFinite(vlId)) return null
  if (slot !== 'start' && slot !== 'end' && slot !== 'branch') return null
  return { vlId, slot }
}

/** Присваивает ПС слоту ВЛ: начало, конец или отпайка (без дублей). */
export const assignPsToVl = (
  list: VlList,
  vlId: number,
  slot: VlSlotKind,
  psId: number
): VlList =>
  list.map((vl) => {
    if (vl.id !== vlId) return vl
    if (slot === 'start') return { ...vl, startPsId: psId }
    if (slot === 'end') return { ...vl, endPsId: psId }
    if (vl.branchPsIds.includes(psId)) return vl
    return { ...vl, branchPsIds: [...vl.branchPsIds, psId] }
  })

/** Очищает слот ВЛ: начало/конец — null, отпайка — удаляется по psId. */
export const clearVlSlot = (
  list: VlList,
  vlId: number,
  slot: VlSlotKind,
  psId?: number
): VlList =>
  list.map((vl) => {
    if (vl.id !== vlId) return vl
    if (slot === 'start') return { ...vl, startPsId: null }
    if (slot === 'end') return { ...vl, endPsId: null }
    if (psId === undefined) return vl
    return {
      ...vl,
      branchPsIds: vl.branchPsIds.filter((id) => id !== psId),
    }
  })

/** Применяет результат перетаскивания ПС на слот ВЛ (по id droppable). */
export const applyVlDrop = (
  list: VlList,
  targetId: string | number,
  psId: number
): VlList => {
  const target = parseVlSlotId(targetId)
  if (!target) return list
  return assignPsToVl(list, target.vlId, target.slot, psId)
}

/** Фильтрует ВЛ по названию линии и названиям связанных ПС/РЭС. */
export const filterVlsByQuery = (
  list: VlList,
  lookup: VlLookup,
  query: string
): VlList => {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!tokens.length) return list
  return list.filter((vl) => {
    const psIds = [vl.startPsId, vl.endPsId, ...vl.branchPsIds]
    const haystack = [
      vl.name,
      ...psIds.flatMap((id) => [lookup.psName(id), lookup.psResName(id)]),
    ]
      .join(' ')
      .toLowerCase()
    return tokens.every((token) => haystack.includes(token))
  })
}

/** Количество ВЛ, изменённых относительно исходного списка. */
export const countChangedVls = (list: VlList, initial: VlList): number =>
  list.filter((vl) => {
    const original = initial.find((item) => item.id === vl.id)
    return original !== vl
  }).length
