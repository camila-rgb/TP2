// Capa decorativa del hero: reproduce el cielo de la función.
//  noche / atardecer → estrellas (algunas titilan) · nublado → nubes que se desplazan · lluvia → gotas
// Las posiciones salen de un generador fijo para que el cielo no cambie entre renders.
const azar = (semilla) => { let s = semilla; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

const ESTRELLAS = (() => {
  const r = azar(7)
  return Array.from({ length: 34 }, (_, k) => ({
    x: +(r() * 100).toFixed(1), y: +(r() * 78).toFixed(1),
    r: +(0.6 + r() * 1.1).toFixed(2), o: +(0.55 + r() * 0.45).toFixed(2),
    tit: k % 3 === 0 ? { d: +(3 + r() * 4).toFixed(1), z: +(r() * 5).toFixed(1) } : null,
  }))
})()

const GOTAS = (() => {
  const r = azar(11)
  return Array.from({ length: 38 }, () => ({
    x: +(r() * 110 - 5).toFixed(1), y: -(40 + Math.round(r() * 80)),
    d: +(1 + r() * 0.9).toFixed(2), z: +(r() * 2).toFixed(2),
  }))
})()

export default function Cielo({ tipo }) {
  if (tipo === 'nublado') return <div className="nubes" aria-hidden="true" />
  if (tipo === 'lluvia') {
    return (
      <svg className="lluvia" aria-hidden="true" focusable="false">
        {GOTAS.map((g, k) => (
          <line key={k} x1={`${g.x}%`} x2={`${g.x}%`} y1={g.y} y2={g.y + 24} style={{ animationDuration: `${g.d}s`, animationDelay: `-${g.z}s` }} />
        ))}
      </svg>
    )
  }
  return (
    <svg className="estrellas" aria-hidden="true" focusable="false">
      {ESTRELLAS.map((e, k) => (
        <circle key={k} cx={`${e.x}%`} cy={`${e.y}%`} r={e.r} fill="#fff" opacity={e.o}
          className={e.tit ? 'tit' : undefined}
          style={e.tit ? { animationDuration: `${e.tit.d}s`, animationDelay: `-${e.tit.z}s` } : undefined} />
      ))}
    </svg>
  )
}
