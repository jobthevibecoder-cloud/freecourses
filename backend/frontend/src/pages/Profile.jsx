import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';

export default function Profile() {
  const { username } = useParams();
  const [p, setP] = useState(null);
  useEffect(() => { setP(null); api.get(`/u/${encodeURIComponent(username)}`, false).then(setP).catch(() => setP(false)); }, [username]);

  if (p === false) return <p>This profile does not exist or is private.</p>;
  if (!p) return <p className="mute">Loading…</p>;
  return (
    <>
      <h1>{p.username}</h1>
      {p.bio && <p>{p.bio}</p>}
      <div className="stats">
        <div className="stat"><b>Lv {p.level.level}</b><span className="mute">{p.level.xp} XP</span></div>
        <div className="stat"><b>🔥 {p.longestStreak}</b><span className="mute">best streak</span></div>
        <div className="stat"><b>🎓 {p.certificates.length}</b><span className="mute">certificates</span></div>
      </div>
      {p.badges.length > 0 && <><h2>Badges</h2><p className="chips">{p.badges.map((b) => <span key={b.code} className="chip on">{b.icon} {b.name}</span>)}</p></>}
      {p.certificates.length > 0 && (
        <>
          <h2>Certificates</h2>
          <ul>{p.certificates.map((c) => <li key={c.id}><Link to={`/certificate/${c.id}`}>{c.title}</Link></li>)}</ul>
        </>
      )}
    </>
  );
}