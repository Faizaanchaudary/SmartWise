import { useEffect, useRef, useState } from 'react'
import { BellIcon, MenuIcon, PageMarkerIcon, SearchIcon } from '@/components/icons'
import { useAuth } from '@/context/AuthContext'
import {
  markAllNotificationsRead,
  subscribeToNotifications,
  type NotificationItem,
} from '@/services/firestore/notifications.service'
import { NotificationPanel } from './NotificationPanel'
import styles from './TopBar.module.css'

type TopBarProps = {
  title?: string
  onMenuClick: () => void
}

export function TopBar({ title = 'Overview', onMenuClick }: TopBarProps) {
  const { user, role, profile } = useAuth()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [marking, setMarking] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const unreadCount = items.filter((item) => item.unread).length

  useEffect(() => {
    if (!user || !role) {
      setItems([])
      return
    }

    const unsubscribe = subscribeToNotifications(
      {
        uid: user.uid,
        role,
        facilityId: profile?.facilityId ?? null,
      },
      setItems,
    )

    return unsubscribe
  }, [user, role, profile?.facilityId])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function markAllRead() {
    if (!user || marking) return
    setMarking(true)
    try {
      await markAllNotificationsRead(items, user.uid)
    } finally {
      setMarking(false)
    }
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
            onMarkAllRead={() => void markAllRead()}
            onViewAll={() => setOpen(false)}
          />
        ) : null}
      </div>
    </header>
  )
}
