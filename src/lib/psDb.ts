import type { Ps } from '@/data/types/ps'
import type { PsList } from '@/data/types/psList'
import type { Res, ResList } from '@/data/types/res'
import type { Zone, ZoneList } from '@/data/types/zone'
import type { Vl, VlList } from '@/data/types/vl'
import { psDb as seed } from '@/data/psDb'
import { resList as seedRes } from '@/data/resList'
import { vlDb as seedVl } from '@/data/vlDb'
import { zonesList as seedZones, DEFAULT_ZONE_ID } from '@/data/zonesList'

const DB_NAME = 'boriszone'
const DB_VERSION = 5
const STORE = 'ps'
const RES_STORE = 'res'
const ZONE_STORE = 'zones'
const VL_STORE = 'vls'
const META_STORE = 'meta'

/**
 * Версия сид-данных. Увеличивайте при изменении data/psDb.ts,
 * data/resList.ts, data/vlDb.ts или data/zonesList.ts — тогда база
 * автоматически перезальётся новыми данными при следующем запуске
 * (правки пользователя будут потеряны — это ожидаемо для смены сида).
 */
const SEED_VERSION = 3
const META_SEED = 'seedVersion'

let dbPromise: Promise<IDBDatabase> | null = null

/** Открывает соединение с IndexedDB (создаёт store при необходимости). */
const openDb = (): Promise<IDBDatabase> => {
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
      // Отдельная таблица для названий РЭС.
      if (!db.objectStoreNames.contains(RES_STORE)) {
        db.createObjectStore(RES_STORE, { keyPath: 'id' })
      }
      // Отдельная таблица для зон.
      if (!db.objectStoreNames.contains(ZONE_STORE)) {
        db.createObjectStore(ZONE_STORE, { keyPath: 'id' })
      }
      // Отдельная таблица для линий электропередач (ВЛ).
      if (!db.objectStoreNames.contains(VL_STORE)) {
        db.createObjectStore(VL_STORE, { keyPath: 'id' })
      }
      // Служебная таблица (версия сида и пр.).
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'key' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

  return dbPromise
}

/** Читает служебное значение из meta-таблицы. */
const getMeta = (db: IDBDatabase, key: string): Promise<number | undefined> =>
  new Promise((resolve, reject) => {
    const request = db
      .transaction(META_STORE, 'readonly')
      .objectStore(META_STORE)
      .get(key)
    request.onsuccess = () => {
      const res = request.result as { key: string; value: number } | undefined
      resolve(res?.value)
    }
    request.onerror = () => reject(request.error)
  })

/** Записывает служебное значение в meta-таблицу. */
const setMeta = (db: IDBDatabase, key: string, value: number): Promise<void> =>
  new Promise((resolve, reject) => {
    const tx = db.transaction(META_STORE, 'readwrite')
    tx.objectStore(META_STORE).put({ key, value })
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })

/** Записывает массив записей в указанный store (перезаписывает по keyPath id). */
const writeAll = <T>(
  db: IDBDatabase,
  store: string,
  list: T[]
): Promise<void> =>
  new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite')
    const os = tx.objectStore(store)
    list.forEach((item) => os.put(item))
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })

/** Читает все записи из указанного store. */
const readAll = <T>(db: IDBDatabase, store: string): Promise<T[]> =>
  new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly')
    const os = tx.objectStore(store)
    const request = os.getAll()
    request.onsuccess = () => resolve(request.result as T[])
    request.onerror = () => reject(request.error)
  })

/** Полностью очищает store. */
const clearStore = (db: IDBDatabase, store: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite')
    tx.objectStore(store).clear()
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })

/**
 * Мигрирует старые записи подстанций, где РЭС хранился строкой (resName),
 * в новую структуру с внешним ключом resId.
 */
const migrateLegacyPs = (list: PsList): { list: PsList; changed: boolean } => {
  let changed = false
  const migrated = list.map((ps) => {
    const legacy = ps as Ps & { resName?: string }
    if (typeof legacy.resId === 'number') return ps
    changed = true
    const res = seedRes.find((r) => r.name === legacy.resName)
    const rest: Record<string, unknown> = { ...legacy }
    delete rest.resName
    return { ...(rest as Ps), resId: res?.id ?? seedRes[0].id }
  })
  return { list: migrated, changed }
}

/**
 * Мигрирует старые записи РЭС без привязки к зоне,
 * проставляя зону по умолчанию (Борисоглебскую).
 */
const migrateLegacyRes = (
  list: ResList
): { list: ResList; changed: boolean } => {
  let changed = false
  const migrated = list.map((res) => {
    if (typeof (res as Res).zoneId === 'number') return res
    changed = true
    return { ...res, zoneId: DEFAULT_ZONE_ID }
  })
  return { list: migrated, changed }
}

