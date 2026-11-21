import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { api } from '../lib/api';
import NotificationBell from './NotificationBell';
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
          <span className={styles.userName}>{user.name}</span>
          <button className={styles.logout} onClick={logout}>Log out</button>
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}