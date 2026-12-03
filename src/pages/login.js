import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AuthShell from '../components/AuthShell';
import PasswordInput from '../components/PasswordInput';
import { api } from '../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('registered')) {
      sessionStorage.removeItem('registered');
      setMessage({ type: 'success', text: 'Account created. Log in to continue.' });
    }
  }, []);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const next = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Enter your password.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    setMessage({ type: '', text: '' });
    const res = await api('/auth/login.php', { method: 'POST', body: form });
    setLoading(false);

    if (!res.ok) {
      setMessage({ type: 'error', text: res.data.error || 'Login failed.' });
      return;
    }
    router.push(res.data.user.role === 'admin' ? '/admin' : '/');
  }

  return (
    <AuthShell
      title="Log in"
      subtitle="See the latest announcements from your department."
      footer={<>New here? <Link href="/register">Create an account</Link></>}
    >
      <form onSubmit={handleSubmit} noValidate>
        {message.text && <div className={`alert ${message.type}`} role="alert">{message.text}</div>}

        <div className={`field ${errors.email ? 'invalid' : ''}`}>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={update} />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>

        <div className={`field ${errors.password ? 'invalid' : ''}`}>
          <label htmlFor="password">Password</label>
          <PasswordInput id="password" name="password" autoComplete="current-password" value={form.password} onChange={update} />
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>

        <p style={{ margin: '-0.4rem 0 1.1rem', textAlign: 'right', fontSize: '0.9rem' }}>
          <Link href="/forgot-password" style={{ color: 'var(--board)', fontWeight: 600 }}>Forgot password?</Link>
        </p>

        <button className="btn" type="submit" disabled={loading}>{loading ? 'Logging in...' : 'Log in'}</button>
      </form>
    </AuthShell>
  );
}