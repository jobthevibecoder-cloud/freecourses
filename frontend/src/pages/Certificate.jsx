import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { api } from '../api.js';

export default function Certificate() {
  const { id } = useParams();
  const [c, setC] = useState(null);
  useEffect(() => { api.get(`/certificates/${id}`).then(setC).catch(() => setC(false)); }, [id]);

  if (c === false) return <p>We could not find that certificate.</p>;
  if (!c) return <p>Fetching the certificate…</p>;
  return (
    <>
      <article className="cert">
        <p className="cert-top">freeCourses</p>
        <p>This certifies that</p>
        <h1 className="cert-name">{c.name}</h1>
        <p>has finished every lesson of</p>
        <h2 className="cert-course">{c.course}</h2>
        <p className="small">Issued {new Date(c.issued_at).toLocaleDateString()}. Certificate ID {c.id}</p>
        <div className="seal-box" aria-hidden="true">
          <i className="tail" /><i className="tail r" />
          <div className="seal"><span>Course complete</span></div>
        </div>
      </article>
      <p className="center noprint"><button className="key" onClick={() => window.print()}>Print or save as PDF</button></p>
    </>
  );
}