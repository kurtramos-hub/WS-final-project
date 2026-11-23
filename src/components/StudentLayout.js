import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { api } from '../lib/api';
import NotificationBell from './NotificationBell';
import Avatar from './Avatar';
import styles from '../styles/student.module.css';

export default function StudentLayout({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    api('/auth/me.php').then((res) => {
      if (!res.ok) return router.replace('/login');
      if (res.data.user.role !== 'student') return router.replace('/'); // admins go back to their side
      setUser(res.data.user);
    });
  }, [router]);

  // Refresh the name and picture after the profile page saves a change.
  useEffect(() => {
    function refresh() {
      api('/auth/me.php').then((res) => {
        if (res.ok) setUser(res.data.user);
      });
    }
    window.addEventListener('profile-updated', refresh);
    return () => window.removeEventListener('profile-updated', refresh);
  }, []);

  async function logout() {
    await api('/auth/logout.php', { method: 'POST' });
    router.replace('/login');
  }

  if (!user) return null;

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <div className={styles.brandWrap}>
          <Link href="/student" className={styles.brand}>Class Bulletin</Link>
          <span className={styles.role}>Student</span>
        </div>
        <div className={styles.userbar}>
          <NotificationBell role="student" />
          <Link
            href="/student/profile"
            aria-label="Your profile"
            style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'inherit', textDecoration: 'none' }}
          >
            <Avatar user={user} size={34} />
            <span className={styles.userName}>{user.name}</span>
          </Link>
          <button className={styles.logout} onClick={logout}>Log out</button>
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}