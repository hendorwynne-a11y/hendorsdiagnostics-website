import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../src/hd-public-config.js';
export async function requireStaff(req) {
  const authorization = String(req.headers.authorization || '');
  if (!/^Bearer\s+\S+$/i.test(authorization)) return { status: 401, error: 'Staff sign-in required.' };
  const headers = { apikey: process.env.SUPABASE_ANON_KEY || SUPABASE_ANON_KEY, Authorization: authorization, 'Content-Type': 'application/json' };
  const base = process.env.SUPABASE_URL || SUPABASE_URL;
  try {
    const userResponse = await fetch(base + '/auth/v1/user', { headers, signal: AbortSignal.timeout(10000) });
    if (!userResponse.ok) return { status: userResponse.status >= 500 ? 503 : 401, error: 'Staff sign-in could not be verified.' };
    const user = await userResponse.json();
    if (!user.id) return { status: 401, error: 'Staff sign-in required.' };
    const permissions = await fetch(base + '/rest/v1/rpc/hd_my_permissions', { method: 'POST', headers, body: '{}', signal: AbortSignal.timeout(10000) });
    if (!permissions.ok) return { status: permissions.status >= 500 ? 503 : 403, error: 'Active staff access required.' };
    return { userId: user.id };
  } catch { return { status: 503, error: 'Staff verification is temporarily unavailable.' }; }
}
