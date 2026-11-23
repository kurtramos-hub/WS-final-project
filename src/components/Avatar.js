import styles from '../styles/Avatar.module.css';

function initials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

// Shows the profile picture, or the initials when there is none.
// variant: 'onDark' (header) or 'onLight' (white card).
export default function Avatar({ user, size = 36, variant = 'onDark' }) {
  const box = { width: size, height: size };
  if (user && user.avatar_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={styles.img} style={box} src={user.avatar_url} alt="" />;
  }
  return (
    <span className={`${styles.initials} ${styles[variant]}`} style={{ ...box, fontSize: size * 0.4 }} aria-hidden="true">
      {initials(user && user.name)}
    </span>
  );
}