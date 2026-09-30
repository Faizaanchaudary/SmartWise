import { useEffect, useRef, useState } from 'react'
import { BellIcon, MenuIcon, PageMarkerIcon, SearchIcon } from '@/components/icons'
import { notifications as initialNotifications } from '@/data/notifications'
import { NotificationPanel } from './NotificationPanel'
import styles from './TopBar.module.css'

type TopBarProps = {
  title?: string
  onMenuClick: () => void
}

export function TopBar({ title = 'Overview', onMenuClick }: TopBarProps) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState(initialNotifications)
  const wrapRef = useRef<HTMLDivElement>(null)
  const unreadCount = items.filter((item) => item.unread).length

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function markAllRead() {
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })))
  }

  return (
    <header className={styles.topBar}>
      <div className={styles.left}>
        <button
          type="button"
          className={styles.menuBtn}
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <MenuIcon />
        </button>
        <div className={styles.pageTitle}>
          <PageMarkerIcon className={styles.marker} />
          <span>{title}</span>
        </div>
      </div>

      <div className={styles.search}>
        <SearchIcon className={styles.searchIcon} />
        <input type="search" placeholder="Search.." aria-label="Search" />
      </div>

      <div className={styles.bellWrap} ref={wrapRef}>
        <button
          type="button"
          className={styles.bell}
          aria-label="Notifications"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          <BellIcon />
          {unreadCount > 0 ? (
            <span className={styles.badge}>{unreadCount > 9 ? '9+' : unreadCount}</span>
          ) : null}
        </button>

        {open ? (
          <NotificationPanel
            items={items}
            onMarkAllRead={markAllRead}
            onViewAll={() => setOpen(false)}
          />
        ) : null}
      </div>
    </header>
  )
}
