import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { api } from '../api.js';

export default function Certificate() {
  const { id } = useParams();
  const [c, setC] = useState(null);
  useEffect(() => { api.get(`/certificates/${id}`, false).then(setC).catch(() => setC(false)); }, [id]);

  if (c === false) return <p>Certificate not found.</p>;
  if (!c) return <p className="mute">Loading…</p>;
  return (
    <>
      <div className="cert">
        <p className="mute">freeCourses certificate of completion</p>
        <h1>{c.name}</h1>
        <p>has completed</p>
        <h2>{c.course}</h2>
        <p className="mute">Issued {new Date(c.issued_at).toLocaleDateString()} · ID {c.id}</p>
      </div>
      <p style={{ textAlign: 'center' }}><button className="btn noprint" onClick={() => window.print()}>Print / Save as PDF</button></p>
    </>
  );
}