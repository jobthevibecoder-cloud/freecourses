import { Link } from 'react-router';
import { span } from '../fmt.js';

export default function CourseCard({ c }) {
  return (
    <Link to={`/course/${c.slug}`} className="card">
      <img src={c.thumbnail} alt="" loading="lazy" />
      <div className="body">
        <b>{c.title}</b>
        <p className="mute">
          {c.duration_sec ? `${span(c.duration_sec)} · ` : ''}{c.lesson_count} lessons{c.level ? ` · ${c.level}` : ''}
        </p>
        {c.done != null && <div className="bar"><i style={{ width: `${(c.done / c.lesson_count) * 100}%` }} /></div>}
      </div>
    </Link>
  );
}