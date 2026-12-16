import { useState } from 'react'
import { useWiki } from '../wiki'

const parrafos = (t) => t.split(/\n+/).filter(Boolean).map((x, k) => <p key={k}>{x}</p>)

const AVISO = {
  cargando: 'Buscando en Wikipedia…',
  error: 'No pudimos consultar Wikipedia. Probá de nuevo en un rato.',
  vacio: 'No encontramos un artículo confiable en Wikipedia para esta película.',
}

// Sección desplegable de la ficha: reseña de la película y del director. Consulta recién al abrirla.
export default function Wiki({ f }) {
  const [abierto, setAbierto] = useState(false)
  const w = useWiki(f, abierto)
  return (
    <details className="wiki" onToggle={(e) => { if (e.currentTarget.open) setAbierto(true) }}>
      <summary>Reseña y director en Wikipedia</summary>
      {AVISO[w.estado] && <p className="meta" role="status">{AVISO[w.estado]}</p>}
      {w.estado === 'ok' && (
        <>
          {w.peli && (
            <article>
              <h3>La película</h3>
              {parrafos(w.peli.texto)}
              <a href={w.peli.url} target="_blank" rel="noopener noreferrer">Seguir leyendo: {w.peli.titulo}</a>
            </article>
          )}
          {w.dir && (
            <article className={`wiki-dir${w.dir.img ? ' con-foto' : ''}`}>
              {w.dir.img && <img src={w.dir.img} alt={`Retrato de ${w.dir.titulo}`} loading="lazy" width="72" height="72" />}
              <div>
                <h3>El director</h3>
                {parrafos(w.dir.texto)}
                <a href={w.dir.url} target="_blank" rel="noopener noreferrer">Seguir leyendo: {w.dir.titulo}</a>
              </div>
            </article>
          )}
          <p className="meta wiki-fuente">
            Texto de Wikipedia, disponible bajo licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.
          </p>
        </>
      )}
    </details>
  )
}
