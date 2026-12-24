import type { Vl, VlList } from '@/data/types/vl'

/** Роль подстанции в линии: начало, конец или отпайка. */
export type PsVlRole = 'start' | 'end' | 'branch'

/** Линия, связанная с ПС, и роли ПС в ней. */
export interface PsVlLink {
  vl: Vl
  /** ПС может быть одновременно, например, концом и отпайкой. */
  roles: PsVlRole[]
}

/** Линии, связанные с ПС (начало, конец или отпайка), в порядке vlList. */
export const getPsVlLinks = (psId: number, vlList: VlList): PsVlLink[] => {
  const links: PsVlLink[] = []
  for (const vl of vlList) {
    const roles: PsVlRole[] = []
    if (vl.startPsId === psId) roles.push('start')
    if (vl.endPsId === psId) roles.push('end')
    if (vl.branchPsIds.includes(psId)) roles.push('branch')
    if (roles.length > 0) links.push({ vl, roles })
  }
  return links
}

/** Количество связей ПС по ролям (начало, конец, отпайка). */
export const countPsVlRoles = (links: PsVlLink[]): Record<PsVlRole, number> => {
  const counts: Record<PsVlRole, number> = { start: 0, end: 0, branch: 0 }
  for (const { roles } of links) {
    for (const role of roles) counts[role] += 1
  }
  return counts
}
