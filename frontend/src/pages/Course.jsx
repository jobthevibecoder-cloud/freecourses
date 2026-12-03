import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Course() {
  const { slug } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [i, setI] = useState(0);
  const [cert, setCert] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/courses/${slug}`).then((d) => {
      setData(d);
      const next = d.lessons.findIndex((l) => !l.done);
      setI(next < 0 ? 0 : next);
    }).catch(() => setData(false));
  }, [slug, user?.id]);

  if (data === false) return <p>Course not found.</p>;
  if (!data) return <p className="mute">Loading…</p>;

  const { course, lessons } = data;
  const cur = lessons[i];
  const done = lessons.filter((l) => l.done).length;

  const complete = async () => {
    if (!user) return nav('/login');
    setBusy(true);
    try {
      const r = await api.post(`/lessons/${cur.id}/complete`);
      setData({ ...data, lessons: lessons.map((l) => (l.id === cur.id ? { ...l, done: true } : l)) });
      if (r.certificateId) setCert(r.certificateId);
      else if (i < lessons.length - 1) setI(i + 1);
    } finally { setBusy(false); }
  };

  return (
    <>
      <h1>{course.title}</h1>
      <p className="mute">{course.channel_title} · {done}/{lessons.length} complete</p>
      <div className="bar"><i style={{ width: `${(done / lessons.length) * 100}%` }} /></div>
      {cert && <p><b>🎉 Course complete!</b> <Link to={`/certificate/${cert}`}>View your certificate</Link></p>}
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
          <h2>{cur.title}</h2>
          <button className="btn" disabled={busy || cur.done} onClick={complete}>
            {cur.done ? '✓ Completed' : 'Mark complete'}
          </button>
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
    </>
  );
}