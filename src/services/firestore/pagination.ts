import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { PageResult } from '@/types/domain'

export const DEFAULT_PAGE_SIZE = 10

const cursorCache = new Map<string, QueryDocumentSnapshot<DocumentData>>()

export function rememberCursor(
  key: string,
  snap: QueryDocumentSnapshot<DocumentData> | null,
) {
  if (!snap) {
    cursorCache.delete(key)
    return
  }
  cursorCache.set(key, snap)
}

export function getCursor(key: string) {
  return cursorCache.get(key) ?? null
}

export function clearCursors(prefix?: string) {
  if (!prefix) {
    cursorCache.clear()
    return
  }
  for (const key of cursorCache.keys()) {
    if (key.startsWith(prefix)) cursorCache.delete(key)
  }
}

type ListOptions = {
  collectionName: string
  pageSize?: number
  cursorKey?: string | null
  orderField?: string
  orderDirection?: 'asc' | 'desc'
  filters?: QueryConstraint[]
  withTotal?: boolean
}

export async function listPage<T extends { id: string }>(
  options: ListOptions,
): Promise<PageResult<T>> {
  const {
    collectionName,
    pageSize = DEFAULT_PAGE_SIZE,
    cursorKey = null,
    orderField = 'createdAt',
    orderDirection = 'desc',
    filters = [],
    withTotal = false,
  } = options

  const col = collection(db, collectionName)
  const constraints: QueryConstraint[] = [
    ...filters,
    orderBy(orderField, orderDirection),
    limit(pageSize + 1),
  ]

  if (cursorKey) {
    const cursor = getCursor(cursorKey)
    if (cursor) constraints.push(startAfter(cursor))
  }

  const snap = await getDocs(query(col, ...constraints))
  const docs = snap.docs
  const hasMore = docs.length > pageSize
  const pageDocs = hasMore ? docs.slice(0, pageSize) : docs

  const items = pageDocs.map((d) => ({ id: d.id, ...d.data() }) as T)

  let nextCursor: string | null = null
  if (hasMore && pageDocs.length > 0) {
    const last = pageDocs[pageDocs.length - 1]!
    nextCursor = `${collectionName}:${last.id}`
    rememberCursor(nextCursor, last)
  }

  let total: number | undefined
  if (withTotal) {
    const countSnap = await getCountFromServer(query(col, ...filters))
    total = countSnap.data().count
  }

  return { items, nextCursor, hasMore, total }
}

export function prefixSearchConstraints(field: string, search: string) {
  const q = search.trim().toLowerCase()
  if (!q) return []
  return [where(field, '>=', q), where(field, '<=', `${q}\uf8ff`)]
}

export async function getDocById<T extends { id: string }>(
  collectionName: string,
  id: string,
): Promise<T | null> {
  const direct = await getDoc(doc(db, collectionName, id))
  if (!direct.exists()) return null
  return { id: direct.id, ...direct.data() } as T
}
