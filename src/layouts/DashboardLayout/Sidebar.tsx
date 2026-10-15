import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import {
  FACILITY_ADMIN_NAV,
  PROFILE_BY_ROLE,
  SUPER_ADMIN_NAV,
  type NavItem,
  type ProfileInfo,
} from '@/constants/navigation'
import { useAuth } from '@/context/AuthContext'
import {
  BrandLogo,
  ChevronDownIcon,
  CloseIcon,
  LogoutIcon,
} from '@/components/icons'
import { getInitials, resolveDisplayName } from '@/utils/userDisplay'
import styles from './Sidebar.module.css'

type SidebarProps = {
  open: boolean
  onClose: () => void
  navItems?: NavItem[]
  profile?: ProfileInfo
}

export function Sidebar({ open, onClose, navItems, profile }: SidebarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { role, profile: authProfile, user, clearRole } = useAuth()
  const location = useLocation()
  const isFacilityPath = location.pathname.startsWith('/facility')

  const items =
    navItems ??
    (role === 'facility_admin' || isFacilityPath
      ? FACILITY_ADMIN_NAV
      : SUPER_ADMIN_NAV)

  const profileInfo = useMemo<ProfileInfo>(() => {
    if (profile) return profile

    const roleKey =
      role === 'facility_admin' || isFacilityPath
        ? 'facility_admin'
        : 'super_admin'

    const name = resolveDisplayName({
      displayName: authProfile?.displayName || user?.displayName,
      email: authProfile?.email ?? user?.email,
      fallback: PROFILE_BY_ROLE[roleKey].name,
    })

    return {
      name,
      initials: getInitials(name),
    }
  }, [profile, role, isFacilityPath, authProfile?.displayName, authProfile?.email, user?.displayName, user?.email])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleLogout() {
    setMenuOpen(false)
    onClose()
    clearRole()
    navigate(ROUTES.LOGIN)
  }

  return (
    <>
      <div
        className={`${styles.overlay} ${open ? styles.overlayVisible : ''}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <aside className={`${styles.sidebar} ${open ? styles.open : ''}`}>
        <div className={styles.top}>
          <BrandLogo className={styles.logo} aria-label="SmartWise" />
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close menu"
          >
            <CloseIcon />
          </button>
        </div>

        <nav className={styles.nav} aria-label="Main">
          {items.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.active : ''}`
              }
              onClick={onClose}
            >
              <Icon className={styles.navIcon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.profileWrap} ref={menuRef}>
          <button
            type="button"
            className={styles.profile}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className={styles.avatar}>{profileInfo.initials}</span>
            <span className={styles.profileName} title={profileInfo.name}>
              {profileInfo.name}
            </span>
            <ChevronDownIcon
              className={`${styles.chevron} ${menuOpen ? styles.chevronOpen : ''}`}
            />
          </button>

          {menuOpen ? (
            <div className={styles.profileMenu} role="menu">
              <button
                type="button"
                className={styles.logoutBtn}
                role="menuitem"
                onClick={handleLogout}
              >
                <LogoutIcon />
                Logout
              </button>
            </div>
          ) : null}
        </div>
      </aside>
    </>
  )
}
