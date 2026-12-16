import { useEffect, useState } from 'react'

// Pronóstico de Buenos Aires (Open-Meteo: gratis y sin clave).
// Se piden datos por hora para saber cómo va a estar la noche de la función (19 a 22 h)
// y no solo el máximo del día, más la hora del atardecer. Se guarda 3 h para no repetir pedidos.
const URL = 'https://api.open-meteo.com/v1/forecast?latitude=-34.61&longitude=-58.38&timezone=America%2FArgentina%2FBuenos_Aires&forecast_days=16'
  + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset'
  + '&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m'
const KEY = 'ps_clima2'
const TTL = 3 * 36e5
const HORAS = [19, 20, 21, 22] // la función empieza a las 19:00
let mem = null
let promesa = null

export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const icono = (c) => (c === 0 ? '☀️' : c <= 2 ? '🌤️' : c === 3 ? '☁️' : c <= 48 ? '🌫️' : c <= 57 ? '🌦️' : c <= 67 ? '🌧️' : c <= 77 ? '❄️' : c <= 82 ? '🌧️' : '⛈️')

// Convierte la respuesta de la API en { 'AAAA-MM-DD': { c, min, max, p, sol, horas: [{ h, t, s, p, c, v }] } }
//  c = código del cielo a las 20 h · p = mayor probabilidad de lluvia entre las 19 y las 22 h
//  sol = hora del atardecer · horas: t = temperatura, s = sensación térmica, v = viento (km/h)
function armar(j) {
  const dia = j.daily, h = j.hourly
  const idx = {}
  h.time.forEach((t, k) => { idx[t.slice(0, 13)] = k })
  const d = {}
  dia.time.forEach((fecha, k) => {
    const horas = HORAS.map((hh) => {
      const x = idx[`${fecha}T${String(hh).padStart(2, '0')}`]
      if (x == null || h.temperature_2m[x] == null) return null
      const t = Math.round(h.temperature_2m[x])
      return {
        h: hh, t,
        s: h.apparent_temperature[x] == null ? t : Math.round(h.apparent_temperature[x]),
        p: h.precipitation_probability[x],
        c: h.weather_code[x],
        v: Math.round(h.wind_speed_10m[x] || 0),
      }
    }).filter(Boolean)
    const ps = horas.map((x) => x.p).filter((v) => v != null)
    const eje = horas.find((x) => x.h === 20) || horas[0]
    d[fecha] = {
      c: eje ? eje.c : dia.weather_code[k],
      min: Math.round(dia.temperature_2m_min[k]),
      max: Math.round(dia.temperature_2m_max[k]),
      p: ps.length ? Math.max(...ps) : dia.precipitation_probability_max[k],
      sol: dia.sunset[k] ? dia.sunset[k].slice(11, 16) : null,
      horas,
    }
  })
  return d
}

async function cargar() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY))
    if (c && Date.now() - c.t < TTL) return c.d
  } catch (e) { /* sin caché */ }
  const r = await fetch(URL)
  if (!r.ok) throw new Error('Open-Meteo ' + r.status)
  const d = armar(await r.json())
  try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d })) } catch (e) { /* sin almacenamiento */ }
  return d
}

// Un solo pedido compartido por todas las tarjetas.
const obtener = () => promesa || (promesa = cargar().then((x) => (mem = x)).catch((e) => { promesa = null; throw e }))

// Estado completo: datos del pronóstico, si ya terminó de cargar y si falló.
export function useClimaEstado() {
  const [s, setS] = useState(() => (mem ? { datos: mem, listo: true, error: false } : { datos: {}, listo: false, error: false }))
  useEffect(() => {
    if (mem) return undefined
    let vivo = true
    obtener()
      .then((x) => { if (vivo) setS({ datos: x, listo: true, error: false }) })
      .catch(() => { if (vivo) setS({ datos: {}, listo: true, error: true }) })
    return () => { vivo = false }
  }, [])
  return s
}

// Atajo: solo los datos. Si falla, queda vacío y la app sigue igual.
export const useClima = () => useClimaEstado().datos
