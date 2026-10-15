import type { NotificationItem } from '@/services/firestore/notifications.service'
import styles from './NotificationPanel.module.css'

type NotificationPanelProps = {
  items: NotificationItem[]
  onMarkAllRead?: () => void
  onViewAll?: () => void
}

export function NotificationPanel({
  items,
  onMarkAllRead,
  onViewAll,
}: NotificationPanelProps) {
  const unreadCount = items.filter((item) => item.unread).length

  return (
    <div className={styles.panel} role="dialog" aria-label="Notifications">
      <div className={styles.header}>
        <div>
          <h3 className={styles.title}>Notifications</h3>
          <p className={styles.subtitle}>
            {unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
          </p>
        </div>
        {unreadCount > 0 ? (
          <button type="button" className={styles.markAll} onClick={onMarkAllRead}>
            Mark all read
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <p className={styles.empty}>No notifications yet.</p>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li
              key={item.id}
              className={`${styles.item} ${item.unread ? styles.unread : ''}`}
            >
              <span className={`${styles.dot} ${styles[item.type]}`} aria-hidden />
              <div className={styles.content}>
                <div className={styles.itemTop}>
                  <p className={styles.itemTitle}>{item.title}</p>
                  <span className={styles.time}>{item.time}</span>
                </div>
                <p className={styles.message}>{item.message}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button type="button" className={styles.viewAll} onClick={onViewAll}>
        Close
      </button>
    </div>
  )
}
