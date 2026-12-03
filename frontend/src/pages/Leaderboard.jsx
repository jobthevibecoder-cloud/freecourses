import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import { useLearner } from '../learner.jsx';
import { avatar } from '../fmt.js';

const TABS = [['week', 'This week'], ['all', 'All time']];

export default function Leaderboard() {
  const { me } = useLearner();
  const [period, setPeriod] = useState('week');
  const [d, setD] = useState(null);

  useEffect(() => {
    setD(null);
    api.get(`/leaderboard?period=${period}`).then(setD).catch(() => setD({ board: [], me: null }));
  }, [period]);

  const you = me?.profile.username;
  return (
    <>
      <h1 className="page-title">Ranks</h1>
      {d?.me?.rank && (
        <p className="note">
          You are number {d.me.rank} with {d.me.xp} XP{me && !me.profile.isPublic ? ', but you are hidden from the board' : ''}.
        </p>
      )}
      <div className="tabs" role="tablist" aria-label="Leaderboard period">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" className="tab" aria-selected={k === period} onClick={() => setPeriod(k)}>{label}</button>
        ))}
      </div>
      <div className="ledger ruled" role="tabpanel">
        <p className="pages-title">{period === 'week' ? 'Top learners this week' : 'Top learners of all time'}</p>
        {!d ? <p>Counting the points…</p> : d.board.length === 0 ? <p>Nobody is on the board yet. Finish a lesson to take first place.</p> : (
          <ol className="rank-list">
            {d.board.map((r) => (
              <li key={r.username} className={r.username === you ? 'you' : ''}>
                <span className="rk">{r.rank <= 3 ? <span className={`medal m${r.rank}`}>{r.rank}</span> : r.rank}</span>
                <Link to={`/u/${r.username}`} className="rn">{avatar(r.username)} {r.username}</Link>
                <span className="rl">Level {r.level}</span>
                <b className="rx">{r.xp} XP</b>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}