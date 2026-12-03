import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import { useLearner } from '../learner.jsx';
import { span } from '../fmt.js';

export default function Course() {
  const { slug } = useParams();
  const { me, refreshMe } = useLearner();
  const [data, setData] = useState(null);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(0); // seconds until "Mark lesson done" unlocks
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [win, setWin] = useState(null);
  const [cert, setCert] = useState(null);
  const [lamp, setLamp] = useState(false);

  useEffect(() => { setI(0); setWin(null); setCert(null); }, [slug]);

  useEffect(() => {
    api.get(`/courses/${slug}`).then((d) => {
      setData(d);
      setI(Math.max(0, d.lessons.findIndex((l) => !l.done)));
    }).catch(() => setData(false));
  }, [slug]);

  const lessons = data?.lessons ?? [];
  const cur = lessons[i];

  // Opening a lesson starts the server's watch-time clock.
  useEffect(() => {
    setErr('');
    if (!cur || cur.done) { setLeft(0); return; }
    let live = true;
    api.post(`/lessons/${cur.id}/start`)
      .then(({ elapsedSec, minSec }) => live && setLeft(Math.max(0, minSec - elapsedSec)))
      .catch(() => {});
    return () => { live = false; };
  }, [cur?.id, cur?.done]);

  useEffect(() => {
    if (left <= 0) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [left > 0]);

  useEffect(() => {
    if (!win) return;
    const t = setTimeout(() => setWin(null), 6500);
    return () => clearTimeout(t);
  }, [win]);

  if (data === false) return <p>That course is not on the shelves. <Link to="/" className="plain-link">Back to the desk</Link></p>;
  if (!data) return <p>Opening the book…</p>;

  const { course } = data;
  const done = lessons.filter((l) => l.done).length;
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  const complete = async () => {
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
    <div className={lamp ? 'lamp-on' : ''}>
      <div className="deskhead between">
        <div>
          <h1>{course.title}</h1>
          <p>{course.channel_title}</p>
        </div>
        <button className="key plain" aria-pressed={lamp} onClick={() => setLamp(!lamp)}>
          {lamp ? '💡 Lamp is on' : '💡 Desk lamp'}
        </button>
      </div>

      <div className="ruler" role="progressbar" aria-label="Course progress" aria-valuemin={0} aria-valuemax={lessons.length} aria-valuenow={done}>
        <i style={{ width: `${(done / lessons.length) * 100}%` }} />
      </div>
      <p className="small">{done} of {lessons.length} lessons done{course.duration_sec ? `. About ${span(course.duration_sec)} of video in total.` : '.'}</p>

      {cert && (
        <p className="note">
          <b>Course complete!</b> <Link to={`/certificate/${cert}`} className="plain-link">Open your certificate</Link>
        </p>
      )}

      <div className="player">
        <section>
          <div className="monitor">
            <iframe
              key={cur.youtube_video_id}
              title={cur.title}
              src={`https://www.youtube-nocookie.com/embed/${cur.youtube_video_id}?rel=0`}
              allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
          <div className="paper pad lesson-card">
            <h2>{cur.title}</h2>
            <div className="actions">
              <button className="key" disabled={busy || cur.done || left > 0} onClick={complete}>
                {cur.done ? '✓ Lesson done' : left > 0 ? `⏱ Unlocks in ${mmss}` : 'Mark lesson done'}
              </button>
              {left > 0 && <p className="small">Keep watching. Lessons unlock after a short minimum watch time.</p>}
            </div>
            {err && <p className="err" role="alert">{err}</p>}
          </div>
        </section>

        <aside className="notebook" aria-label="Lessons">
          <div className="pages ruled">
            <p className="pages-title">Lesson notes</p>
            <ol className="lessons">
              {lessons.map((l, idx) => (
                <li key={l.id}>
                  <button className={'lesson' + (l.done ? ' done' : '') + (idx === i ? ' cur' : '')} aria-current={idx === i ? 'true' : undefined} onClick={() => setI(idx)}>
                    <span className="no">{l.done ? '✓' : idx + 1}</span>
                    <span className="t"><span>{l.title}</span></span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>

      {win && (
        <div className="note sticky" role="status">
          <b>{win.xp ? `+${win.xp} XP` : 'Saved'}</b>
          {win.streak?.extended && <span>🔥 {win.streak.current}-day streak</span>}
          {win.levelUp && <span>⬆️ Level {win.level.level}</span>}
          {win.badges.map((b) => <span key={b.code}>{b.icon} {b.name}</span>)}
        </div>
      )}
    </div>
  );
}