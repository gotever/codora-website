import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import './Navbar.css'

function HomeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
    </svg>
  )
}

function LearningIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  )
}

function ExercisesIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  )
}

function TestsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  )
}

function BrandMarkIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="5 17 10 12 5 7" />
      <line x1="12" y1="17" x2="19" y2="17" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

const NAV_LINKS = [
  { label: 'Home', to: '/', end: true, Icon: HomeIcon },
  { label: 'Learning', to: '/learning', end: false, Icon: LearningIcon },
  { label: 'Exercises', to: '/exercises', end: false, Icon: ExercisesIcon },
  { label: 'Tests', to: '/assessments', end: false, Icon: TestsIcon },
]

function getUserInitials(fullName: string, username: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  const source = parts[0] || username.trim()
  return source.slice(0, 2).toUpperCase() || 'U'
}

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, logout } = useAuth()
  const [openMenuRoute, setOpenMenuRoute] = useState<string | null>(null)
  const [openAccountRoute, setOpenAccountRoute] = useState<string | null>(null)
  const [isScrolled, setIsScrolled] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 8
  )
  const accountMenuRef = useRef<HTMLDivElement>(null)
  const accountTriggerRef = useRef<HTMLButtonElement>(null)
  const currentRoute = `${location.pathname}${location.search}`
  const mobileMenuOpen = openMenuRoute === currentRoute
  const accountMenuOpen = Boolean(user) && openAccountRoute === currentRoute
  const fromState = { from: { pathname: location.pathname, search: location.search } }
  const isProfileActive = location.pathname === '/profile'
  const isFluidWorkspace =
    location.pathname.startsWith('/exercises/') ||
    location.pathname.startsWith('/lessons/')
  const userInitials = user ? getUserInitials(user.full_name, user.username) : ''

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!mobileMenuOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuRoute(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileMenuOpen])

  useEffect(() => {
    if (!accountMenuOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenAccountRoute(null)
        accountTriggerRef.current?.focus()
      }
    }
    const handleMouseDown = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setOpenAccountRoute(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('mousedown', handleMouseDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('mousedown', handleMouseDown)
    }
  }, [accountMenuOpen])

  async function handleLogout() {
    try {
      await logout(() => {
        setOpenMenuRoute(null)
        setOpenAccountRoute(null)
        navigate('/', { replace: true })
      })
    } catch {
      // Keep the user state when the server could not confirm session invalidation.
    }
  }

  function renderNavLinks(itemClassName: string, activeClassName: string, closeOnClick = false) {
    return NAV_LINKS.map((link) => {
      const Icon = link.Icon
      const isLearningActive =
        link.to === '/learning' && location.pathname.startsWith('/lessons')

      return (
        <NavLink
          key={link.label}
          to={link.to}
          end={link.end}
          onClick={closeOnClick ? () => setOpenMenuRoute(null) : undefined}
          className={({ isActive }) =>
            [
              itemClassName,
              isActive || isLearningActive ? activeClassName : '',
            ]
              .join(' ')
              .trim()
          }
        >
          <span className="navbar__link-icon" aria-hidden="true">
            <Icon />
          </span>
          <span>{link.label}</span>
        </NavLink>
      )
    })
  }

  const headerClassName = [
    'navbar',
    isScrolled ? 'navbar--scrolled' : '',
    isFluidWorkspace ? 'navbar--fluid' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <header className={headerClassName} role="banner">
      <div className="navbar__inner">
        {/* Brand */}
        <NavLink to="/" end className="navbar__logo" aria-label="Codora home">
          <div className="navbar__logo-icon" aria-hidden="true">
            <BrandMarkIcon />
          </div>
          <span className="navbar__logo-name">Codora</span>
        </NavLink>

        {/* Desktop navigation */}
        <nav className="navbar__nav" aria-label="Main navigation">
          {renderNavLinks('navbar__nav-link', 'navbar__nav-link--active')}
        </nav>

        {/* Desktop auth / account actions */}
        {loading ? (
          <div className="navbar__actions" aria-hidden="true">
            <div className="navbar__actions-skeleton" />
          </div>
        ) : (
          <div className="navbar__actions">
            {user ? (
              <div className="navbar__account" ref={accountMenuRef}>
                <button
                  ref={accountTriggerRef}
                  type="button"
                  className={[
                    'navbar__account-trigger',
                    accountMenuOpen ? 'navbar__account-trigger--open' : '',
                    isProfileActive ? 'navbar__account-trigger--active' : '',
                  ].filter(Boolean).join(' ')}
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                  aria-controls="navbar-account-menu"
                  aria-label="Account menu"
                  onClick={() => setOpenAccountRoute(accountMenuOpen ? null : currentRoute)}
                >
                  <span className="navbar__avatar" aria-hidden="true">{userInitials}</span>
                  <span className="navbar__account-name">{user.full_name}</span>
                  <svg
                    className={`navbar__account-chevron ${accountMenuOpen ? 'navbar__account-chevron--open' : ''}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    width="14"
                    height="14"
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {accountMenuOpen && (
                  <div
                    id="navbar-account-menu"
                    className="navbar__account-menu"
                    role="menu"
                    aria-label="Account options"
                  >
                    <div className="navbar__account-header">
                      <span className="navbar__avatar navbar__avatar--lg" aria-hidden="true">
                        {userInitials}
                      </span>
                      <div className="navbar__account-header-info">
                        <span className="navbar__account-header-name">{user.full_name}</span>
                        <div className="navbar__account-header-meta">
                          <span className="navbar__account-username">@{user.username}</span>
                          <span className="navbar__account-level-badge">
                            {user.level || 'beginner'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/profile"
                      role="menuitem"
                      className={`navbar__account-item ${isProfileActive ? 'navbar__account-item--active' : ''}`.trim()}
                      aria-current={isProfileActive ? 'page' : undefined}
                      onClick={() => setOpenAccountRoute(null)}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15" aria-hidden="true">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      <span>Profile &amp; preferences</span>
                    </Link>
                    <div className="navbar__account-divider" role="separator" />
                    <button
                      type="button"
                      role="menuitem"
                      className="navbar__account-item navbar__account-item--danger"
                      onClick={handleLogout}
                    >
                      <LogoutIcon />
                      <span>Log out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" state={fromState} className="navbar__btn navbar__btn--login">
                  Log in
                </Link>
                <Link to="/register" state={fromState} className="navbar__btn navbar__btn--signup">
                  Sign up
                </Link>
              </>
            )}
          </div>
        )}

        {/* Mobile controls */}
        <div className="navbar__mobile-controls">
          {!loading && user && (
            <Link
              to="/profile"
              className="navbar__mobile-avatar-link"
              aria-label="Open profile"
              onClick={() => setOpenMenuRoute(null)}
            >
              <span className="navbar__avatar" aria-hidden="true">{userInitials}</span>
            </Link>
          )}
          <button
            type="button"
            className="navbar__menu-toggle"
            aria-expanded={mobileMenuOpen}
            aria-controls="navbar-mobile-menu"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setOpenMenuRoute(mobileMenuOpen ? null : currentRoute)}
          >
            {mobileMenuOpen ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="20" height="20" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="20" height="20" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <>
          <div
            className="navbar__mobile-backdrop"
            aria-hidden="true"
            onClick={() => setOpenMenuRoute(null)}
          />
          <div
            id="navbar-mobile-menu"
            className="navbar__mobile-menu"
            role="region"
            aria-label="Mobile navigation"
          >
            <nav className="navbar__mobile-nav" aria-label="Mobile main navigation">
              {renderNavLinks('navbar__mobile-link', 'navbar__mobile-link--active', true)}
            </nav>

            {!loading && (
              <div className="navbar__mobile-actions">
                {user ? (
                  <>
                    <Link
                      to="/profile"
                      className={`navbar__mobile-profile ${isProfileActive ? 'navbar__mobile-link--active' : ''}`.trim()}
                      aria-current={isProfileActive ? 'page' : undefined}
                      onClick={() => setOpenMenuRoute(null)}
                    >
                      <span className="navbar__mobile-profile-left">
                        <span className="navbar__avatar" aria-hidden="true">{userInitials}</span>
                        <span className="navbar__mobile-profile-info">
                          <span className="navbar__mobile-profile-name">{user.full_name}</span>
                          <span className="navbar__mobile-profile-meta">
                            @{user.username} ·{' '}
                            <span className="navbar__mobile-profile-level">
                              {user.level || 'beginner'}
                            </span>
                          </span>
                        </span>
                      </span>
                      <span className="navbar__mobile-profile-pill">Profile</span>
                    </Link>
                    <button
                      type="button"
                      className="navbar__mobile-logout-btn"
                      onClick={handleLogout}
                    >
                      <LogoutIcon />
                      <span>Log out</span>
                    </button>
                  </>
                ) : (
                  <div className="navbar__mobile-auth-row">
                    <Link
                      to="/login"
                      state={fromState}
                      className="navbar__btn navbar__btn--login navbar__mobile-auth-btn"
                      onClick={() => setOpenMenuRoute(null)}
                    >
                      Log in
                    </Link>
                    <Link
                      to="/register"
                      state={fromState}
                      className="navbar__btn navbar__btn--signup navbar__mobile-auth-btn"
                      onClick={() => setOpenMenuRoute(null)}
                    >
                      Sign up
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </header>
  )
}
