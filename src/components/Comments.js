import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import styles from '../styles/Comments.module.css';

const MAX = 1000;

function formatWhen(value) {
  const d = new Date(value.replace(' ', 'T') + 'Z');
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

// Shows the comments under one announcement and lets the logged-in user add or delete.
export default function Comments({ postId, onCountChange }) {
  const [comments, setComments] = useState(null);
  const [me, setMe] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [posting, setPosting] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  useEffect(() => {
    let active = true;
    api(`/comments/list.php?post_id=${encodeURIComponent(postId)}`).then((res) => {
      if (!active) return;
      if (res.ok) {
        setComments(res.data.comments);
        setMe(res.data.me);
      } else {
        setError(res.data.error || 'Could not load comments.');
        setComments([]);
      }
    });
    return () => { active = false; };
  }, [postId]);

  async function handleSubmit(e) {
    e.preventDefault();
    const value = text.trim();
    if (!value) { setError('Write something before posting.'); return; }
    if (value.length > MAX) { setError(`Comments can be up to ${MAX} characters.`); return; }

    setPosting(true);
    setError('');
    const res = await api('/comments/create.php', { method: 'POST', body: { post_id: postId, comment: value } });
    setPosting(false);

    if (!res.ok) { setError(res.data.error || 'Could not post your comment.'); return; }
    setComments((list) => [...(list || []), res.data.comment]);
    setText('');
    if (onCountChange) onCountChange(res.data.count);
  }

  async function handleDelete(id) {
    setError('');
    const res = await api('/comments/delete.php', { method: 'DELETE', body: { id } });
    setConfirmId(null);
    if (!res.ok) { setError(res.data.error || 'Could not delete the comment.'); return; }
    setComments((list) => list.filter((c) => c.id !== id));
    if (onCountChange) onCountChange(res.data.count);
  }

  return (
    <section className={styles.wrap} aria-label="Comments">
      <h3 className={styles.title}>Comments</h3>

      {comments === null && <p className={styles.loading}>Loading comments...</p>}
      {comments && comments.length === 0 && <p className={styles.empty}>No comments yet. Be the first to reply.</p>}

      {comments && comments.length > 0 && (
        <ul className={styles.list}>
          {comments.map((c) => {
            const canDelete = me && (me.role === 'admin' || me.id === c.user_id);
            return (
              <li key={c.id} className={styles.item}>
                <div className={styles.meta}>
                  <span className={styles.author}>{c.author}</span>
                  {c.role === 'admin' && <span className={styles.adminTag}>Admin</span>}
                  <span>{formatWhen(c.created_at)}</span>
                  {canDelete && (
                    <span className={styles.rowActions}>
                      {confirmId === c.id ? (
                        <>
                          <button type="button" className={`${styles.linkBtn} ${styles.danger}`} onClick={() => handleDelete(c.id)}>Confirm delete</button>
                          <button type="button" className={styles.linkBtn} onClick={() => setConfirmId(null)}>Cancel</button>
                        </>
                      ) : (
                        <button type="button" className={styles.linkBtn} onClick={() => setConfirmId(c.id)}>Delete</button>
                      )}
                    </span>
                  )}
                </div>
                <p className={styles.text}>{c.comment}</p>
              </li>
            );
          })}
        </ul>
      )}

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <textarea
          aria-label="Write a comment"
          placeholder="Write a comment"
          maxLength={MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className={styles.formRow}>
          <span className={styles.count}>{text.length} / {MAX}</span>
          <button className={styles.submit} type="submit" disabled={posting}>{posting ? 'Posting...' : 'Post comment'}</button>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </form>
    </section>
  );
}