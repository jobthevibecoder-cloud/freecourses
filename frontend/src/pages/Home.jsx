import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Home() {
  const [tags, setTags] = useState([]);
  const [tag, setTag] = useState('');
  const [courses, setCourses] = useState(null);

  useEffect(() => { api.get('/courses/tags').then(setTags).catch(() => {}); }, []);
  useEffect(() => {
    setCourses(null);
    api.get('/courses' + (tag ? `?tag=${encodeURIComponent(tag)}` : '')).then(setCourses).catch(() => setCourses([]));
  }, [tag]);

  return (
    <>
      <h1>Learn anything. Free. Structured.</h1>
      <p className="mute">The best open YouTube courses, organised into paths with streaks and certificates.</p>
      <div className="chips">
        {['', ...tags.map((t) => t.tag)].map((t) => (
          <button key={t} className={'chip' + (t === tag ? ' on' : '')} onClick={() => setTag(t)}>{t || 'All'}</button>
        ))}
      </div>
      {!courses ? <p className="mute">Loading…</p> : courses.length === 0 ? <p className="mute">No courses yet. Run the seeder.</p> : (
        <div className="grid">
          {courses.map((c) => (
            <Link key={c.slug} to={`/course/${c.slug}`} className="card">
              <img src={c.thumbnail} alt="" loading="lazy" />
              <div>
                <b>{c.title}</b>
                <p className="mute">{c.channel_title} · {c.lesson_count} lessons · {c.level}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}