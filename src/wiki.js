import { useEffect, useState } from 'react'

// Reseña de la película y del director desde Wikipedia en español (API de MediaWiki, sin clave).
// Una sola consulta por artículo trae resumen, foto y enlace. Como los títulos se repiten
// ("Casablanca" también es una ciudad), se piden 3 resultados y se elige el primero que realmente
// habla de cine. Si ninguno sirve, no se muestra nada antes que mostrar el artículo equivocado.
// Se consulta solo cuando la persona abre la sección y se guarda 7 días.
const API = 'https://es.wikipedia.org/w/api.php'
const TTL = 7 * 24 * 36e5
const mem = new Map()

const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const apellido = (nombre) => norm(nombre).split(/\s+/).filter(Boolean).pop() || ''

async function buscar(consulta, valida) {
  const k = `ps_wiki_${norm(consulta)}`
  if (mem.has(k)) return mem.get(k)
  try {
    const c = JSON.parse(localStorage.getItem(k))
    if (c && Date.now() - c.t < TTL) { mem.set(k, c.d); return c.d }
  } catch (e) { /* sin caché */ }
  const url = `${API}?action=query&format=json&origin=*&generator=search&gsrlimit=3&gsrsearch=${encodeURIComponent(consulta)}`
    + '&prop=extracts|pageimages|info&exintro=1&explaintext=1&exsentences=4&exlimit=max&piprop=thumbnail&pithumbsize=240&inprop=url'
  const r = await fetch(url)
  if (!r.ok) throw new Error(`Wikipedia ${r.status}`)
  const j = await r.json()
  const paginas = Object.values((j.query || {}).pages || {}).sort((a, b) => a.index - b.index)
  const hit = paginas.find((p) => p.extract && valida(p))
  const d = hit ? { titulo: hit.title, texto: hit.extract.trim(), url: hit.fullurl, img: hit.thumbnail ? hit.thumbnail.source : null } : null
  mem.set(k, d)
  try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), d })) } catch (e) { /* sin almacenamiento */ }
  return d
}

// El artículo debe hablar de una película y mencionar el año o al director.
const buscarPelicula = (f) => buscar(`${f.t} película ${f.y} ${f.d}`, (p) => {
  const t = norm(p.extract)
  return /pelicula|film|largometraje/.test(t) && (t.includes(String(f.y)) || (apellido(f.d) && t.includes(apellido(f.d))))
})

// El título del artículo debe llevar el apellido del director y el texto hablar de cine.
const buscarDirector = (f) => (!f.d || f.d === '—' ? Promise.resolve(null) : buscar(`${f.d} director de cine`, (p) =>
  norm(p.title).includes(apellido(f.d)) && /director|cineasta|realizador|guionista|productor/.test(norm(p.extract))))

// estado: inactivo | cargando | ok | vacio | error
export function useWiki(f, activo) {
  const [s, setS] = useState({ estado: 'inactivo' })
  useEffect(() => {
    if (!activo) return undefined
    let vivo = true
    setS({ estado: 'cargando' })
    Promise.all([buscarPelicula(f), buscarDirector(f)])
      .then(([peli, dir]) => { if (vivo) setS({ estado: peli || dir ? 'ok' : 'vacio', peli, dir }) })
      .catch(() => { if (vivo) setS({ estado: 'error' }) })
    return () => { vivo = false }
  }, [activo, f.t, f.y, f.d])
  return s
}
