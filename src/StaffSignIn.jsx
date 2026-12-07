import React, { useState } from 'react';
import { staffEmail, staffSignIn, staffSignOut } from './hd-staff-session.js';
export default function StaffSignIn({ onSignedIn, onSignedOut }) {
  const [user, setUser] = useState(staffEmail), [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault(); if (busy) return; setBusy(true); setError('');
    try { setUser(await staffSignIn(email, password)); setPassword(''); onSignedIn?.(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <section className="s-section" aria-label="Staff sign-in" style={{ marginBottom: 12 }}>
    {user ? <div>Signed in: {user} <button type="button" disabled={busy} onClick={async () => { if (!window.confirm('Sign out and clear the report draft shown on this page?')) return; setBusy(true); try { await staffSignOut(); setUser(''); onSignedOut?.(); } catch (e) { setError(e.message); } finally { setBusy(false); } }}>Sign out</button></div>
      : <form onSubmit={submit} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <strong>Staff sign-in</strong><input type="email" aria-label="Staff email" autoComplete="username" placeholder="Staff email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input type="password" aria-label="Password" autoComplete="current-password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
