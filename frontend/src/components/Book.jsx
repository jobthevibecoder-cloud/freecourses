import { Link } from 'react-router';
import { hue, span } from '../fmt.js';

// A course is a cloth-bound book. Cover colour and height come from the slug so shelves look hand-stocked.
export default function Book({ c }) {
  const h = hue(c.slug);
  const style = { '--cover': `hsl(${h % 360} 34% 32%)`, '--tall': `${236 + (h % 5) * 6}px` };
  const started = c.done != null;
  return (
    <Link to={`/course/${c.slug}`} className="book" style={style}>
      {started && <span className="ribbon" aria-hidden="true" />}
      <span className="photo"><img src={c.thumbnail} alt="" loading="lazy" /></span>
      <span className="label">
        <b>{c.title}</b>
        <small>{started ? `${c.done} of ${c.lesson_count} lessons done` : `${c.lesson_count} lessons`}</small>
        {c.duration_sec > 0 && <small>{span(c.duration_sec)} of video</small>}
      </span>
    </Link>
  );
}