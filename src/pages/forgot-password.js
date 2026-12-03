import { useState } from 'react';
import Link from 'next/link';
import AuthShell from '../components/AuthShell';
import { api } from '../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');

    setLoading(true);
    const res = await api('/auth/forgot.php', { method: 'POST', body: { email: email.trim() } });
    setLoading(false);

    if (res.ok) setSent(true);
    else {
      setError((res.data.fields && res.data.fields.email) || '');
      setMessage(res.data.error || 'Could not send the link. Please try again.');
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email and we will send you a link to choose a new one."
      footer={<>Remembered it? <Link href="/login">Back to log in</Link></>}
    >
      {sent ? (
        <div className="alert success" role="status">
          If that email is registered, a reset link has been sent. The link works for 30 minutes.
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {message && <div className="alert error" role="alert">{message}</div>}

          <div className={`field ${error ? 'invalid' : ''}`}>
            <label htmlFor="email">Email</label>
            <input
              id="email" name="email" type="email" autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)}
            />
            {error && <p className="field-error">{error}</p>}
          </div>

          <button className="btn" type="submit" disabled={loading}>{loading ? 'Sending...' : 'Send reset link'}</button>
        </form>
      )}
    </AuthShell>
  );
}