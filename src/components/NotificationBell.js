import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { api } from '../lib/api';
import styles from '../styles/Notifications.module.css';

// Postgres sends "2026-11-16 20:44:01" (UTC), so we add the T and Z before parsing.
function formatWhen(value) {
  const d = new Date(value.replace(' ', 'T') + 'Z');
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

// role decides where a clicked notification goes: '/admin' or '/student'.
export default function NotificationBell({ role = 'student' }) {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const load = useCallback(async () => {
    const res = await api('/notifications/list.php');
    if (res.ok) {
      setItems(res.data.notifications);
      setUnread(res.data.unread_count);
    }
  }, []);

  // Load now, then check again every 30 seconds.
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  // Close the panel on outside click or Escape.
  useEffect(() => {
    if (!open) return undefined;
    function onDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function toggle() {
    if (!open) load();
    setOpen(!open);
  }

  function openItem(n) {
    setOpen(false);
    if (!n.is_read) {
      setItems((list) => list.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      setUnread((c) => Math.max(0, c - 1));
      api('/notifications/read.php', { method: 'POST', body: { id: n.id } });
    }
    const base = role === 'admin' ? '/admin' : '/student';
    router.push(n.announcement_id ? `${base}?post=${n.announcement_id}` : base);
  }

  async function markAll() {
    setItems((list) => list.map((x) => ({ ...x, is_read: true })));
    setUnread(0);
    await api('/notifications/read.php', { method: 'POST', body: { all: true } });
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        className={styles.bell}
        onClick={toggle}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && <span className={styles.count}>{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className={styles.panel} role="dialog" aria-label="Notifications">
          <div className={styles.panelHead}>
            <span>Notifications</span>
            <button className={styles.markAll} onClick={markAll} disabled={unread === 0}>
              Mark all as read
            </button>
          </div>
          {items.length === 0 ? (
            <div className={styles.empty}>You are all caught up.</div>
          ) : (
            <div className={styles.list}>
              {items.map((n) => (
                <button
                  key={n.id}
                  className={`${styles.item} ${n.is_read ? '' : styles.unread}`}
                  onClick={() => openItem(n)}
                >
                  <span className={styles.dot} aria-hidden="true" />
                  <span>
                    <span className={styles.msg}>{n.message}</span>
                    <span className={styles.time}>{formatWhen(n.created_at)}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}