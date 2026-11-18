import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../lib/api';
import styles from '../../styles/Admin.module.css';

// Postgres sends "2026-11-16 20:44:01" (UTC), so we add the T and Z before parsing.
function formatDate(value) {
  const d = new Date(value.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function Dashboard() {
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    const res = await api('/posts/list.php');
    if (res.ok) setPosts(res.data.posts);
    else setError(res.data.error || 'Could not load announcements.');
  }

  useEffect(() => { load(); }, []);

  async function remove(id) {
    setDeleting(true);
    const res = await api('/posts/delete.php', { method: 'DELETE', body: { id } });
    setDeleting(false);
    setConfirmId(null);
    if (res.ok) setPosts((list) => list.filter((p) => p.id !== id));
    else setError(res.data.error || 'Could not delete the announcement.');
  }

  const urgent = posts ? posts.filter((p) => p.category === 'Urgent').length : 0;
  const comments = posts ? posts.reduce((sum, p) => sum + p.comment_count, 0) : 0;

  return (
    <>
      <div className={styles.head}>
        <div>
          <h1>Announcements</h1>
          <p>Create, edit, and remove what students see on the bulletin.</p>
        </div>
        <Link href="/admin/new" className={styles.primary}>New announcement</Link>
      </div>

      {error && <div className={styles.alert} role="alert">{error}</div>}
      {!posts && !error && <div className={styles.loading}>Loading announcements...</div>}

      {posts && (
        <>
          <div className={styles.stats}>
            <div className={styles.stat}><strong>{posts.length}</strong><span>Total announcements</span></div>
            <div className={styles.stat}><strong>{urgent}</strong><span>Marked urgent</span></div>
            <div className={styles.stat}><strong>{comments}</strong><span>Student comments</span></div>
          </div>

          {posts.length === 0 ? (
            <div className={`${styles.tableWrap} ${styles.empty}`}>
              <h2>Nothing posted yet</h2>
              <p>Your first announcement will show up here and on the student feed.</p>
              <Link href="/admin/new" className={styles.primary}>Post an announcement</Link>
            </div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Title</th><th>Category</th><th>Posted</th><th>Comments</th><th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {posts.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className={styles.postTitle}>{p.title}</div>
                        <div className={styles.muted}>by {p.author}</div>
                      </td>
                      <td><span className={`${styles.badge} ${styles[p.category]}`}>{p.category}</span></td>
                      <td className={styles.muted}>{formatDate(p.created_at)}</td>
                      <td>{p.comment_count}</td>
                      <td>
                        <div className={styles.actions}>
                          {confirmId === p.id ? (
                            <>
                              <button className={`${styles.danger} ${styles.small}`} disabled={deleting} onClick={() => remove(p.id)}>
                                {deleting ? 'Deleting...' : 'Confirm delete'}
                              </button>
                              <button className={`${styles.secondary} ${styles.small}`} onClick={() => setConfirmId(null)}>Cancel</button>
                            </>
                          ) : (
                            <>
                              <Link href={`/admin/${p.id}`} className={`${styles.secondary} ${styles.small}`}>Edit</Link>
                              <button className={`${styles.secondary} ${styles.small}`} onClick={() => setConfirmId(p.id)}>Delete</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}

export default function AdminHome() {
  return <AdminLayout><Dashboard /></AdminLayout>;
}