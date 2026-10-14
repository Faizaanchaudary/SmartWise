import styles from './PaginationBar.module.css'

type PaginationBarProps = {
  loading?: boolean
  loadingMore?: boolean
  hasMore?: boolean
  total?: number
  loadedCount: number
  onLoadMore?: () => void
  error?: string | null
}

export function PaginationBar({
  loading,
  loadingMore,
  hasMore,
  total,
  loadedCount,
  onLoadMore,
  error,
}: PaginationBarProps) {
  if (loading) {
    return <p className={styles.meta}>Loading…</p>
  }

  return (
    <div className={styles.bar}>
      <p className={styles.meta}>
        {error
          ? error
          : total !== undefined
            ? `Showing ${loadedCount} of ${total}`
            : `Showing ${loadedCount}`}
      </p>
      {hasMore ? (
        <button
          type="button"
          className={styles.button}
          onClick={onLoadMore}
          disabled={loadingMore}
        >
          {loadingMore ? 'Loading…' : 'Load more'}
        </button>
      ) : null}
    </div>
  )
}
