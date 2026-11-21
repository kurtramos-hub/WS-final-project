import { useEffect, useRef } from 'react';
import Comments from './Comments';
import styles from '../styles/AnnouncementModal.module.css';

function formatWhen(value) {
  const d = new Date(value.replace(' ', 'T') + 'Z');
  return d.toLocaleString(undefined, { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

// Floating window for one announcement. Render it only while an announcement is selected.
// Closes with the X button, the Esc key, or a click on the dark background.
export default function AnnouncementModal({ post, onClose, onCountChange }) {
  const dialogRef = useRef(null);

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
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close announcement">&times;</button>
        </div>

        <div className={styles.body}>
          <p className={styles.content}>{post.content}</p>
          <Comments postId={post.id} onCountChange={onCountChange} />
        </div>
      </div>
    </dialog>
  );
}