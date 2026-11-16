import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { api } from '../lib/api';

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    api('/auth/me.php').then((res) => {
      if (res.ok) setUser(res.data.user);
      else router.replace('/login');
    });
  }, [router]);

  async function logout() {
    await api('/auth/logout.php', { method: 'POST' });
    router.replace('/login');
  }

  if (!user) return null;

  return (
    <main className="home">
      <div>
        <h1>Welcome, {user.name}</h1>
        <p>You are logged in as {user.role}. The announcement feed comes next.</p>
        <button className="btn" onClick={logout}>Log out</button>
      </div>
    </main>
  );
}