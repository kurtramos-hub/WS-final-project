import { useState } from 'react';
import Link from 'next/link';
import styles from '../styles/Admin.module.css';

export const CATEGORIES = ['Academic', 'Events', 'Deadlines', 'Urgent', 'General'];

// Shared by the "new" and "edit" pages. onSubmit(values) must return the api() result.
export default function AnnouncementForm({ initial, submitLabel, onSubmit }) {
  const [form, setForm] = useState(initial || { title: '', category: 'General', content: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function validate() {
    const e = {};
    const title = form.title.trim();
    const content = form.content.trim();
    if (title.length < 3 || title.length > 200) e.title = 'Title must be 3 to 200 characters.';
    if (content.length < 5 || content.length > 5000) e.content = 'Content must be 5 to 5000 characters.';
    if (!CATEGORIES.includes(form.category)) e.category = 'Choose a valid category.';
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    const clientErrors = validate();
    setErrors(clientErrors);
    setMessage('');
    if (Object.keys(clientErrors).length) return;

    setSaving(true);
    const res = await onSubmit({ ...form, title: form.title.trim(), content: form.content.trim() });
    setSaving(false);

    if (res && !res.ok) {
      setErrors(res.data.fields || {});
      setMessage(res.data.error || 'Could not save. Please try again.');
    }
  }

  return (
    <form className={styles.card} onSubmit={handleSubmit} noValidate>
      {message && <div className={styles.alert} role="alert">{message}</div>}

      <div className={`${styles.field} ${errors.title ? styles.invalid : ''}`}>
        <label htmlFor="title">Title</label>
        <input id="title" name="title" type="text" maxLength={200} value={form.title} onChange={update} />
        {errors.title && <p className={styles.fieldError}>{errors.title}</p>}
      </div>

      <div className={`${styles.field} ${errors.category ? styles.invalid : ''}`}>
        <label htmlFor="category">Category</label>
        <select id="category" name="category" value={form.category} onChange={update}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        {errors.category && <p className={styles.fieldError}>{errors.category}</p>}
      </div>

      <div className={`${styles.field} ${errors.content ? styles.invalid : ''}`}>
        <label htmlFor="content">Announcement</label>
        <textarea id="content" name="content" maxLength={5000} value={form.content} onChange={update} />
        <p className={styles.hint}>{form.content.length} / 5000</p>
        {errors.content && <p className={styles.fieldError}>{errors.content}</p>}
      </div>

      <div className={styles.formActions}>
        <button className={styles.primary} type="submit" disabled={saving}>{saving ? 'Saving...' : submitLabel}</button>
        <Link href="/admin" className={styles.secondary}>Cancel</Link>
      </div>
    </form>
  );
}