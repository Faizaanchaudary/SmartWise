import { useCallback, useEffect, useRef, useState } from 'react'
import type { PageResult } from '@/types/domain'

type Fetcher<T> = (args: {
  search: string
  cursor: string | null
  facilityId?: string | null
}) => Promise<PageResult<T>>

type Options = {
  search?: string
  facilityId?: string | null
  enabled?: boolean
  debounceMs?: number
}

export function usePaginatedCollection<T extends { id: string }>(
  fetcher: Fetcher<T>,
  options: Options = {},
) {
  const {
    search = '',
    facilityId = null,
    enabled = true,
    debounceMs = 300,
  } = options

  const [items, setItems] = useState<T[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [total, setTotal] = useState<number | undefined>()
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cursorRef = useRef<string | null>(null)
  const requestId = useRef(0)

  const load = useCallback(
    async (mode: 'reset' | 'more' = 'reset') => {
      if (!enabled) return
      const id = ++requestId.current
      if (mode === 'reset') {
        setLoading(true)
        cursorRef.current = null
      } else {
        setLoadingMore(true)
      }
      setError(null)

      try {
        const result = await fetcher({
          search,
          cursor: mode === 'more' ? cursorRef.current : null,
          facilityId,
        })
        if (id !== requestId.current) return

        setItems((prev) =>
          mode === 'more' ? [...prev, ...result.items] : result.items,
        )
        cursorRef.current = result.nextCursor
        setHasMore(result.hasMore)
        if (result.total !== undefined) setTotal(result.total)
      } catch (err) {
        if (id !== requestId.current) return
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        if (id === requestId.current) {
          setLoading(false)
          setLoadingMore(false)
        }
      }
    },
    [enabled, facilityId, fetcher, search],
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load('reset')
    }, debounceMs)
    return () => window.clearTimeout(timer)
  }, [debounceMs, load])

  const refresh = useCallback(() => load('reset'), [load])
  const loadMore = useCallback(() => {
    if (!hasMore || loadingMore) return
    void load('more')
  }, [hasMore, load, loadingMore])

  const patchItem = useCallback((id: string, patch: Partial<T>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    )
  }, [])

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const prependItem = useCallback((item: T) => {
    setItems((prev) => [item, ...prev])
  }, [])

  return {
    items,
    setItems,
    loading,
    loadingMore,
    error,
    hasMore,
    total,
    refresh,
    loadMore,
    patchItem,
    removeItem,
    prependItem,
  }
}
