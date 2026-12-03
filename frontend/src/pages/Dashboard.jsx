import { Link } from 'react-router';
import { useLearner } from '../learner.jsx';
import { hue } from '../fmt.js';
import Shelf from '../components/Shelf.jsx';

export default function Dashboard() {
  const { me } = useLearner();
  if (!me) return <p>Tidying your desk…</p>;

  const { level, streak, profile } = me;
  const pct = ((level.xp - level.floor) / (level.next - level.floor)) * 100;
  const goal = streak.doneToday
    ? "Today's lesson is done. Nice work, see you tomorrow."
    : streak.atRisk
      ? 'One lesson today keeps your streak alive.'
      : 'One lesson today starts your streak.';

  return (
    <>
      <h1 className="page-title">Your desk</h1>
      <div className="desk-top">
        <div className="calendar" role="group" aria-label="Streak">
          <div className="cal-top">Streak</div>
          <div className="cal-day">{streak.current}</div>
          <div className="cal-sub">{streak.current === 1 ? 'day' : 'days'} in a row</div>
        </div>
        <div className="desk-right">
          <p className="note">{goal}</p>
          <div className="paper pad levelcard">
            <div className="star" aria-hidden="true">★</div>
            <div className="grow">
              <h2>Level {level.level}</h2>
              <div className="ruler thin" role="progressbar" aria-label="XP to next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}><i style={{ width: `${pct}%` }} /></div>
              <p className="small">{level.xp - level.floor} of {level.next - level.floor} XP to level {level.level + 1}</p>
            </div>
          </div>
          <p className="small">Best streak: {streak.longest} days. Streak freezes saved: {streak.freezes}. Finishing a course earns you one.</p>
        </div>
      </div>

      {me.continue.length > 0 && <Shelf shelf={{ slug: 'continue', emoji: '📖', title: 'Continue learning', courses: me.continue }} />}

      <h2 className="page-h2">Your corkboard</h2>
      <div className="cork">
        <ul className="pins">
          {me.badges.map((b) => (
            <li key={b.code} className={'pin-card' + (b.earned ? '' : ' off')} style={{ '--tilt': `${(hue(b.code) % 5) - 2}deg` }}>
              <span className="pin" aria-hidden="true">{b.icon}</span>
              <h3>{b.name}</h3>
              <p className="small">{b.earned ? b.description : `Not yet earned. ${b.description}.`}</p>
            </li>
          ))}
        </ul>
      </div>

      <h2 className="page-h2">Certificates</h2>
      {me.certificates.length === 0 ? (
        <p>Finish a course to earn your first one.</p>
      ) : (
        <ul className="slips">
          {me.certificates.map((c) => (
            <li key={c.id} className="paper pad">
              <Link to={`/certificate/${c.id}`} className="plain-link">{c.title}</Link>
              <p className="small">Earned {new Date(c.issued_at).toLocaleDateString()}</p>
            </li>
          ))}
        </ul>
      )}

      <p>
        <Link to={`/u/${profile.username}`} className="plain-link">See your public student card</Link>{' '}
        or <Link to="/settings" className="plain-link">change your settings</Link>.
      </p>
    </>
  );
}