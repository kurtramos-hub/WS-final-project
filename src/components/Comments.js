import { useEffect, useState } from 'react';
import { api } from '../lib/api';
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
        setComments(res.data.comments);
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
    setDeleting(true);
    setError('');
    const res = await api('/comments/delete.php', { method: 'DELETE', body: { id } });
    setDeleting(false);
    setConfirmId(null);
    // Replies under a deleted comment are removed too.
    if (res.ok) commit(comments.filter((c) => c.id !== id && c.parent_id !== id));
    else setError(res.data.error || 'Could not delete the comment.');
  }

  function renderComment(c, isReply) {
    return (
      <div key={c.id} className={`${styles.comment} ${isReply ? styles.replyItem : ''}`}>
        <div className={styles.commentHead}>
          <span className={styles.commentAuthor}>{c.mine ? `${c.author} (you)` : c.author}</span>
          {c.role === 'admin' && <span className={styles.adminTag}>Admin</span>}
          <span className={styles.muted}>{formatWhen(c.created_at)}</span>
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
            <div className={styles.commentActions}>
              {confirmId === c.id ? (
                <>
                  <button className={styles.danger} disabled={deleting} onClick={() => handleDelete(c.id)}>
                    {deleting ? 'Deleting...' : 'Confirm delete'}
                  </button>
                  <button className={styles.secondary} onClick={() => setConfirmId(null)}>Cancel</button>
                </>
              ) : (
                <>
                  {isAdmin && !isReply && replyTo !== c.id && (
                    <button
                      className={styles.secondary}
                      onClick={() => { setReplyTo(c.id); setReplyText(''); setEditId(null); }}
                    >
                      Reply
                    </button>
                  )}
                  {c.mine && (
                    <>
                      <button className={styles.secondary} onClick={() => startEdit(c)}>Edit</button>
                      <button className={styles.secondary} onClick={() => setConfirmId(c.id)}>Delete</button>
                    </>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    );
  }

  const top = comments ? comments.filter((c) => !c.parent_id) : [];

  return (
    <section className={styles.comments} aria-label="Comments">
      <h3 className={styles.commentsTitle}>
        {comments ? `${comments.length} ${comments.length === 1 ? 'comment' : 'comments'}` : 'Comments'}
      </h3>

      {error && <div className={styles.alert} role="alert">{error}</div>}
      {!comments && !error && <div className={styles.loading}>Loading comments...</div>}

      {comments && top.length === 0 && (
        <p className={styles.muted}>No comments yet. Be the first to reply.</p>
      )}

      {top.map((c) => {
        const replies = comments.filter((r) => r.parent_id === c.id);
        return (
          <div key={c.id}>
            {renderComment(c, false)}

            {replies.length > 0 && (
              <div className={styles.replies}>
                {replies.map((r) => renderComment(r, true))}
              </div>
            )}

            {replyTo === c.id && (
              <div className={`${styles.replies} ${styles.replyForm}`}>
                <textarea
                  className={styles.textarea}
                  placeholder={`Reply to ${c.author}`}
                  value={replyText}
                  maxLength={MAX}
                  onChange={(e) => setReplyText(e.target.value)}
                  aria-label={`Reply to ${c.author}`}
                  autoFocus
                />
                <div className={styles.commentActions}>
                  <button className={styles.primary} disabled={replying || !replyText.trim()} onClick={() => sendReply(c.id)}>
                    {replying ? 'Posting...' : 'Post reply'}
                  </button>
                  <button className={styles.secondary} onClick={() => setReplyTo(null)}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        );
      })}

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
    </section>
  );
}