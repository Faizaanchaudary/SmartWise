import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PAGE_TITLES } from '@/constants/navigation'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import styles from './DashboardLayout.module.css'

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { pathname } = useLocation()
  const title = PAGE_TITLES[pathname] ?? 'Overview'

  return (
    <div className={styles.shell}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className={styles.main}>
        <TopBar title={title} onMenuClick={() => setSidebarOpen(true)} />
        <div className={styles.content}>
          <Outlet />
        </div>
      </div>
    </div>
  )
}
