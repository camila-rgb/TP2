import { past } from '../utils'
import { useNoche } from '../noche'

// Degradé de la línea de la función: tonos de atardecer antes de la puesta de sol y de noche después.
function degrade(n) {
  if (n.solMin == null) return 'var(--line)'
  if (n.pos != null) return `linear-gradient(90deg, #E8923A 0%, #B8553A ${n.pos}%, #2A2F5C ${Math.min(n.pos + 14, 100)}%, #12141F 100%)`
  if (n.solMin <= 19 * 60) return 'linear-gradient(90deg, #2A2F5C, #12141F)'
  return 'linear-gradient(90deg, #E8923A, #B8553A)'
}

const AVISO = {
  cargando: 'Consultando el pronóstico de esa noche…',
  error: 'No pudimos consultar el pronóstico. Probá de nuevo en un rato.',
  sinDatos: 'El pronóstico de esa noche aparece 16 días antes de la función.',
}

// Datos de la noche para la portada: horario, atardecer y un resumen en una frase.
export function NocheHero({ n }) {
  const frase = [n.lluvia, n.abrigo].filter(Boolean).join(' ')
  return (
    <>
      <dl className="noche-datos">
        <div><dt>Empieza</dt><dd>{n.inicio}</dd></div>
        {n.fin && <div><dt>Termina</dt><dd>{n.fin}</dd></div>}
        {n.atardece && <div><dt>Atardece</dt><dd>{n.atardece}</dd></div>}
      </dl>
      {frase && <p className="noche-txt">{frase}</p>}
    </>
  )
}

// Panel de la ficha: línea de la función, pronóstico hora por hora y recomendaciones.
export default function Noche({ f }) {
  const n = useNoche(f)
  if (past(f.i)) return null
  const ok = n.estado === 'ok'
  const horas = n.finMin ? n.horas.filter((x) => x.h * 60 < n.finMin) : n.horas
  const etiqueta = `Función de ${n.inicio}${n.fin ? ` a ${n.fin}` : ''}${n.pos != null ? `, atardece a las ${n.atardece}` : ''}`
  return (
    <div className={`box noche${n.nivel === 'alta' ? ' alto' : ''}`}>
      <b>Esa noche</b>
      {n.fin && (
        <div className="noche-linea" style={{ '--pos': `${n.pos ?? 0}%` }}>
          {n.pos != null && <span className="sol">Atardece {n.atardece}</span>}
          <div className="barra" role="img" aria-label={etiqueta} style={{ background: degrade(n) }}>
            {n.pos != null && <i />}
          </div>
          <div className="extremos"><span>{n.inicio}</span><span>{n.fin}</span></div>
        </div>
      )}
      {ok ? (
        <>
          {horas.length > 0 && (
            <div className="noche-horas">
              {horas.map((x) => (
                <div key={x.h}>
                  <span>{x.h} h</span>
                  <b>{x.t}°</b>
                  <small>{x.p == null ? 'lluvia sin datos' : `lluvia ${x.p}%`}</small>
                </div>
              ))}
            </div>
          )}
          {n.lluvia && <p className={`meta${n.nivel === 'alta' ? ' alerta' : ''}`}>{n.lluvia}</p>}
          {n.abrigo && <p className="meta">{n.abrigo}</p>}
          {n.luz && <p className="meta">{n.luz}</p>}
        </>
      ) : (
        <p className="meta" role="status">{AVISO[n.estado]}</p>
      )}
    </div>
  )
}
