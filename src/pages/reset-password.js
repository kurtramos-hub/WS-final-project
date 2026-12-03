import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AuthShell from '../components/AuthShell';
import PasswordInput from '../components/PasswordInput';
import { api } from '../lib/api';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [state, setState] = useState('checking'); // checking | invalid | form | done
  const [form, setForm] = useState({ next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const token = typeof router.query.token === 'string' ? router.query.token : '';

  // Is the link still good?
  useEffect(() => {
    if (!router.isReady) return;
    if (!token) { setState('invalid'); return; }
    api(`/auth/reset_check.php?token=${encodeURIComponent(token)}`).then((res) => {
      setState(res.ok && res.data.valid ? 'form' : 'invalid');
    });
  }, [router.isReady, token]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const next = {};
    if (form.next.length < 8 || !/[A-Za-z]/.test(form.next) || !/\d/.test(form.next)) {
      next.new_password = 'Use at least 8 characters with a letter and a number.';
    }
    if (form.next !== form.confirm) next.confirm_password = 'Passwords do not match.';
    setErrors(next);
    setMessage('');
    if (Object.keys(next).length) return;

    setLoading(true);
    const res = await api('/auth/reset.php', {
      method: 'POST',
      body: { token, new_password: form.next, confirm_password: form.confirm },
    });
    setLoading(false);

    if (res.ok) {
      setState('done');
    } else if (res.status === 400) {
      setState('invalid');
    } else {
      setErrors(res.data.fields || {});
      setMessage(res.data.error || 'Could not change your password.');
    }
  }

  const linkButton = { display: 'block', textAlign: 'center', textDecoration: 'none' };

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Pick a password you have not used before."
      footer={<>Remembered it? <Link href="/login">Back to log in</Link></>}
    >
      {state === 'checking' && <p>Checking your link...</p>}

      {state === 'invalid' && (
        <>
          <div className="alert error" role="alert">
            This reset link is not valid or has expired. Please ask for a new one.
          </div>
          <Link href="/forgot-password" className="btn" style={linkButton}>Ask for a new link</Link>
        </>
      )}

      {state === 'done' && (
        <>
          <div className="alert success" role="status">Your password was changed. You can log in now.</div>
          <Link href="/login" className="btn" style={linkButton}>Log in</Link>
        </>
      )}

      {state === 'form' && (
        <form onSubmit={handleSubmit} noValidate>
          {message && <div className="alert error" role="alert">{message}</div>}

          <div className={`field ${errors.new_password ? 'invalid' : ''}`}>
            <label htmlFor="next">New password</label>
            <PasswordInput id="next" name="next" autoComplete="new-password" value={form.next} onChange={update} />
            {errors.new_password && <p className="field-error">{errors.new_password}</p>}
          </div>

          <div className={`field ${errors.confirm_password ? 'invalid' : ''}`}>
            <label htmlFor="confirm">Confirm new password</label>
            <PasswordInput id="confirm" name="confirm" autoComplete="new-password" value={form.confirm} onChange={update} />
            {errors.confirm_password && <p className="field-error">{errors.confirm_password}</p>}
          </div>

          <button className="btn" type="submit" disabled={loading}>{loading ? 'Saving...' : 'Change password'}</button>
        </form>
      )}
    </AuthShell>
  );
}