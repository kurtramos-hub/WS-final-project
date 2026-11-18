import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AuthShell from '../components/AuthShell';
import { api } from '../lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '', role: 'student',
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password))
      e.password = 'Use at least 8 characters with a letter and a number.';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match.';
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    const clientErrors = validate();
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setLoading(true);
    setMessage('');
    const res = await api('/auth/register.php', { method: 'POST', body: form });
    setLoading(false);

    if (!res.ok) {
      setErrors(res.data.fields || {}); // errors sent back by PHP
      setMessage(res.data.error || 'Sign up failed.');
      return;
    }
    // The account is created and logged in. Send each role to its own page.
    router.push(res.data.user.role === 'admin' ? '/admin' : '/');
  }

  const field = (name, label, type = 'text', autoComplete) => (
    <div className={`field ${errors[name] ? 'invalid' : ''}`}>
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} autoComplete={autoComplete} value={form[name]} onChange={update} />
      {errors[name] && <p className="field-error">{errors[name]}</p>}
    </div>
  );

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join Class Bulletin as a student or an admin."
      footer={<>Already have an account? <Link href="/login">Log in</Link></>}
    >
      <form onSubmit={handleSubmit} noValidate>
        {message && <div className="alert error" role="alert">{message}</div>}

        <div className={`field ${errors.role ? 'invalid' : ''}`}>
          <label htmlFor="role">Register as</label>
          <select
            id="role"
            name="role"
            value={form.role}
            onChange={update}
            style={{ width: '100%', padding: '.7rem .8rem', font: 'inherit', color: 'inherit', background: '#fff', border: '1.5px solid var(--line)', borderRadius: 6 }}
          >
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>
          {errors.role && <p className="field-error">{errors.role}</p>}
        </div>

        {field('name', 'Full name', 'text', 'name')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', 'password', 'new-password')}
        {field('confirmPassword', 'Confirm password', 'password', 'new-password')}
        <button className="btn" type="submit" disabled={loading}>{loading ? 'Creating account...' : 'Sign up'}</button>
      </form>
    </AuthShell>
  );
}