import { Button } from '@/components/ui/Button'
import { PageLoader } from '@/components/ui/PageLoader'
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
    return <PageLoader label="Loading" />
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
        <Button
          type="button"
          variant="export"
          size="sm"
          onClick={onLoadMore}
          loading={loadingMore}
        >
          Load more
        </Button>
      ) : null}
    </div>
  )
}
