import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import CourseCard from '../components/CourseCard.jsx';

export default function ShelfPage() {
  const { slug } = useParams();
  const [d, setD] = useState(null);
  useEffect(() => { setD(null); api.get(`/shelves/${slug}`, false).then(setD).catch(() => setD(false)); }, [slug]);

  if (d === false) return <p>Shelf not found.</p>;
  if (!d) return <p className="mute">Loading…</p>;
  return (
    <>
      <p><Link to="/" className="mute">← All shelves</Link></p>
      <h1>{d.shelf.emoji} {d.shelf.title}</h1>
      {d.shelf.blurb && <p className="mute">{d.shelf.blurb}</p>}
      {d.shelf.warning && <p className="warn">⚠️ {d.shelf.warning}</p>}
      <div className="grid">{d.courses.map((c) => <CourseCard key={c.slug} c={c} />)}</div>
    </>
  );
}