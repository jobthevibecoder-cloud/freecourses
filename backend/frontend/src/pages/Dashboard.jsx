import { Link, Navigate } from 'react-router';
import { useAuth } from '../auth.jsx';
import Shelf from '../components/Shelf.jsx';

export default function Dashboard() {
  const { user, me } = useAuth();
  if (user === undefined) return null;
  if (user === null) return <Navigate to="/auth/sign-in" replace />;
  if (!me) return <p className="mute">Loading…</p>;

  const { level, streak, profile } = me;
  const pct = ((level.xp - level.floor) / (level.next - level.floor)) * 100;
  const goal = streak.doneToday
    ? "✅ Today's goal is done. See you tomorrow!"
    : streak.atRisk
      ? '⏳ One lesson today keeps your streak alive.'
      : 'One lesson today starts a streak.';

  return (
    <>
      <h1>Hi {profile.username} 👋</h1>
      <p className="goal">{goal}</p>
      <div className="stats">
        <div className="stat"><b>🔥 {streak.current}</b><span className="mute">day streak (best {streak.longest})</span></div>
        <div className="stat"><b>❄️ {streak.freezes}</b><span className="mute">streak freezes</span></div>
        <div className="stat">
          <b>Lv {level.level}</b>
          <div className="bar"><i style={{ width: `${pct}%` }} /></div>
          <span className="mute">{level.xp - level.floor}/{level.next - level.floor} XP to level {level.level + 1}</span>
        </div>
      </div>

      {me.continue.length > 0 && <Shelf shelf={{ slug: 'continue', emoji: '▶️', title: 'Continue learning', courses: me.continue }} />}

      <h2>Badges</h2>
      <div className="badges">
        {me.badges.map((b) => (
          <div key={b.code} className={'badge' + (b.earned ? ' on' : '')} title={b.description}>
            <span>{b.icon}</span>
            <b>{b.name}</b>
            <small className="mute">{b.description}</small>
          </div>
        ))}
      </div>

      <h2>Certificates</h2>
      {me.certificates.length === 0 && <p className="mute">Finish a course to earn your first one (and a free streak freeze).</p>}
      <ul>
        {me.certificates.map((c) => (
          <li key={c.id}><Link to={`/certificate/${c.id}`}>{c.title}</Link> <span className="mute">· {new Date(c.issued_at).toLocaleDateString()}</span></li>
        ))}
      </ul>

      <p className="mute">
        <Link to={`/u/${profile.username}`}>Public profile</Link> · <Link to="/settings">Settings</Link>
      </p>
    </>
  );
}