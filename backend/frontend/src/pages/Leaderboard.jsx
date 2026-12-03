import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Leaderboard() {
  const { me: mine } = useAuth();
  const [period, setPeriod] = useState('week');
  const [d, setD] = useState(null);

  useEffect(() => {
    setD(null);
    api.get(`/leaderboard?period=${period}`).then(setD).catch(() => setD({ board: [], me: null }));
  }, [period]);

  const you = mine?.profile.username;
  return (
    <>
      <h1>🏆 Leaderboard</h1>
      <div className="chips">
        {[['week', 'This week'], ['all', 'All time']].map(([k, label]) => (
          <button key={k} className={'chip' + (k === period ? ' on' : '')} onClick={() => setPeriod(k)}>{label}</button>
        ))}
      </div>
      {d?.me?.rank && <p className="goal">You are #{d.me.rank} with {d.me.xp} XP{mine && !mine.profile.isPublic ? ' (hidden from the board)' : ''}</p>}
      {!d ? <p className="mute">Loading…</p> : d.board.length === 0 ? <p className="mute">No one on the board yet. Finish a lesson to take #1.</p> : (
        <table className="board">
          <tbody>
            {d.board.map((r) => (
              <tr key={r.username} className={r.username === you ? 'you' : ''}>
                <td>{r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}</td>
                <td><Link to={`/u/${r.username}`}>{r.username}</Link></td>
                <td className="mute">Lv {r.level}</td>
                <td><b>{r.xp}</b> XP</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}