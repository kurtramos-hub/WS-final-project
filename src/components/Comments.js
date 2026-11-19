import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import styles from '../styles/student.module.css';

const MAX = 500;

// Postgres sends "2026-11-16 20:44:01" (UTC), so we add the T and Z before parsing.
function formatWhen(value) {
  const d = new Date(value.replace(' ', 'T') + 'Z');
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export default function Comments({ postId, onCountChange }) {
  const [comments, setComments] = useState(null);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api(`/comments/list.php?post_id=${encodeURIComponent(postId)}`).then((res) => {
      if (res.ok) setComments(res.data.comments);
      else setError(res.data.error || 'Could not load comments.');
    });
  }, [postId]);

  function commit(list) {
    setComments(list);
    if (onCountChange) onCountChange(list.length);
  }

  async function add(e) {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    setPosting(true);
    setError('');
    const res = await api('/comments/create.php', { method: 'POST', body: { post_id: postId, content } });
    setPosting(false);
    if (res.ok) {
      commit([...comments, res.data.comment]);
      setText('');
    } else setError(res.data.error || 'Could not post your comment.');
  }

  function startEdit(c) {
    setEditId(c.id);
    setEditText(c.content);
    setConfirmId(null);
    setError('');
  }

  async function saveEdit(id) {
    const content = editText.trim();
    if (!content) return;
    setSaving(true);
    setError('');
    const res = await api('/comments/update.php', { method: 'PUT', body: { id, content } });
    setSaving(false);
    if (res.ok) {
      commit(comments.map((c) => (c.id === id ? res.data.comment : c)));
      setEditId(null);
    } else setError(res.data.error || 'Could not save your changes.');
  }

  async function remove(id) {
    setDeleting(true);
    setError('');
    const res = await api('/comments/delete.php', { method: 'DELETE', body: { id } });
    setDeleting(false);
    setConfirmId(null);
    if (res.ok) commit(comments.filter((c) => c.id !== id));
    else setError(res.data.error || 'Could not delete your comment.');
  }

  return (
    <section className={styles.comments} aria-label="Comments">
      <h3 className={styles.commentsTitle}>
        {comments ? `${comments.length} ${comments.length === 1 ? 'comment' : 'comments'}` : 'Comments'}
      </h3>

      {error && <div className={styles.alert} role="alert">{error}</div>}
      {!comments && !error && <div className={styles.loading}>Loading comments...</div>}

      {comments && comments.length === 0 && (
        <p className={styles.muted}>No comments yet. Be the first to reply.</p>
      )}

      {comments && comments.map((c) => (
        <div key={c.id} className={styles.comment}>
          <div className={styles.commentHead}>
            <span className={styles.commentAuthor}>{c.mine ? `${c.author} (you)` : c.author}</span>
            <span className={styles.muted}>
              {formatWhen(c.created_at)}
              {c.updated_at && c.updated_at !== c.created_at ? ', edited' : ''}
            </span>
          </div>

          {editId === c.id ? (
            <>
              <textarea
                className={styles.textarea}
                value={editText}
                maxLength={MAX}
                onChange={(e) => setEditText(e.target.value)}
                aria-label="Edit your comment"
              />
              <div className={styles.commentActions}>
                <button className={styles.primary} disabled={saving || !editText.trim()} onClick={() => saveEdit(c.id)}>
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
                <button className={styles.secondary} onClick={() => setEditId(null)}>Cancel</button>
              </div>
            </>
          ) : (
            <>
              <p className={styles.commentText}>{c.content}</p>
              {c.mine && (
                <div className={styles.commentActions}>
                  {confirmId === c.id ? (
                    <>
                      <button className={styles.danger} disabled={deleting} onClick={() => remove(c.id)}>
                        {deleting ? 'Deleting...' : 'Confirm delete'}
                      </button>
                      <button className={styles.secondary} onClick={() => setConfirmId(null)}>Cancel</button>
                    </>
                  ) : (
                    <>
                      <button className={styles.secondary} onClick={() => startEdit(c)}>Edit</button>
                      <button className={styles.secondary} onClick={() => setConfirmId(c.id)}>Delete</button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      ))}

      {comments && (
        <form className={styles.commentForm} onSubmit={add}>
          <textarea
            className={styles.textarea}
            placeholder="Write a comment"
            value={text}
            maxLength={MAX}
            onChange={(e) => setText(e.target.value)}
            aria-label="Write a comment"
          />
          <div className={styles.commentActions}>
            <button type="submit" className={styles.primary} disabled={posting || !text.trim()}>
              {posting ? 'Posting...' : 'Post comment'}
            </button>
            <span className={styles.muted}>{text.length}/{MAX}</span>
          </div>
        </form>
      )}
    </section>
  );
}
