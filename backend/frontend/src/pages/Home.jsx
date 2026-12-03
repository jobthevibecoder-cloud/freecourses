import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import CourseCard from '../components/CourseCard.jsx';
import Shelf from '../components/Shelf.jsx';

export default function Home() {
  const { me } = useAuth();
  const [shelves, setShelves] = useState(null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState(null);

  useEffect(() => { api.get('/shelves', false).then(setShelves).catch(() => setShelves([])); }, []);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setFound(null); return; }
    const t = setTimeout(() => api.get(`/courses?q=${encodeURIComponent(term)}`, false).then(setFound).catch(() => setFound([])), 300);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <>
      <h1>What do you want to learn?</h1>
      <input className="field search" type="search" placeholder="Search courses: blender, python, forex…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search courses" />

      {found ? (
        found.length ? <div className="grid">{found.map((c) => <CourseCard key={c.slug} c={c} />)}</div> : <p className="mute">Nothing found. Try a shorter word.</p>
      ) : !shelves ? <p className="mute">Loading…</p> : (
        <>
          {me?.continue?.length > 0 && <Shelf shelf={{ slug: 'continue', emoji: '▶️', title: 'Pick up where you left off', courses: me.continue }} />}
          {shelves.length === 0 && <p className="mute">No courses yet. Run the seeder.</p>}
          {shelves.map((s) => <Shelf key={s.slug} shelf={s} />)}
        </>
      )}
    </>
  );
}