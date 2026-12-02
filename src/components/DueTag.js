import { describeDue } from '../lib/dueDate';
import styles from '../styles/DueTag.module.css';

// A small label like "Due in 3 days". Shows nothing when the announcement has no due date.
// withDate adds the full date, for example "Due in 3 days (Dec 10, 2026)".
export default function DueTag({ post, withDate = false }) {
  const info = post && post.due_date ? describeDue(post.due_date, post.category) : null;
  if (!info) return null;

  const showDate = withDate && info.tone !== 'past' && !info.label.includes(info.date);
  return (
    <span className={`${styles.tag} ${styles[info.tone]}`} title={info.date}>
      {info.label}{showDate ? ` (${info.date})` : ''}
    </span>
  );
}