import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import NotificationBell from './NotificationBell';
import Avatar from './Avatar';
import styles from '../styles/AppHeader.module.css';

// The profile page is in the account menu (click your picture), not in this bar.
const LINKS = {
  student: [
    { href: '/student', label: 'Announcements' },
  ],
  admin: [
    { href: '/admin', label: 'Announcements' },
    { href: '/admin/new', label: 'New announcement' },
  ],
};

// The top bar for both sides. role: 'student' or 'admin'. onLogout opens the "Log out?" question.
// Left: the name. Middle: the links. Right: the bell and the account menu.
export default function AppHeader({ role, user, onLogout }) {
  const router = useRouter();
  const links = LINKS[role] || LINKS.student;
  const profileHref = `/${role === 'admin' ? 'admin' : 'student'}/profile`;

  const [menuOpen, setMenuOpen] = useState(false); // the person menu
  const [navOpen, setNavOpen] = useState(false);   // the links menu on small screens
  const leftRef = useRef(null);
  const navRef = useRef(null);
  const userRef = useRef(null);

  // Close both menus when the page changes.
  useEffect(() => {
    setMenuOpen(false);
    setNavOpen(false);
  }, [router.asPath]);

  // Close on a click outside, or the Esc key.
  useEffect(() => {
    if (!menuOpen && !navOpen) return undefined;
    function onDown(e) {
      if (menuOpen && userRef.current && !userRef.current.contains(e.target)) setMenuOpen(false);
      const insideLinks = (leftRef.current && leftRef.current.contains(e.target))
        || (navRef.current && navRef.current.contains(e.target));
      if (navOpen && !insideLinks) setNavOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setNavOpen(false);
      }
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, navOpen]);

  return (
    <header className={styles.header}>
      <a href="#content" className={styles.skip}>Skip to content</a>
      <div className={styles.inner}>
        <div className={styles.left} ref={leftRef}>
          <button
            type="button"
            className={styles.burger}
            aria-label="Menu"
            aria-expanded={navOpen}
            aria-controls="main-nav"
            onClick={() => setNavOpen((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {navOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>

          <Link href={links[0].href} className={styles.brand}>
            <span
              style={{
                fontWeight: 800,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                marginRight: '0.65rem',
                paddingRight: '0.75rem',
                borderRight: '1px solid rgba(244, 242, 236, 0.4)',
              }}
            >
              Echora
            </span>
            Class Bulletin <span className={styles.role}>{role === 'admin' ? 'Admin' : 'Student'}</span>
          </Link>
        </div>

        <nav
          id="main-nav"
          ref={navRef}
          aria-label="Main"
          className={`${styles.nav} ${navOpen ? styles.navOpen : ''}`}
        >
          {links.map((l) => {
            const active = router.pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`${styles.link} ${active ? styles.active : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.right}>
          <NotificationBell role={role} />

          <div className={styles.userWrap} ref={userRef}>
            <button
              type="button"
              className={styles.userBtn}
              aria-expanded={menuOpen}
              aria-label={`Account menu for ${user.name}`}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <Avatar user={user} size={34} />
              <span className={styles.userName}>{user.name}</span>
              <svg className={styles.chevron} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {menuOpen && (
              <div className={styles.menu}>
                <div className={styles.menuHead}>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
                <Link href={profileHref} className={styles.menuItem}>My profile</Link>
                <button
                  type="button"
                  className={`${styles.menuItem} ${styles.logoutItem}`}
                  onClick={() => { setMenuOpen(false); onLogout(); }}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}