import { dt } from './utils'
import { useClimaEstado, ymd } from './clima'

// Cómo va a ser la noche de una función: cuándo termina, cuándo atardece, cómo está el cielo,
// qué conviene llevar y qué tan probable es la lluvia. Combina la duración de la película (TMDB)
// con el pronóstico por hora y el atardecer (Open-Meteo).

export const INICIO = 19 * 60 // todas las funciones empiezan a las 19:00

const aMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }
export const hm = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

// Tipo de cielo para pintar el hero: lluvia | nublado | atardecer | noche
export function cielo(c, p, solMin) {
  if (c >= 80 || (c >= 51 && c <= 67) || (p != null && p >= 60)) return 'lluvia'
  if (c === 3 || c >= 45) return 'nublado'
  return solMin != null && solMin > INICIO ? 'atardecer' : 'noche'
}

const nivelLluvia = (p) => (p == null ? null : p < 30 ? 'baja' : p < 60 ? 'media' : 'alta')

const textoLluvia = (nivel, p) => ({
  baja: `Lluvia poco probable (${p}%).`,
  media: `Puede llover (${p}%). Llevá un piloto.`,
  alta: `Riesgo alto de lluvia (${p}%). Revisá el pronóstico antes de salir.`,
}[nivel])

function textoAbrigo(horas) {
  if (!horas.length) return null
  const frio = horas.reduce((a, x) => (x.s < a.s ? x : a))
  const viento = Math.max(...horas.map((x) => x.v || 0))
  const base = frio.s < 8 ? 'Llevá abrigo fuerte' : frio.s < 14 ? 'Llevá campera' : frio.s < 20 ? 'Con un buzo alcanza' : 'Alcanza con ropa liviana'
  return `${base}: a las ${frio.h} h la sensación es de ${frio.s}°.${viento >= 25 ? ' Hay viento.' : ''}`
}

// f = película (usa f.rt, duración en minutos) · cl = pronóstico de ese día (puede faltar)
export function resumenNoche(f, cl) {
  const finMin = f.rt ? INICIO + f.rt : null
  const solMin = cl && cl.sol ? aMin(cl.sol) : null
  const horas = cl ? cl.horas : []
  // Para el abrigo y la lluvia cuentan solo las horas en que la función está en marcha.
  const durante = finMin ? horas.filter((x) => x.h * 60 < finMin) : horas
  const ps = durante.map((x) => x.p).filter((v) => v != null)
  const p = ps.length ? Math.max(...ps) : cl ? cl.p : null
  const nivel = nivelLluvia(p)
  // Dónde cae el atardecer sobre la línea de la función (0 a 100 %), solo si ocurre durante la proyección.
  const pos = solMin != null && finMin != null && solMin > INICIO && solMin < finMin
    ? Math.round(((solMin - INICIO) / (finMin - INICIO)) * 100) : null
  return {
    inicio: hm(INICIO),
    fin: finMin != null ? hm(finMin) : null,
    duracion: f.rt || null,
    atardece: cl ? cl.sol : null,
    solMin, finMin, pos, horas, p, nivel,
    lluvia: nivel ? textoLluvia(nivel, p) : null,
    abrigo: textoAbrigo(durante.length ? durante : horas),
    luz: solMin == null ? null : solMin > INICIO
      ? 'Empieza con luz natural y se oscurece durante la función.'
      : 'Ya es de noche cuando empieza.',
    cielo: cl ? cielo(cl.c, p, solMin) : 'noche',
    hayClima: !!cl,
  }
}

// Hook: resumen de la noche de la película f + estado de la consulta (cargando | error | sinDatos | ok).
export function useNoche(f) {
  const { datos, listo, error } = useClimaEstado()
  const cl = datos[ymd(dt(f.i))]
  const estado = !listo ? 'cargando' : error ? 'error' : cl ? 'ok' : 'sinDatos'
  return { ...resumenNoche(f, cl), estado }
}
