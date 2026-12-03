import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { span } from '../fmt.js';

export default function Course() {
  const { slug } = useParams();
  const { user, me, refreshMe } = useAuth();
  const nav = useNavigate();
  const signedIn = !!user;
  const [data, setData] = useState(null);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(0); // seconds until "Mark complete" unlocks
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [win, setWin] = useState(null);
  const [cert, setCert] = useState(null);
  const [focus, setFocus] = useState(false);

  useEffect(() => { setI(0); setWin(null); setCert(null); }, [slug]);

  useEffect(() => {
    api.get(`/courses/${slug}`).then((d) => {
      setData(d);
      setI((prev) => (prev ? prev : Math.max(0, d.lessons.findIndex((l) => !l.done))));
    }).catch(() => setData(false));
  }, [slug, signedIn]);

  const lessons = data?.lessons ?? [];
  const cur = lessons[i];

  // Tell the server this lesson was opened; it starts the watch-time clock.
  useEffect(() => {
    setErr('');
    if (!signedIn || !cur || cur.done) { setLeft(0); return; }
    let live = true;
    api.post(`/lessons/${cur.id}/start`)
      .then(({ elapsedSec, minSec }) => live && setLeft(Math.max(0, minSec - elapsedSec)))
      .catch(() => {});
    return () => { live = false; };
  }, [cur?.id, cur?.done, signedIn]);

  useEffect(() => {
    if (left <= 0) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [left > 0]);

  useEffect(() => {
    if (!win) return;
    const t = setTimeout(() => setWin(null), 6000);
    return () => clearTimeout(t);
  }, [win]);

  if (data === false) return <p>Course not found.</p>;
  if (!data) return <p className="mute">Loading…</p>;

  const { course } = data;
  const done = lessons.filter((l) => l.done).length;
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  const complete = async () => {
    if (!signedIn) return nav('/auth/sign-in');
    setBusy(true);
    setErr('');
    try {
      const r = await api.post(`/lessons/${cur.id}/complete`);
      setData((d) => ({ ...d, lessons: d.lessons.map((l) => (l.id === cur.id ? { ...l, done: true } : l)) }));
      setWin({ ...r, levelUp: !!me && r.level.level > me.level.level });
      if (r.certificateId) setCert(r.certificateId);
      else if (i < lessons.length - 1) setI(i + 1);
      refreshMe();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={focus ? 'focus' : ''}>
      <div className="between">
        <div>
          <h1>{course.title}</h1>
          <p className="mute">{course.channel_title} · {done}/{lessons.length} done{course.duration_sec ? ` · ${span(course.duration_sec)} total` : ''}</p>
        </div>
        <button className="btn ghost" onClick={() => setFocus(!focus)} aria-pressed={focus}>
          {focus ? 'Exit focus' : '🎯 Focus mode'}
        </button>
      </div>
      <div className="bar"><i style={{ width: `${(done / lessons.length) * 100}%` }} /></div>
      {cert && <p className="win-banner"><b>🎉 Course complete!</b> <Link to={`/certificate/${cert}`}>View your certificate</Link></p>}

      <div className="player">
        <section>
          <iframe
            key={cur.youtube_video_id}
            className="video"
            title={cur.title}
            src={`https://www.youtube-nocookie.com/embed/${cur.youtube_video_id}?rel=0`}
            allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
          <h2 className="lesson-title">{cur.title}</h2>
          <button className="btn" disabled={busy || cur.done || left > 0} onClick={complete}>
            {cur.done ? '✓ Completed' : left > 0 ? `Unlocks in ${mmss}` : 'Mark complete'}
          </button>
          {err && <p className="err" role="alert">{err}</p>}
        </section>
        <aside className="list" aria-label="Lessons">
          {lessons.map((l, idx) => (
            <button key={l.id} className={idx === i ? 'cur' : ''} onClick={() => setI(idx)}>
              <span>{l.done ? '✅' : idx + 1}</span>
              <span>{l.title}</span>
            </button>
          ))}
        </aside>
      </div>

      {win && (
        <div className="toast" role="status">
          <b>{win.xp ? `+${win.xp} XP` : 'Saved ✓'}</b>
          {win.streak?.extended && <span>🔥 {win.streak.current}-day streak</span>}
          {win.levelUp && <span>⬆️ Level {win.level.level}!</span>}
          {win.badges.map((b) => <span key={b.code}>{b.icon} {b.name}</span>)}
        </div>
      )}
    </div>
  );
}