import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { api } from '../lib/api';
import { getCurrentUser, setCurrentUser } from '../lib/currentUser';
import AppHeader from './AppHeader';
import ConfirmDialog from './ConfirmDialog';
import styles from '../styles/student.module.css';

export default function StudentLayout({ children }) {
  const router = useRouter();
  // If we already know the student, show the page immediately and check again in the background.
  const [user, setUser] = useState(() => {
    const known = getCurrentUser();
    return known && known.role === 'student' ? known : null;
  });
  const [askLogout, setAskLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    api('/auth/me.php').then((res) => {
      if (!res.ok) {
        setCurrentUser(null);
        return router.replace('/login');
      }
      if (res.data.user.role !== 'student') return router.replace('/'); // admins go back to their side
      setCurrentUser(res.data.user);
      setUser(res.data.user);
    });
  }, [router]);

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

  if (!user) return null;

  return (
    <div className={styles.shell}>
      <AppHeader role="student" user={user} onLogout={() => setAskLogout(true)} />
      <main id="content" className={styles.main}>{children}</main>

      {askLogout && (
        <ConfirmDialog
          title="Log out?"
          message="You will need to log in again to see the announcements."
          confirmLabel="Log out"
          busy={loggingOut}
          onConfirm={logout}
          onCancel={() => setAskLogout(false)}
        />
      )}
    </div>
  );
}