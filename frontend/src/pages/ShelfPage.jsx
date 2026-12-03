import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import { BookRows } from '../components/Shelf.jsx';

export default function ShelfPage() {
  const { slug } = useParams();
  const [d, setD] = useState(null);
  useEffect(() => { setD(null); api.get(`/shelves/${slug}`).then(setD).catch(() => setD(false)); }, [slug]);

  if (d === false) return <p>That shelf does not exist. <Link to="/" className="plain-link">Back to the desk</Link></p>;
  if (!d) return <p>Dusting the shelves…</p>;
  return (
    <>
      <p><Link to="/" className="plain-link">Back to all shelves</Link></p>
      <section className="case" aria-label={d.shelf.title}>
        <div className="case-head"><h1 className="plate">{d.shelf.emoji} {d.shelf.title}</h1></div>
        {d.shelf.blurb && <p className="case-blurb">{d.shelf.blurb}</p>}
        {d.shelf.warning && <p className="note note-warn"><b>Heads up.</b> {d.shelf.warning}</p>}
        <BookRows courses={d.courses} label={d.shelf.title} perRow={5} />
      </section>
    </>
  );
}