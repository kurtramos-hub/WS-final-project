import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { api } from '../lib/api';
import NotificationBell from './NotificationBell';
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
          <span>{user.name}</span>
          <button className={styles.linkBtn} onClick={logout}>Log out</button>
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}