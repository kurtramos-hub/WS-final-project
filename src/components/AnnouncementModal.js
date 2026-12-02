import { useEffect, useRef } from 'react';
import Comments from './Comments';
import DueTag from './DueTag';
import styles from '../styles/AnnouncementModal.module.css';

function formatWhen(value) {
  const d = new Date(value.replace(' ', 'T') + 'Z');
  return d.toLocaleString(undefined, { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

// Only real web links are shown. Returns the site name (for example "forms.gle") or null.
function linkHost(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.hostname : null;
  } catch {
    return null;
  }
}

// Floating window for one announcement. Render it only while an announcement is selected.
// Closes with the X button, the Esc key, or a click on the dark background.
// role: 'student' or 'admin' (admins can reply to comments).
export default function AnnouncementModal({ post, role = 'student', onClose, onCountChange }) {
  const dialogRef = useRef(null);
  const host = post.link_url ? linkHost(post.link_url) : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement; // the card that was clicked
    if (dialog && !dialog.open) dialog.showModal(); // native modal: traps focus, Esc closes it

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // stop the page behind from scrolling

    return () => {
      document.body.style.overflow = previousOverflow;
      // Do NOT call dialog.close() here: it fires a "close" event, which made the window
      // shut itself right after opening when React Strict Mode runs effects twice in dev.
      // Removing the dialog from the page already closes it.
      if (opener && typeof opener.focus === 'function') opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="announcement-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={styles.panel}>
        <div className={styles.header}>
          <div>
            <span className={`${styles.badge} ${styles[post.category] || ''}`}>{post.category}</span>
            <h2 id="announcement-title" className={styles.title}>{post.title}</h2>
            <p className={styles.meta}>Posted by {post.author} on {formatWhen(post.created_at)}</p>
            {post.due_date && <p style={{ margin: '0.5rem 0 0' }}><DueTag post={post} withDate /></p>}
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close announcement">&times;</button>
        </div>

        <div className={styles.body}>
          <p className={styles.content}>{post.content}</p>

          {post.images && post.images.length > 0 && (
            <ul className={`${styles.gallery} ${post.images.length === 1 ? styles.galleryOne : ''}`}>
              {post.images.map((img, i) => (
                <li key={img.id}>
                  <a
                    href={img.url} target="_blank" rel="noopener noreferrer"
                    aria-label={`Open photo ${i + 1} in a new tab${img.alt ? `: ${img.alt}` : ''}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className={styles.photo} src={img.url} alt={img.alt || `Photo ${i + 1} of this announcement`} />
                  </a>
                </li>
              ))}
            </ul>
          )}

          {host && (
            <p className={styles.linkRow}>
              <a
                className={styles.linkBtn} href={post.link_url} target="_blank" rel="noopener noreferrer"
                aria-label={`Open link to ${host} in a new tab`}
              >
                Open link
              </a>
              <span className={styles.linkHost}>{host}</span>
            </p>
          )}

          <Comments postId={post.id} role={role} onCountChange={onCountChange} />
        </div>
      </div>
    </dialog>
  );
}