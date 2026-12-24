export type Vl = {
  id: number
  name: string
  /** Внешний ключ на таблицу ПС (Ps.id) — начало ВЛ. */
  startPsId: number | null
  /** Внешний ключ на таблицу ПС (Ps.id) — конец ВЛ. */
  endPsId: number | null
  /** Внешние ключи на таблицу ПС (Ps.id) — отпайки ВЛ (их может быть несколько). */
  branchPsIds: number[]
}

export type VlList = Vl[]
