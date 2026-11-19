import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { api } from '../lib/api';

// Landing point after login: send each role to its own side.
export default function Home() {
  const router = useRouter();

  useEffect(() => {
    api('/auth/me.php').then((res) => {
      if (!res.ok) router.replace('/login');
      else router.replace(res.data.user.role === 'admin' ? '/admin' : '/student');
    });
  }, [router]);

  return null;
}