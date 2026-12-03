import { Link } from 'react-router';
import Book from './Book.jsx';

const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

// One plank per row. Every row scrolls sideways on small screens.
export function BookRows({ courses, label, perRow }) {
  const rows = perRow ? chunk(courses, perRow) : [courses];
  return rows.map((row, i) => (
    <div key={i} className="scroller" role="region" aria-label={`${label}, row ${i + 1}`} tabIndex={0}>
      <div className="books">{row.map((c) => <Book key={c.slug} c={c} />)}</div>
    </div>
  ));
}

export default function Shelf({ shelf }) {
  const real = !['quick-wins', 'continue'].includes(shelf.slug);
  return (
    <section className="case" aria-label={shelf.title}>
      <div className="case-head">
        <h2 className="plate">{shelf.emoji} {shelf.title}</h2>
        {real && <Link to={`/shelf/${shelf.slug}`} className="tag-link">See the whole shelf</Link>}
      </div>
      {shelf.blurb && <p className="case-blurb">{shelf.blurb}</p>}
      {shelf.warning && <p className="note note-warn"><b>Heads up.</b> {shelf.warning}</p>}
      <BookRows courses={shelf.courses} label={shelf.title} />
    </section>
  );
}