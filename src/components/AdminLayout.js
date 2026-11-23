import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { api } from '../lib/api';
import NotificationBell from './NotificationBell';
import Avatar from './Avatar';
import styles from '../styles/Admin.module.css';


// Wraps every admin page. Redirects anyone who is not a logged-in admin.
export default function AdminLayout({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    api('/auth/me.php').then((res) => {
      if (res.status === 0) setProblem(res.data.error);
      else if (!res.ok) router.replace('/login');
      else if (res.data.user.role !== 'admin') router.replace('/');
      else setUser(res.data.user);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  if (problem) return <div className={styles.loading} role="alert">{problem}</div>;
  if (!user) return <div className={styles.loading}>Loading...</div>;

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/admin" className={styles.brand} style={{ color: '#fff', textDecoration: 'none' }}>
          Class Bulletin<span>Admin</span>
        </Link>
        <div className={styles.userBox}>
          <NotificationBell role="admin" />
          <Link
            href="/admin/profile"
            aria-label="Your profile"
            style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'inherit', textDecoration: 'none' }}
          >
            <Avatar user={user} size={34} />
            <span>{user.name}</span>
          </Link>
          <button className={styles.linkBtn} onClick={logout}>Log out</button>
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}