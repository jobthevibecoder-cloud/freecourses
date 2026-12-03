import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import { avatar } from '../fmt.js';

export default function Profile() {
  const { username } = useParams();
  const [p, setP] = useState(null);
  useEffect(() => { setP(null); api.get(`/u/${encodeURIComponent(username)}`).then(setP).catch(() => setP(false)); }, [username]);

  if (p === false) return <p>This student card does not exist, or its owner keeps it private.</p>;
  if (!p) return <p>Finding the student card…</p>;
  return (
    <article className="idcard">
      <div className="idband">
        <div className="idavatar" aria-hidden="true">{avatar(p.username)}</div>
        <div>
          <h1>{p.username}</h1>
          <p>Level {p.level.level}, {p.level.xp} XP</p>
        </div>
      </div>
      <div className="idbody">
        {p.bio && <p>{p.bio}</p>}
        <p className="small">Best streak: {p.longestStreak} days. Certificates: {p.certificates.length}.</p>
        {p.badges.length > 0 && (
          <>
            <h2>Badges</h2>
            <ul className="mini-pins">{p.badges.map((b) => <li key={b.code}><span aria-hidden="true">{b.icon}</span> {b.name}</li>)}</ul>
          </>
        )}
        {p.certificates.length > 0 && (
          <>
            <h2>Certificates</h2>
            <ul>{p.certificates.map((c) => <li key={c.id}><Link to={`/certificate/${c.id}`} className="plain-link">{c.title}</Link></li>)}</ul>
          </>
        )}
      </div>
    </article>
  );
}