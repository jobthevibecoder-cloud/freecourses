import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useLearner } from '../learner.jsx';
import { deviceId, restoreDevice } from '../device.js';

export default function Settings() {
  const { me, refreshMe } = useLearner();
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const [restore, setRestore] = useState('');
  const [rErr, setRErr] = useState('');

  useEffect(() => {
    if (me && !f) setF({ username: me.profile.username, displayName: me.profile.displayName, bio: me.profile.bio, isPublic: me.profile.isPublic });
  }, [me, f]);

  if (!f) return <p>Finding your student card…</p>;

  const save = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      await api.patch('/me', f);
      setMsg('Changes saved.');
      refreshMe();
    } catch (e2) { setErr(e2.message); }
  };

  const copy = () => navigator.clipboard?.writeText(deviceId()).then(() => setCopied(true)).catch(() => {});

  const useKey = (e) => {
    e.preventDefault();
    if (restoreDevice(restore.trim())) window.location.assign('/dashboard');
    else setRErr('That is not a progress key. A key has 36 characters with dashes.');
  };

  return (
    <>
      <h1 className="page-title">Your student card</h1>
      <div className="two-col">
        <form className="paper pad form" onSubmit={save}>
          <label>Username<input className="field" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} minLength={3} maxLength={24} required /></label>
          <label>Name on certificates<input className="field" value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} maxLength={40} placeholder="Leave blank to use your username" /></label>
          <label>About you<input className="field" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} maxLength={160} placeholder="What are you learning?" /></label>
          <label className="check">
            <input type="checkbox" checked={f.isPublic} onChange={(e) => setF({ ...f, isPublic: e.target.checked })} />
            Show me on the leaderboard and let people see my student card
          </label>
          {err && <p className="err" role="alert">{err}</p>}
          {msg && <p role="status">{msg}</p>}
          <div><button className="key">Save changes</button></div>
        </form>

        <div className="stack">
          <div className="keytag">
            <h2>Your progress key</h2>
            <p>This key is your account. Save it somewhere safe to keep your progress if you clear your browser or switch devices.</p>
            <code>{deviceId()}</code>
            <button className="key plain" onClick={copy}>{copied ? 'Copied' : 'Copy key'}</button>
            <p className="small">Anyone who has this key can use your progress, so keep it private.</p>
          </div>
          <form className="paper pad form" onSubmit={useKey}>
            <h2>Restore progress</h2>
            <label>Paste a progress key<input className="field" value={restore} onChange={(e) => { setRestore(e.target.value); setRErr(''); }} required /></label>
            {rErr && <p className="err" role="alert">{rErr}</p>}
            <div><button className="key plain">Use this key</button></div>
          </form>
        </div>
      </div>
    </>
  );
}