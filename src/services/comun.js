import { sinAcentos } from '../engine/extractor.js'

export const FOLIO_PREFIX = import.meta.env?.VITE_FOLIO_PREFIX || 'HX'

export const formatearFolio = (n, anio = new Date().getFullYear()) => `${FOLIO_PREFIX}-${anio}-${String(n).padStart(6, '0')}`

export const nombreCompleto = (b) => [b.nombre, b.apellidoPaterno, b.apellidoMaterno].filter(Boolean).join(' ')

/** Campo normalizado para búsquedas (sin acentos, minúsculas). */
export const textoBusqueda = (b) => sinAcentos([nombreCompleto(b), b.curp, b.folio, b.telefono, b.colonia].filter(Boolean).join(' '))

export const tokens = (q) => sinAcentos(q).split(/\s+/).filter(Boolean)

export const nuevoToken = () =>
  (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`).replace(/-/g, '')
