const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost/project/class-bulletin-api';

export async function api(path, { method = 'GET', body } = {}) {
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      credentials: 'include', // sends the PHP session cookie
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { error: 'Cannot reach the server. Check that XAMPP Apache is running.' },
    };
  }
}