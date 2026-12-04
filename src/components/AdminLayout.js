import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { api } from '../lib/api';
import { getCurrentUser, setCurrentUser } from '../lib/currentUser';
import AppHeader from './AppHeader';
import ConfirmDialog from './ConfirmDialog';
import styles from '../styles/Admin.module.css';


// Wraps every admin page. Redirects anyone who is not a logged-in admin.
export default function AdminLayout({ children }) {
  const router = useRouter();
  // If we already know the admin, show the page immediately and check again in the background.
  const [user, setUser] = useState(() => {
    const known = getCurrentUser();
    return known && known.role === 'admin' ? known : null;
  });
  const [problem, setProblem] = useState('');
  const [askLogout, setAskLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    api('/auth/me.php').then((res) => {
      if (res.status === 0) setProblem(res.data.error);
      else if (!res.ok) {
        setCurrentUser(null);
        router.replace('/login');
      } else if (res.data.user.role !== 'admin') router.replace('/');
      else {
        setCurrentUser(res.data.user);
        setUser(res.data.user);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh the name and picture after the profile page saves a change.
  useEffect(() => {
    function refresh() {
      api('/auth/me.php').then((res) => {
        if (res.ok) {
          setCurrentUser(res.data.user);
          setUser(res.data.user);
        }
      });
    }
    window.addEventListener('profile-updated', refresh);
    return () => window.removeEventListener('profile-updated', refresh);
  }, []);

  async function logout() {
    setLoggingOut(true);
    await api('/auth/logout.php', { method: 'POST' });
    setCurrentUser(null);
    router.replace('/login');
  }

  if (problem) return <div className={styles.loading} role="alert">{problem}</div>;
  if (!user) return <div className={styles.loading}>Loading...</div>;

  return (
    <div className={styles.page}>
      <AppHeader role="admin" user={user} onLogout={() => setAskLogout(true)} />
      <main id="content" className={styles.main}>{children}</main>

      {askLogout && (
        <ConfirmDialog
          title="Log out?"
          message="You will need to log in again to manage the announcements."
          confirmLabel="Log out"
          busy={loggingOut}
          onConfirm={logout}
          onCancel={() => setAskLogout(false)}
        />
      )}
    </div>
  );
}