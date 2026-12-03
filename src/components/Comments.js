import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import Avatar from './Avatar';
import styles from '../styles/Comments.module.css';

const MAX = 1000;

function formatWhen(value) {
  const d = new Date(value.replace(' ', 'T') + 'Z');
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

// role: 'student' or 'admin'. Everyone can comment; admins can also reply to a comment.
export default function Comments({ postId, role = 'student', onCountChange }) {
  const isAdmin = role === 'admin';
  const [comments, setComments] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');          // load, edit, delete and reply problems
  const [formError, setFormError] = useState('');  // problems with the "write a comment" form
  const [posting, setPosting] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);

  useEffect(() => {
    let active = true;
    api(`/comments/list.php?post_id=${encodeURIComponent(postId)}`).then((res) => {
      if (!active) return;
      if (res.ok) {
        setComments(Array.isArray(res.data.comments) ? res.data.comments : []);
      } else {
        setError(res.data.error || 'Could not load comments.');
        setComments([]);
      }
    });
    return () => { active = false; };
  }, [postId]);

  // Keeps the list and the count on the announcement card in sync.
  function commit(list) {
    setComments(list);
    if (onCountChange) onCountChange(list.length);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!comments) return; // still loading
    const value = text.trim();
    if (!value) { setFormError('Write something before posting.'); return; }
    if (value.length > MAX) { setFormError(`Comments can be up to ${MAX} characters.`); return; }

    setPosting(true);
    setFormError('');
    const res = await api('/comments/create.php', { method: 'POST', body: { post_id: postId, comment: value } });
    setPosting(false);
    if (res.ok) {
      commit([...comments, res.data.comment]);
      setText('');
    } else setFormError(res.data.error || 'Could not post your comment.');
  }

  async function sendReply(parentId) {
    if (!comments) return;
    const value = replyText.trim();
    if (!value) return;
    setReplying(true);
    setError('');
    const res = await api('/comments/create.php', {
      method: 'POST',
      body: { post_id: postId, parent_id: parentId, comment: value },
    });
    setReplying(false);
    if (res.ok) {
      commit([...comments, res.data.comment]);
      setReplyTo(null);
      setReplyText('');
    } else setError(res.data.error || 'Could not post your reply.');
  }

  function startEdit(c) {
    setEditId(c.id);
    setEditText(c.content);
    setConfirmId(null);
    setReplyTo(null);
    setError('');
  }

  async function saveEdit(id) {
    if (!comments) return;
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

  async function handleDelete(id) {
    if (!comments) return;
    setDeleting(true);
    setError('');
    const res = await api('/comments/delete.php', { method: 'DELETE', body: { id } });
    setDeleting(false);
    setConfirmId(null);
    // Replies under a deleted comment are removed too.
    if (res.ok) commit(comments.filter((c) => c.id !== id && c.parent_id !== id));
    else setError(res.data.error || 'Could not delete the comment.');
  }

  // The name, time, buttons and text of one comment or reply.
  function renderBody(c, isReply) {
    const editing = editId === c.id;
    return (
      <>
        <div className={styles.meta}>
          <Avatar user={{ name: c.author, avatar_url: c.avatar_url }} size={isReply ? 24 : 30} variant="onLight" />
          <span className={styles.author}>{c.mine ? `${c.author} (you)` : c.author}</span>
          {c.role === 'admin' && <span className={styles.adminTag}>Admin</span>}
          <span>{formatWhen(c.created_at)}</span>

          {!editing && (
            <span className={styles.rowActions}>
              {confirmId === c.id ? (
                <>
                  <button type="button" className={`${styles.linkBtn} ${styles.danger}`} disabled={deleting} onClick={() => handleDelete(c.id)}>
                    {deleting ? 'Deleting...' : 'Confirm delete'}
                  </button>
                  <button type="button" className={styles.linkBtn} onClick={() => setConfirmId(null)}>Cancel</button>
                </>
              ) : (
                <>
                  {isAdmin && !isReply && replyTo !== c.id && (
                    <button
                      type="button"
                      className={styles.linkBtn}
                      onClick={() => { setReplyTo(c.id); setReplyText(''); setEditId(null); }}
                    >
                      Reply
                    </button>
                  )}
                  {c.mine && (
                    <button type="button" className={styles.linkBtn} onClick={() => startEdit(c)}>Edit</button>
                  )}
                  {(c.can_delete || c.mine) && (
                    <button type="button" className={`${styles.linkBtn} ${styles.danger}`} onClick={() => setConfirmId(c.id)}>Delete</button>
                  )}
                </>
              )}
            </span>
          )}
        </div>

        {editing ? (
          <div className={styles.form}>
            <textarea
              value={editText}
              maxLength={MAX}
              onChange={(e) => setEditText(e.target.value)}
              aria-label="Edit your comment"
            />
            <div className={styles.formRow}>
              <span className={styles.count}>{editText.length} / {MAX}</span>
              <span className={styles.formButtons}>
                <button type="button" className={styles.submit} disabled={saving || !editText.trim()} onClick={() => saveEdit(c.id)}>
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
                <button type="button" className={styles.linkBtn} onClick={() => setEditId(null)}>Cancel</button>
              </span>
            </div>
          </div>
        ) : (
          <p className={styles.text}>{c.content}</p>
        )}
      </>
    );
  }

  const top = comments ? comments.filter((c) => !c.parent_id) : [];

  return (
    <section className={styles.wrap} aria-label="Comments">
      <h3 className={styles.title}>
        {comments ? `${comments.length} ${comments.length === 1 ? 'comment' : 'comments'}` : 'Comments'}
      </h3>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {!comments && !error && <p className={styles.loading}>Loading comments...</p>}
      {comments && top.length === 0 && <p className={styles.empty}>No comments yet. Be the first to reply.</p>}

      {top.length > 0 && (
        <ul className={styles.list}>
          {top.map((c) => {
            const replies = comments.filter((r) => r.parent_id === c.id);
            return (
              <li key={c.id} className={styles.item}>
                {renderBody(c, false)}

                {replies.length > 0 && (
                  <ul className={`${styles.list} ${styles.replies}`}>
                    {replies.map((r) => (
                      <li key={r.id} className={`${styles.item} ${styles.replyItem}`}>
                        {renderBody(r, true)}
                      </li>
                    ))}
                  </ul>
                )}

                {replyTo === c.id && (
                  <div className={`${styles.form} ${styles.replyForm}`}>
                    <textarea
                      placeholder={`Reply to ${c.author}`}
                      value={replyText}
                      maxLength={MAX}
                      onChange={(e) => setReplyText(e.target.value)}
                      aria-label={`Reply to ${c.author}`}
                      autoFocus
                    />
                    <div className={styles.formRow}>
                      <span className={styles.count}>{replyText.length} / {MAX}</span>
                      <span className={styles.formButtons}>
                        <button type="button" className={styles.submit} disabled={replying || !replyText.trim()} onClick={() => sendReply(c.id)}>
                          {replying ? 'Posting...' : 'Post reply'}
                        </button>
                        <button type="button" className={styles.linkBtn} onClick={() => setReplyTo(null)}>Cancel</button>
                      </span>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {comments && (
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
          {formError && <p className={styles.error} role="alert">{formError}</p>}
        </form>
      )}
    </section>
  );
}