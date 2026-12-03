import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  useEffect(() => { if (user) api.get('/me/dashboard').then(setD); }, [user]);

  if (user === undefined) return null;
  if (user === null) return <Navigate to="/login" replace />;
  if (!d) return <p className="mute">Loading…</p>;

  return (
    <>
      <h1>Hi {user.name} 👋</h1>
      <div className="stats">
        <div className="stat"><b>🔥 {d.streak.current}</b><span className="mute">day streak</span></div>
        <div className="stat"><b>🏆 {d.streak.longest}</b><span className="mute">longest streak</span></div>
        <div className="stat"><b>🎓 {d.certificates.length}</b><span className="mute">certificates</span></div>
      </div>
      <h2>Continue learning</h2>
      {d.active.length === 0 && <p className="mute">Nothing started yet. <Link to="/">Browse courses</Link></p>}
      <div className="grid">
        {d.active.map((c) => (
          <Link key={c.slug} to={`/course/${c.slug}`} className="card">
            <div>
              <b>{c.title}</b>
              <div className="bar"><i style={{ width: `${(c.done / c.lesson_count) * 100}%` }} /></div>
              <span className="mute">{c.done}/{c.lesson_count} lessons</span>
            </div>
          </Link>
        ))}
      </div>
      {d.certificates.length > 0 && <h2>Certificates</h2>}
      <ul>
        {d.certificates.map((c) => (
          <li key={c.id}><Link to={`/certificate/${c.id}`}>{c.title}</Link> <span className="mute">· {new Date(c.issued_at).toLocaleDateString()}</span></li>
        ))}
      </ul>
    </>
  );
}