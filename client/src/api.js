const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

// Small wrapper around fetch. Throws an Error with the server's message.
// The login token lives in an httpOnly cookie that the browser sends by itself.
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: 'include', // send and receive the login cookie
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Is it running?');
  }
  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || 'Something went wrong.');
    error.status = res.status;
    throw error;
  }
  return data;
}
