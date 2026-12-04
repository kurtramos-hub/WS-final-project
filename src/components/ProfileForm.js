import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { getCurrentUser } from '../lib/currentUser';
import Avatar from './Avatar';
import PasswordInput from './PasswordInput';
import styles from '../styles/Profile.module.css';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_MB = 5;

// Tells the header (in AdminLayout and StudentLayout) to refresh the name and picture.
function announceChange() {
  window.dispatchEvent(new Event('profile-updated'));
}

// Crops the chosen photo to a square and shrinks it, so the upload stays small.
function prepareImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const size = Math.min(400, side);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file could not be read as an image.'));
    };
    img.src = url;
  });
}

function Field({ id, label, type = 'text', value, onChange, error, hint, autoComplete, maxLength }) {
  const common = {
    id,
    value,
    onChange,
    maxLength,
    autoComplete,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  };
  return (
    <div className={`${styles.field} ${error ? styles.invalid : ''}`}>
      <label htmlFor={id}>{label}</label>
      {type === 'password' ? <PasswordInput {...common} /> : <input type={type} {...common} />}
      {hint && !error && <p className={styles.hint}>{hint}</p>}
      {error && <p id={`${id}-error`} className={styles.fieldError}>{error}</p>}
    </div>
  );
}

// The profile page body. Used by the admin and the student profile pages.
export default function ProfileForm() {
  const fileRef = useRef(null);
  const known = getCurrentUser(); // already loaded by the header, so the page can show at once
  const [user, setUser] = useState(known);
  const [loadError, setLoadError] = useState('');

  // Photo
  const [photoMsg, setPhotoMsg] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [uploading, setUploading] = useState(false);

  // Name and email
  const [details, setDetails] = useState({ name: known ? known.name : '', email: known ? known.email : '', current: '' });
  const [detailsErrors, setDetailsErrors] = useState({});
  const [detailsMsg, setDetailsMsg] = useState('');
  const [detailsError, setDetailsError] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);

  // Password
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (known) return; // nothing to wait for
    api('/auth/me.php').then((res) => {
      if (res.ok) {
        setUser(res.data.user);
        setDetails({ name: res.data.user.name, email: res.data.user.email, current: '' });
      } else setLoadError(res.data.error || 'Could not load your profile.');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Photo ----------
  async function handlePhoto(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = ''; // lets you pick the same file again later
    if (!file) return;
    setPhotoMsg('');
    setPhotoError('');

    if (!PHOTO_TYPES.includes(file.type)) {
      setPhotoError('Use a JPG, PNG, or WebP photo.');
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setPhotoError(`The photo must be ${MAX_PHOTO_MB} MB or smaller.`);
      return;
    }

    setUploading(true);
    try {
      const image = await prepareImage(file);
      const res = await api('/profile/avatar.php', { method: 'POST', body: { image } });
      if (res.ok) {
        setUser((u) => ({ ...u, avatar_url: res.data.avatar_url }));
        setPhotoMsg('Photo updated.');
        announceChange();
      } else setPhotoError(res.data.error || 'Could not upload the photo.');
    } catch (err) {
      setPhotoError(err.message);
    }
    setUploading(false);
  }

  async function removePhoto() {
    setPhotoMsg('');
    setPhotoError('');
    setUploading(true);
    const res = await api('/profile/avatar.php', { method: 'DELETE' });
    setUploading(false);
    if (res.ok) {
      setUser((u) => ({ ...u, avatar_url: null }));
      setPhotoMsg('Photo removed.');
      announceChange();
    } else setPhotoError(res.data.error || 'Could not remove the photo.');
  }

  // ---------- Name and email ----------
  const emailChanged = user && details.email.trim().toLowerCase() !== user.email.toLowerCase();

  async function saveDetails(e) {
    e.preventDefault();
    setDetailsMsg('');
    setDetailsError('');

    const name = details.name.trim();
    const email = details.email.trim();
    const errs = {};
    if (name.length < 2 || name.length > 100) errs.name = 'Enter your full name (2 to 100 characters).';
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 150) errs.email = 'Enter a valid email address.';
    if (emailChanged && !details.current) errs.current_password = 'Enter your current password to change your email.';
    setDetailsErrors(errs);
    if (Object.keys(errs).length) return;

    setSavingDetails(true);
    const res = await api('/profile/update.php', {
      method: 'PUT',
      body: { name, email, current_password: details.current },
    });
    setSavingDetails(false);

    if (res.ok) {
      setUser(res.data.user);
      setDetails({ name: res.data.user.name, email: res.data.user.email, current: '' });
      setDetailsMsg('Profile updated.');
      announceChange();
    } else {
      setDetailsErrors(res.data.fields || {});
      setDetailsError(res.data.error || 'Could not save your changes.');
    }
  }

  // ---------- Password ----------
  async function savePassword(e) {
    e.preventDefault();
    setPwMsg('');
    setPwError('');

    const errs = {};
    if (!pw.current) errs.current_password = 'Enter your current password.';
    if (pw.next.length < 8 || !/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next)) {
      errs.new_password = 'Use at least 8 characters with a letter and a number.';
    }
    if (pw.next !== pw.confirm) errs.confirm_password = 'Passwords do not match.';
    setPwErrors(errs);
    if (Object.keys(errs).length) return;

    setSavingPw(true);
    const res = await api('/profile/password.php', {
      method: 'PUT',
      body: { current_password: pw.current, new_password: pw.next, confirm_password: pw.confirm },
    });
    setSavingPw(false);

    if (res.ok) {
      setPw({ current: '', next: '', confirm: '' });
      setPwMsg('Password changed.');
    } else {
      setPwErrors(res.data.fields || {});
      setPwError(res.data.error || 'Could not change your password.');
    }
  }

  if (loadError) return <div className={styles.alert} role="alert">{loadError}</div>;
  if (!user) return <div className={styles.loading}>Loading your profile...</div>;

  return (
    <div className={styles.profile}>
      <div className={styles.head}>
        <h1>Profile</h1>
        <p>Manage your photo, name, email, and password.</p>
      </div>

      {/* Photo */}
      <section className={styles.card} aria-labelledby="photo-title">
        <h2 id="photo-title">Profile photo</h2>
        <p className={styles.cardNote}>JPG, PNG, or WebP, up to {MAX_PHOTO_MB} MB. It is cropped to a square.</p>
        {photoMsg && <div className={styles.notice} role="status">{photoMsg}</div>}
        {photoError && <div className={styles.alert} role="alert">{photoError}</div>}
        <div className={styles.photoRow}>
          <Avatar user={user} size={96} variant="onLight" />
          <div className={styles.photoActions}>
            <div className={styles.buttonRow}>
              <button type="button" className={styles.primary} disabled={uploading} onClick={() => fileRef.current && fileRef.current.click()}>
                {uploading ? 'Please wait...' : user.avatar_url ? 'Change photo' : 'Upload photo'}
              </button>
              {user.avatar_url && (
                <button type="button" className={styles.danger} disabled={uploading} onClick={removePhoto}>Remove</button>
              )}
            </div>
            <input
              ref={fileRef}
              className={styles.hidden}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhoto}
              aria-label="Choose a profile photo"
            />
          </div>
        </div>
      </section>

      {/* Name and email */}
      <form className={styles.card} onSubmit={saveDetails} noValidate aria-labelledby="details-title">
        <h2 id="details-title">Name and email</h2>
        <p className={styles.cardNote}>Your name appears on your announcements and comments.</p>
        {detailsMsg && <div className={styles.notice} role="status">{detailsMsg}</div>}
        {detailsError && <div className={styles.alert} role="alert">{detailsError}</div>}

        <Field
          id="profile-name" label="Full name" value={details.name} maxLength={100} autoComplete="name"
          onChange={(e) => setDetails({ ...details, name: e.target.value })} error={detailsErrors.name}
        />
        <Field
          id="profile-email" label="Email" type="email" value={details.email} maxLength={150} autoComplete="email"
          onChange={(e) => setDetails({ ...details, email: e.target.value })} error={detailsErrors.email}
        />
        {emailChanged && (
          <Field
            id="profile-email-password" label="Current password" type="password" value={details.current}
            autoComplete="current-password" hint="Needed to change your email."
            onChange={(e) => setDetails({ ...details, current: e.target.value })} error={detailsErrors.current_password}
          />
        )}
        <button type="submit" className={styles.primary} disabled={savingDetails}>
          {savingDetails ? 'Saving...' : 'Save changes'}
        </button>
      </form>

      {/* Password */}
      <form className={styles.card} onSubmit={savePassword} noValidate aria-labelledby="password-title">
        <h2 id="password-title">Change password</h2>
        <p className={styles.cardNote}>Use at least 8 characters with a letter and a number.</p>
        {pwMsg && <div className={styles.notice} role="status">{pwMsg}</div>}
        {pwError && <div className={styles.alert} role="alert">{pwError}</div>}

        <Field
          id="profile-current-password" label="Current password" type="password" value={pw.current}
          autoComplete="current-password"
          onChange={(e) => setPw({ ...pw, current: e.target.value })} error={pwErrors.current_password}
        />
        <Field
          id="profile-new-password" label="New password" type="password" value={pw.next}
          autoComplete="new-password"
          onChange={(e) => setPw({ ...pw, next: e.target.value })} error={pwErrors.new_password}
        />
        <Field
          id="profile-confirm-password" label="Confirm new password" type="password" value={pw.confirm}
          autoComplete="new-password"
          onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={pwErrors.confirm_password}
        />
        <button type="submit" className={styles.primary} disabled={savingPw}>
          {savingPw ? 'Saving...' : 'Change password'}
        </button>
      </form>
    </div>
  );
}