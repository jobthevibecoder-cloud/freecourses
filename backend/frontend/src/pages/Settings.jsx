import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Settings() {
  const { user, me, refreshMe } = useAuth();
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (me && !f) setF({ username: me.profile.username, bio: me.profile.bio, isPublic: me.profile.isPublic });
  }, [me, f]);

  if (user === undefined) return null;
  if (user === null) return <Navigate to="/auth/sign-in" replace />;
  if (!f) return <p className="mute">Loading…</p>;

  const submit = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      await api.patch('/me', f);
      setMsg('Saved ✓');
      refreshMe();
    } catch (e2) { setErr(e2.message); }
  };

  return (
    <form className="auth" onSubmit={submit}>
      <h1>Profile settings</h1>
      <label>Username<input className="field" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} minLength={3} maxLength={24} required /></label>
      <label>Bio<input className="field" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} maxLength={160} placeholder="What are you learning?" /></label>
      <label className="check">
        <input type="checkbox" checked={f.isPublic} onChange={(e) => setF({ ...f, isPublic: e.target.checked })} />
        Show me on leaderboards and my public profile
      </label>
      {err && <p className="err" role="alert">{err}</p>}
      {msg && <p role="status">{msg}</p>}
      <button className="btn">Save</button>
      <p className="mute">Email and password live in <Link to="/account/settings">account settings</Link>.</p>
    </form>
  );
}