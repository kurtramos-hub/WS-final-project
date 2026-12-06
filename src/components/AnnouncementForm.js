import { useRef, useState } from 'react';
import Link from 'next/link';
import styles from '../styles/Admin.module.css';
import extra from '../styles/AnnouncementFormExtras.module.css';
import { todayKey } from '../lib/dueDate';

export const CATEGORIES = ['Academic', 'Events', 'Deadlines', 'Urgent', 'General'];

const MAX_PHOTOS = 3;
const MAX_PHOTO_MB = 5;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Shrinks a chosen photo (longest side 1280 px) so the upload stays small. Returns a JPEG data URL.
function shrinkImage(file, maxSide = 1280) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`${file.name} could not be read as an image.`));
    };
    img.src = url;
  });
}

// Shared by the "new" and "edit" pages. onSubmit(values) must return the api() result.
// initial can have: title, category, content, link_url and images (the photos already saved).
export default function AnnouncementForm({ initial, submitLabel, onSubmit }) {
  const { images: savedImages = [], ...savedFields } = initial || {};
  const today = todayKey();                           // for example 2026-12-06
  const savedDue = (initial && initial.due_date) || ''; // a date that was already saved may stay

  const [form, setForm] = useState({ title: '', category: 'General', content: '', link_url: '', due_date: '', ...savedFields });
  // Photos: old ones have an id and a url, new ones have the picture data.
  const [photos, setPhotos] = useState(
    savedImages.map((img) => ({ key: `old-${img.id}`, id: img.id, src: img.url, alt: img.alt || '' }))
  );
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const counter = useRef(0);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function validate() {
    const e = {};
    const title = form.title.trim();
    const content = form.content.trim();
    const link = (form.link_url || '').trim();
    if (title.length < 3 || title.length > 200) e.title = 'Title must be 3 to 200 characters.';
    if (content.length < 5 || content.length > 5000) e.content = 'Content must be 5 to 5000 characters.';
    if (!CATEGORIES.includes(form.category)) e.category = 'Choose a valid category.';
    if (form.due_date && !/^\d{4}-\d{2}-\d{2}$/.test(form.due_date)) {
      e.due_date = 'Choose a valid date.';
    } else if (form.due_date && form.due_date < today && form.due_date !== savedDue) {
      e.due_date = 'The due date cannot be in the past. Choose today or a later date.';
    }
    if (link && (!/^https?:\/\/\S+\.\S+$/i.test(link) || link.length > 500)) {
      e.link_url = 'Enter a full link that starts with http:// or https://.';
    }
    return e;
  }

  async function handleFiles(ev) {
    const files = Array.from(ev.target.files || []);
    ev.target.value = ''; // lets you pick the same file again later
    if (files.length === 0) return;

    const room = MAX_PHOTOS - photos.length;
    let problem = '';
    const picked = files.slice(0, Math.max(room, 0));
    if (files.length > room) problem = `You can add up to ${MAX_PHOTOS} photos.`;

    setBusy(true);
    const added = [];
    for (const file of picked) {
      if (!PHOTO_TYPES.includes(file.type)) {
        problem = `${file.name} is not a JPG, PNG, or WebP photo.`;
      } else if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
        problem = `${file.name} is bigger than ${MAX_PHOTO_MB} MB.`;
      } else {
        try {
          const data = await shrinkImage(file);
          counter.current += 1;
          added.push({ key: `new-${counter.current}`, data, src: data, alt: '' });
        } catch (err) {
          problem = err.message;
        }
      }
    }
    setBusy(false);
    if (added.length) setPhotos((list) => [...list, ...added]);
    setErrors((cur) => ({ ...cur, images: problem }));
  }

  const setAlt = (key, alt) => setPhotos((list) => list.map((p) => (p.key === key ? { ...p, alt } : p)));
  const removePhoto = (key) => {
    setPhotos((list) => list.filter((p) => p.key !== key));
    setErrors((cur) => ({ ...cur, images: '' }));
  };

  async function handleSubmit(ev) {
    ev.preventDefault();
    const clientErrors = validate();
    setErrors(clientErrors);
    setMessage('');
    if (Object.keys(clientErrors).length) return;

    setSaving(true);
    const res = await onSubmit({
      ...form,
      title: form.title.trim(),
      content: form.content.trim(),
      link_url: (form.link_url || '').trim(),
      due_date: form.due_date || '',
      images: photos.filter((p) => !p.id).map((p) => ({ data: p.data, alt: p.alt.trim() })),
      keep_images: photos.filter((p) => p.id).map((p) => ({ id: p.id, alt: p.alt.trim() })),
    });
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

      <div className={`${styles.field} ${errors.due_date ? styles.invalid : ''}`}>
        <label htmlFor="due_date">Due date or event date (optional)</label>
        <input id="due_date" name="due_date" type="date" min={today} value={form.due_date || ''} onChange={update} />
        <p className={styles.hint}>
          Students will see a reminder such as &quot;Due in 3 days&quot;. Today or a later date only. If there is a time, write it in the announcement.
        </p>
        {form.due_date && (
          <button type="button" className={styles.secondary} onClick={() => setForm({ ...form, due_date: '' })}>
            Clear date
          </button>
        )}
        {errors.due_date && <p className={styles.fieldError}>{errors.due_date}</p>}
      </div>

      <div className={`${styles.field} ${errors.content ? styles.invalid : ''}`}>
        <label htmlFor="content">Announcement</label>
        <textarea id="content" name="content" maxLength={5000} value={form.content} onChange={update} />
        <p className={styles.hint}>{form.content.length} / 5000</p>
        {errors.content && <p className={styles.fieldError}>{errors.content}</p>}
      </div>

      <div className={`${styles.field} ${errors.link_url ? styles.invalid : ''}`}>
        <label htmlFor="link_url">Link (optional)</label>
        <input
          id="link_url" name="link_url" type="url" maxLength={500} placeholder="https://"
          value={form.link_url || ''} onChange={update}
        />
        <p className={styles.hint}>Students will see an &quot;Open link&quot; button. Use a full address that starts with http:// or https://.</p>
        {errors.link_url && <p className={styles.fieldError}>{errors.link_url}</p>}
      </div>

      <div className={`${styles.field} ${errors.images ? styles.invalid : ''}`} role="group" aria-labelledby="photos-label">
        <span id="photos-label" className={extra.groupLabel}>Photos (optional)</span>
        <p className={styles.hint}>
          Up to {MAX_PHOTOS} photos (JPG, PNG, or WebP, {MAX_PHOTO_MB} MB each). Add a short description of each photo,
          so everyone can understand it, including people who use a screen reader.
        </p>

        {photos.length > 0 && (
          <ul className={extra.list}>
            {photos.map((p, i) => (
              <li key={p.key} className={extra.item}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={extra.thumb} src={p.src} alt="" />
                <div className={extra.itemBody}>
                  <label htmlFor={`alt-${p.key}`} className={extra.altLabel}>Photo {i + 1} description</label>
                  <input
                    id={`alt-${p.key}`} type="text" maxLength={200} value={p.alt}
                    placeholder="Example: Exam schedule for the week"
                    onChange={(e) => setAlt(p.key, e.target.value)}
                  />
                  <button type="button" className={styles.secondary} onClick={() => removePhoto(p.key)}>
                    Remove photo {i + 1}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {photos.length < MAX_PHOTOS && (
          <div>
            <input
              ref={fileRef} className={extra.fileInput} type="file" multiple
              accept="image/jpeg,image/png,image/webp" onChange={handleFiles} aria-label="Choose photos"
            />
            <button
              type="button" className={styles.secondary} disabled={busy}
              onClick={() => fileRef.current && fileRef.current.click()}
            >
              {busy ? 'Preparing...' : photos.length ? 'Add another photo' : 'Add photos'}
            </button>
            <span className={extra.count}>{photos.length} / {MAX_PHOTOS}</span>
          </div>
        )}
        {errors.images && <p className={styles.fieldError}>{errors.images}</p>}
      </div>

      <div className={styles.formActions}>
        <button className={styles.primary} type="submit" disabled={saving || busy}>{saving ? 'Saving...' : submitLabel}</button>
        <Link href="/admin" className={styles.secondary}>Cancel</Link>
      </div>
    </form>
  );
}