import { Link } from 'react-router';
import CourseCard from './CourseCard.jsx';

export default function Shelf({ shelf }) {
  const real = !['quick-wins', 'continue'].includes(shelf.slug);
  return (
    <section className="shelf">
      <div className="shelf-head">
        <h2>{shelf.emoji} {shelf.title}</h2>
        {real && <Link to={`/shelf/${shelf.slug}`} className="mute">See all →</Link>}
      </div>
      {shelf.blurb && <p className="mute">{shelf.blurb}</p>}
      {shelf.warning && <p className="warn">⚠️ {shelf.warning}</p>}
      <div className="row">
        {shelf.courses.map((c) => <CourseCard key={c.slug} c={c} />)}
      </div>
    </section>
  );
}