import { useEffect, useMemo, useState } from 'react';
import StudentLayout from '../../components/StudentLayout';
import Comments from '../../components/Comments';
import { api } from '../../lib/api';
import styles from '../../styles/student.module.css';

// Postgres sends "2026-11-16 20:44:01" (UTC), so we add the T and Z before parsing.
function parseDate(value) {
  return new Date(value.replace(' ', 'T') + 'Z');
}
function formatDate(value) {
  return parseDate(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function Feed() {
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    api('/posts/list.php').then((res) => {
      if (res.ok) setPosts(res.data.posts);
      else setError(res.data.error || 'Could not load announcements.');
    });
  }, []);

  const categories = useMemo(
    () => ['All', ...new Set((posts || []).map((p) => p.category))],
    [posts]
  );

  const visible = useMemo(() => {
    if (!posts) return [];
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      const inCategory = category === 'All' || p.category === category;
      const inSearch = !q || p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q);
      return inCategory && inSearch;
    });
  }, [posts, query, category]);

  const urgent = posts ? posts.filter((p) => p.category === 'Urgent').length : 0;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const thisWeek = posts ? posts.filter((p) => parseDate(p.created_at).getTime() >= weekAgo).length : 0;

  return (
    <>
      <div className={styles.head}>
        <h1>Announcements</h1>
        <p>Stay updated with what your teachers post for the class.</p>
      </div>

      {error && <div className={styles.alert} role="alert">{error}</div>}
      {!posts && !error && <div className={styles.loading}>Loading announcements...</div>}

      {posts && (
        <>
          <div className={styles.stats}>
            <div className={styles.stat}><strong>{posts.length}</strong><span>Total announcements</span></div>
            <div className={styles.stat}><strong>{urgent}</strong><span>Marked urgent</span></div>
            <div className={styles.stat}><strong>{thisWeek}</strong><span>Posted this week</span></div>
          </div>

          <div className={styles.tools}>
            <input
              type="search"
              className={styles.search}
              placeholder="Search announcements"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search announcements"
            />
            <div className={styles.chips} role="group" aria-label="Filter by category">
              {categories.map((c) => (
                <button
                  key={c}
                  className={`${styles.chip} ${category === c ? styles.chipActive : ''}`}
                  onClick={() => setCategory(c)}
                  aria-pressed={category === c}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.list}>
            {visible.length === 0 ? (
              <div className={styles.empty}>
                <h2>{posts.length === 0 ? 'Nothing posted yet' : 'No matches'}</h2>
                <p>
                  {posts.length === 0
                    ? 'New announcements show up here as soon as your teacher posts them.'
                    : 'Try a different word or pick another category.'}
                </p>
              </div>
            ) : (
              visible.map((p) => {
                const open = openId === p.id;
                return (
                  <article key={p.id} className={styles.post}>
                    <button
                      className={styles.postHead}
                      onClick={() => setOpenId(open ? null : p.id)}
                      aria-expanded={open}
                    >
                      <span>
                        <span className={styles.postTitle}>{p.title}</span>
                        <span className={styles.muted}>by {p.author}</span>
                      </span>
                      <span className={styles.side}>
                        <span className={`${styles.badge} ${styles[p.category] || ''}`}>{p.category}</span>
                        <span className={styles.muted}>{formatDate(p.created_at)}</span>
                        <span className={styles.muted}>
                          {p.comment_count} {p.comment_count === 1 ? 'comment' : 'comments'}
                        </span>
                      </span>
                    </button>
                    {open ? (
                      <div className={styles.postBody}>
                        <p>{p.content}</p>
                        <Comments
                          postId={p.id}
                          onCountChange={(n) =>
                            setPosts((list) => list.map((x) => (x.id === p.id ? { ...x, comment_count: n } : x)))
                          }
                        />
                      </div>
                    ) : (
                      <p className={styles.preview}>{p.content}</p>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </>
      )}
    </>
  );
}

export default function StudentHome() {
  return <StudentLayout><Feed /></StudentLayout>;
}
