const configuredApiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function apiUrl(path = '/api/carnival/v1') {
  return `${configuredApiBase}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function readApiJson<T = any>(response: Response): Promise<T> {
  const body = await response.text();
  if (!body.trim()) {
    throw new Error(response.ok
      ? 'The API returned an empty response. Check that the Carnival API is running and configured.'
      : `The API returned an empty error response (HTTP ${response.status}).`);
  }
  try {
    return JSON.parse(body) as T;
  } catch {
    throw new Error(`The API returned an unreadable response (HTTP ${response.status}). Check the API address and server logs.`);
  }
}

function token() {
  if (typeof window === 'undefined') return '';
  const local = window.localStorage.getItem('jsc_dev_token');
  if (local) return local;
  const cookie = document.cookie.split(';').map(value => value.trim()).find(value => value.startsWith('ss_token='));
  return cookie?.slice('ss_token='.length) || '';
}

export async function apiFetch(path = '/api/carnival/v1', init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const bearer = token();
  if (bearer) headers.set('Authorization', `Bearer ${bearer}`);
  try {
    const response = await fetch(apiUrl(path), { ...init, headers, credentials: 'include' });
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) return response;
    const body = await response.text();
    const message = body.trim() ? `API returned a non-JSON response (${response.status}).` : 'The carnival API is not running. Start it with npm run api.';
    return new Response(JSON.stringify({ error: message }), { status: response.status || 503, headers: { 'Content-Type': 'application/json' } });
  } catch {
    return new Response(JSON.stringify({ error: 'The carnival API is not running. Start it with npm run api.' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
}

export function saveDevToken(value: string) {
  if (typeof window !== 'undefined') window.localStorage.setItem('jsc_dev_token', value);
}

export function clearDevToken() {
  if (typeof window !== 'undefined') window.localStorage.removeItem('jsc_dev_token');
}
