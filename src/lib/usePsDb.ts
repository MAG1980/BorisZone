import { useEffect, useState } from 'react'
import type { PsList } from '@/data/types/psList'
import type { ResList } from '@/data/types/res'
import type { VlList } from '@/data/types/vl'
import type { ZoneList } from '@/data/types/zone'
import { getPsList, getResList, getVlList, getZonesList } from './psDb'

interface UsePsDbResult {
  psDb: PsList
  resList: ResList
  zonesList: ZoneList
  vlDb: VlList
  loading: boolean
  error: Error | null
  setPsDb: (list: PsList) => void
  setResList: (list: ResList) => void
  setZonesList: (list: ZoneList) => void
  setVlDb: (list: VlList) => void
}

/** Загружает базу подстанций, РЭС, зоны и ВЛ из IndexedDB при монтировании. */
export const usePsDb = (): UsePsDbResult => {
  const [psDb, setPsDb] = useState<PsList>([])
  const [resList, setResList] = useState<ResList>([])
  const [zonesList, setZonesList] = useState<ZoneList>([])
  const [vlDb, setVlDb] = useState<VlList>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    let cancelled = false

    Promise.all([getPsList(), getResList(), getZonesList(), getVlList()])
      .then(([ps, res, zones, vls]) => {
        if (cancelled) return
        setPsDb(ps)
        setResList(res)
        setZonesList(zones)
        setVlDb(vls)
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e : new Error(String(e)))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  return {
    psDb,
    resList,
    zonesList,
    vlDb,
    loading,
    error,
    setPsDb,
    setResList,
    setZonesList,
    setVlDb,
  }
}
