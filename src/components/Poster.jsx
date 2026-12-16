import { useState } from 'react'
import { IMG, MO } from '../data/peliculas'
import { asset } from '../utils'

// big: usa el póster de mayor resolución cuando existe (portada del inicio).
export default function Poster({ f, big }) {
  const [ok, setOk] = useState(true)
  const src = big && f.pg ? f.pg : f.p
  return (
    <div className="po" style={{ '--h': f.h }} role="img" aria-label={`Póster de ${f.t}`}>
      {ok && <img src={src ? (/^https?:/.test(src) ? src : asset(src)) : asset(IMG[f.i])} alt="" onError={() => setOk(false)} />}
      <small>{f.y}</small>
      <svg className="mo" viewBox="0 0 60 60" aria-hidden="true" dangerouslySetInnerHTML={{ __html: MO[f.mo ?? f.i] }} />
      <b>{f.t}</b>
      <i>{f.g}</i>
    </div>
  )
}
