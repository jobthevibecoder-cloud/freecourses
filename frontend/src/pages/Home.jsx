import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useLearner } from '../learner.jsx';
import Shelf, { BookRows } from '../components/Shelf.jsx';

export default function Home() {
  const { me } = useLearner();
  const [shelves, setShelves] = useState(null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState(null);

  useEffect(() => { api.get('/shelves').then(setShelves).catch(() => setShelves([])); }, []);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setFound(null); return; }
    const t = setTimeout(() => api.get(`/courses?q=${encodeURIComponent(term)}`).then(setFound).catch(() => setFound([])), 300);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <>
      <section className="chalkboard">
        <h1 className="chalk">What do you want to learn?</h1>
        <p className="chalk-sub">Pick a shelf, open a book, finish one lesson today.</p>
        <label className="slot">
          <span className="sr">Search courses</span>
          <input type="search" placeholder="Try blender, python or forex" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </section>

      {found ? (
        <section className="case" aria-label="Search results">
          <div className="case-head"><h2 className="plate">Search results</h2></div>
          {found.length ? <BookRows courses={found} label="Search results" perRow={5} /> : <p className="case-blurb">No books match that. Try a shorter word.</p>}
        </section>
      ) : !shelves ? <p>Dusting the shelves…</p> : (
        <>
          {me?.continue?.length > 0 && <Shelf shelf={{ slug: 'continue', emoji: '📖', title: 'Pick up where you left off', courses: me.continue }} />}
          {shelves.length === 0 && <p>No courses are on the shelves yet.</p>}
          {shelves.map((s) => <Shelf key={s.slug} shelf={s} />)}
        </>
      )}
    </>
  );
}