/**
 * Проверяет версию сида и при необходимости перезаливает все таблицы
 * актуальными данными из data/*.ts. Выполняется один раз за запуск.
 */
const ensureSeeded = async (db: IDBDatabase): Promise<void> => {
  const stored = await getMeta(db, META_SEED)
  if (stored === SEED_VERSION) return

  await clearStore(db, STORE)
  await writeAll(db, STORE, seed)
  await clearStore(db, RES_STORE)
  await writeAll(db, RES_STORE, seedRes)
  await clearStore(db, ZONE_STORE)
  await writeAll(db, ZONE_STORE, seedZones)
  await clearStore(db, VL_STORE)
  await writeAll(db, VL_STORE, seedVl)
  await setMeta(db, META_SEED, SEED_VERSION)
}

// Единая точка готовности БД: открывает соединение и гарантирует,
// что сид актуальной версии залит. Все операции идут через getDb().
let readyPromise: Promise<IDBDatabase> | null = null

const getDb = (): Promise<IDBDatabase> => {
  if (!readyPromise) {
    readyPromise = openDb().then(async (db) => {
      await ensureSeeded(db)
      return db
    })
  }
  return readyPromise
}

/**
 * Возвращает список подстанций из IndexedDB.
 * Сид-данные заливаются автоматически (см. ensureSeeded).
 */
export const getPsList = async (): Promise<PsList> => {
  const db = await getDb()
  const existing = await readAll<Ps>(db, STORE)

  // Совместимость со старым форматом (resName вместо resId).
  const { list, changed } = migrateLegacyPs(existing)
  if (changed) {
    await savePsList(list)
  }

  return list
}

/** Полностью перезаписывает базу подстанций. */
export const savePsList = async (list: PsList): Promise<void> => {
  const db = await getDb()
  await clearStore(db, STORE)
  await writeAll(db, STORE, list)
}

/**
 * Возвращает список РЭС из отдельной таблицы IndexedDB.
 * При первом запуске (пустая таблица) заполняет её сид-данными из data/resList.ts.
 */
export const getResList = async (): Promise<ResList> => {
  const db = await getDb()
  const existing = await readAll<Res>(db, RES_STORE)

  // Совместимость со старым форматом (без zoneId).
  const { list, changed } = migrateLegacyRes(existing)
  if (changed) {
    await saveResList(list)
  }

  return list
}

/** Полностью перезаписывает таблицу РЭС. */
export const saveResList = async (list: ResList): Promise<void> => {
  const db = await getDb()
  await clearStore(db, RES_STORE)
  await writeAll(db, RES_STORE, list)
}

/** Сбрасывает таблицу РЭС к исходным (сид) данным. */
export const resetResDb = async (): Promise<ResList> => {
  await saveResList(seedRes)
  return seedRes
}

/**
 * Возвращает список зон из IndexedDB.
 * При первом запуске (пустая таблица) заполняет её сид-данными из data/zonesList.ts.
 */
export const getZonesList = async (): Promise<ZoneList> => {
  const db = await getDb()
  return readAll<Zone>(db, ZONE_STORE)
}

/** Полностью перезаписывает таблицу зон. */
export const saveZonesList = async (list: ZoneList): Promise<void> => {
  const db = await getDb()
  await clearStore(db, ZONE_STORE)
  await writeAll(db, ZONE_STORE, list)
}

/** Сбрасывает таблицу зон к исходным (сид) данным. */
export const resetZonesDb = async (): Promise<ZoneList> => {
  await saveZonesList(seedZones)
  return seedZones
}

/**
 * Возвращает список линий электропередач (ВЛ) из IndexedDB.
 * Сид-данные заливаются автоматически (см. ensureSeeded).
 */
export const getVlList = async (): Promise<VlList> => {
  const db = await getDb()
  return readAll<Vl>(db, VL_STORE)
}

/** Полностью перезаписывает таблицу ВЛ. */
export const saveVlList = async (list: VlList): Promise<void> => {
  const db = await getDb()
  await clearStore(db, VL_STORE)
  await writeAll(db, VL_STORE, list)
}

/** Сбрасывает таблицу ВЛ к исходным (сид) данным. */
export const resetVlDb = async (): Promise<VlList> => {
  await saveVlList(seedVl)
  return seedVl
}

/** Сбрасывает базу подстанций, таблицы РЭС, ВЛ и зоны к исходным данным. */
export const resetPsDb = async (): Promise<PsList> => {
  await savePsList(seed)
  await resetResDb()
  await resetZonesDb()
  await resetVlDb()
  return seed
}

/** Одиночная подстанция по id. */
export const getPsById = async (id: number): Promise<Ps | undefined> => {
  const db = await getDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(id)
    request.onsuccess = () => resolve(request.result as Ps | undefined)
    request.onerror = () => reject(request.error)
  })
}
