import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import StudentLayout from '../../components/StudentLayout';
import AnnouncementModal from '../../components/AnnouncementModal';
import { api } from '../../lib/api';
import styles from '../../styles/AnnouncementFeed.module.css';

const categories = ['All', 'Academic', 'Events', 'Deadlines', 'Urgent', 'General'];

// Postgres sends "2026-11-16 20:44:01" (UTC), so we add the T and Z before parsing.
function parseDate(value) {
  return new Date(value.replace(' ', 'T') + 'Z');
}
function formatDate(value) {
  return parseDate(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

// The admin and student pages use the same layout and the same styles (AnnouncementFeed.module.css),
// so they always look the same. Only the buttons under each card are different.
// Clicking a card opens the floating window (AnnouncementModal) with the full text and comments.
function Feed() {
  const role = 'student';
  const isAdmin = role === 'admin';
  const base = isAdmin ? '/admin' : '/student';
  const router = useRouter();

  const [posts, setPosts] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('newest');
  const [openId, setOpenId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    const res = await api('/posts/list.php');
    if (res.ok) setPosts(res.data.posts);
    else setError(res.data.error || 'Could not load announcements.');
  }

  useEffect(() => { load(); }, []);

  // Opened from a notification (?post=ID): open that announcement's window.
  useEffect(() => {
    const target = Number(router.query.post);
    if (!router.isReady || !target || !posts) return;
    setQuery('');
    setCategory('All');
    setOpenId(target);
    router.replace(base, undefined, { shallow: true });
  }, [router, posts, base]);

  const visible = useMemo(() => {
    if (!posts) return [];
    const q = query.trim().toLowerCase();
    const matches = posts.filter((p) => {
      const inCategory = category === 'All' || p.category === category;
      const inSearch = !q || p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q);
      return inCategory && inSearch;
    });
    // Admin-pinned first, then the ones this person pinned, then the rest.
    const rank = (p) => (p.pinned ? 2 : p.my_pin ? 1 : 0);
    return matches.sort((a, b) => {
      if (rank(a) !== rank(b)) return rank(b) - rank(a);
      const diff = parseDate(b.created_at) - parseDate(a.created_at);
      return sort === 'newest' ? diff : -diff;
    });
  }, [posts, query, category, sort]);

  const filtering = query.trim() !== '' || category !== 'All';
  function clearFilters() {
    setQuery('');
    setCategory('All');
  }

  // Admin: pin for everyone (only on your own announcements).
  async function toggleAdminPin(p) {
    setError('');
    const res = await api('/posts/pin.php', { method: 'PUT', body: { id: p.id, pinned: !p.pinned } });
    if (res.ok) load();
    else setError(res.data.error || 'Could not update the pin.');
  }

  // Student: pin for yourself only.
  async function toggleMyPin(p) {
    const next = !p.my_pin;
    const set = (value) =>
      setPosts((list) => list.map((x) => (x.id === p.id ? { ...x, my_pin: value } : x)));
    setError('');
    set(next);
    const res = await api('/posts/pin_for_me.php', { method: 'PUT', body: { id: p.id, pinned: next } });
    if (!res.ok) {
      set(!next);
      setError(res.data.error || 'Could not update the pin.');
    }
  }

  async function remove(id) {
    setDeleting(true);
    const res = await api('/posts/delete.php', { method: 'DELETE', body: { id } });
    setDeleting(false);
    setConfirmId(null);
    if (res.ok) setPosts((list) => list.filter((p) => p.id !== id));
    else setError(res.data.error || 'Could not delete the announcement.');
  }

  function updateCount(id, n) {
    setPosts((list) => list.map((p) => (p.id === id ? { ...p, comment_count: n } : p)));
  }

  const urgent = posts ? posts.filter((p) => p.category === 'Urgent').length : 0;
  const totalComments = posts ? posts.reduce((sum, p) => sum + p.comment_count, 0) : 0;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const thisWeek = posts ? posts.filter((p) => parseDate(p.created_at).getTime() >= weekAgo).length : 0;

  // The announcement shown in the floating window (kept in sync with the list)
  const openPost = posts && openId !== null ? posts.find((p) => p.id === openId) : null;

  return (
    <div className={styles.feed}>
      <div className={styles.headRow}>
        <div className={styles.head}>
          <h1>Announcements</h1>
          <p>
            {isAdmin
              ? 'Create, edit, and remove what students see on the bulletin.'
              : 'Stay updated with what your teachers post for the class.'}
          </p>
        </div>
        {isAdmin && <Link href="/admin/new" className={styles.primary}>New announcement</Link>}
      </div>

      {error && <div className={styles.alert} role="alert">{error}</div>}
      {!posts && !error && <div className={styles.loading}>Loading announcements...</div>}

      {posts && (
        <>
          <div className={styles.stats}>
            <div className={styles.stat}><strong>{posts.length}</strong><span>Total announcements</span></div>
            <div className={styles.stat}><strong>{urgent}</strong><span>Marked urgent</span></div>
            <div className={styles.stat}>
              <strong>{isAdmin ? totalComments : thisWeek}</strong>
              <span>{isAdmin ? 'Comments' : 'Posted this week'}</span>
            </div>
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
            <select
              className={styles.sort}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort announcements"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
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

          {filtering && (
            <p className={styles.resultInfo}>
              Showing {visible.length} of {posts.length}{' '}
              <button className={styles.linkBtn} onClick={clearFilters}>Clear filters</button>
            </p>
          )}

          <div className={styles.list}>
            {visible.length === 0 ? (
              <div className={styles.empty}>
                <h2>{posts.length === 0 ? 'Nothing posted yet' : 'No matches'}</h2>
                <p>
                  {posts.length === 0
                    ? isAdmin
                      ? 'Your first announcement will show up here and on the student feed.'
                      : 'New announcements show up here as soon as your teacher posts them.'
                    : 'Try a different word or pick another category.'}
                </p>
              </div>
            ) : (
              visible.map((p) => (
                <article
                  key={p.id}
                  id={`post-${p.id}`}
                  className={`${styles.card} ${p.pinned ? styles.cardPinned : ''}`}
                >
                  <button className={styles.cardOpen} onClick={() => setOpenId(p.id)} aria-haspopup="dialog">
                    <span className={styles.cardTop}>
                      <span>
                        <span className={styles.cardTitle}>
                          {p.title}
                          {p.pinned && <span className={styles.pinTag}>Pinned</span>}
                          {!isAdmin && p.my_pin && <span className={styles.myPinTag}>Pinned by you</span>}
                        </span>
                        <span className={styles.muted}>by {p.author}</span>
                      </span>
                      <span className={styles.side}>
                        <span className={`${styles.badge} ${styles[p.category] || ''}`}>{p.category}</span>
                        <span className={styles.muted}>{formatDate(p.created_at)}</span>
                        <span className={styles.muted}>
                          {p.comment_count} {p.comment_count === 1 ? 'comment' : 'comments'}
                        </span>
                      </span>
                    </span>
                    <span className={styles.preview}>{p.content}</span>
                  </button>

                  {(!isAdmin || p.mine) && (
                    <div className={styles.actions}>
                      {!isAdmin && (
                        <button className={styles.secondary} onClick={() => toggleMyPin(p)} aria-pressed={p.my_pin}>
                          {p.my_pin ? 'Unpin' : 'Pin for me'}
                        </button>
                      )}
                      {isAdmin && p.mine && (
                        confirmId === p.id ? (
                          <>
                            <button className={styles.danger} disabled={deleting} onClick={() => remove(p.id)}>
                              {deleting ? 'Deleting...' : 'Confirm delete'}
                            </button>
                            <button className={styles.secondary} onClick={() => setConfirmId(null)}>Cancel</button>
                          </>
                        ) : (
                          <>
                            <button className={styles.secondary} onClick={() => toggleAdminPin(p)}>
                              {p.pinned ? 'Unpin' : 'Pin'}
                            </button>
                            <Link href={`/admin/${p.id}`} className={styles.secondary}>Edit</Link>
                            <button className={styles.secondary} onClick={() => setConfirmId(p.id)}>Delete</button>
                          </>
                        )
                      )}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </>
      )}

      {openPost && (
        <AnnouncementModal
          post={openPost}
          role={role}
          onClose={() => setOpenId(null)}
          onCountChange={(n) => updateCount(openPost.id, n)}
        />
      )}
    </div>
  );
}

export default function StudentHome() {
  return <StudentLayout><Feed /></StudentLayout>;
}