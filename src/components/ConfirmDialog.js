import { useEffect, useRef } from 'react';
import styles from '../styles/ConfirmDialog.module.css';

// A small "Are you sure?" window. Render it only while the question is open.
// Closes with Cancel, the Esc key, or a click on the dark background.
export default function ConfirmDialog({
  title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false, busy = false, onConfirm, onCancel,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement; // the button that opened the question
    if (dialog && !dialog.open) dialog.showModal(); // native modal: traps focus, starts on Cancel
    return () => {
      if (opener && typeof opener.focus === 'function') opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }} // Esc key
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onCancel(); }}
    >
      <div className={styles.panel}>
        <h2 id="confirm-title" className={styles.title}>{title}</h2>
        <p id="confirm-message" className={styles.message}>{message}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onCancel} disabled={busy}>{cancelLabel}</button>
          <button
            type="button"
            className={`${styles.confirm} ${danger ? styles.danger : ''}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}