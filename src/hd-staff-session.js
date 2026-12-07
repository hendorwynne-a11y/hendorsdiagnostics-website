import { SUPABASE_URL, SUPABASE_ANON_KEY } from './hd-public-config.js';
const KEY = 'hd_staff_session_v1';
let refreshPromise;
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; } };
const save = s => sessionStorage.setItem(KEY, JSON.stringify(s));
async function auth(path, body) {
  const response = await fetch(SUPABASE_URL + '/auth/v1/' + path, {
    method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(response.status >= 500 ? 'Sign-in is temporarily unavailable. Please retry.' : 'Sign-in failed. Check your details.');
  return data;
}
export async function staffToken(required = true) {
  let session = read();
  if (!session?.access_token) {
    if (required) throw new Error('Please use Staff sign-in before opening patient records or using AI.');
    return null;
  }
  if (Number(session.expires_at) * 1000 < Date.now() + 90000) {
    if (!refreshPromise) refreshPromise = auth('token?grant_type=refresh_token', { refresh_token: session.refresh_token }).then(s => { save(s); return s; }).finally(() => { refreshPromise = null; });
    session = await refreshPromise;
  }
  return session.access_token;
}
export async function staffSignIn(email, password) {
  const session = await auth('token?grant_type=password', { email: email.trim(), password });
  const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/hd_my_permissions', {
    method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' }, body: '{}'
  });
  if (!response.ok) throw new Error('An active HD ONE staff account is required.');
  save(session);
  return session.user?.email || email;
}
export async function staffSignOut() {
  const session = read();
  if (session?.access_token) {
    const response = await fetch(SUPABASE_URL + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + session.access_token } });
    if (!response.ok && response.status !== 401 && response.status !== 403) throw new Error('Could not complete sign-out. Please retry.');
  }
  sessionStorage.removeItem(KEY);
}
export const staffEmail = () => read()?.user?.email || '';
