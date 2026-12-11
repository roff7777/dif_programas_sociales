/**
 * Backend de demostración: guarda todo en localStorage.
 * Se usa automáticamente cuando no hay credenciales de Back4App en .env
 */
import { formatearFolio, nuevoToken, textoBusqueda, tokens } from './comun.js'
import { extraerPrograma } from '../engine/extractor.js'
import { PROGRAMAS_HUIXQUILUCAN } from '../data/programasHuixquilucan.js'

const K = { b: 'dif_beneficiarios', p: 'dif_programas', n: 'dif_contador', u: 'dif_usuario', seed: 'dif_seed_huixquilucan_v1' }
const leer = (k, def) => JSON.parse(localStorage.getItem(k) || JSON.stringify(def))
const escribir = (k, v) => localStorage.setItem(k, JSON.stringify(v))
const id = () => Math.random().toString(36).slice(2, 12)
const ahora = () => new Date().toISOString()

/**
 * Primera vez en modo demo: precarga los programas sociales de Huixquilucan
 * pasándolos por el extractor. Se hace una sola vez (si se borran, no reaparecen).
 */
function precargarProgramas() {
  if (typeof localStorage === 'undefined' || localStorage.getItem(K.seed)) return
  const existentes = leer(K.p, [])
  const nombres = new Set(existentes.map((p) => p.nombre.toLowerCase()))
  const nuevos = PROGRAMAS_HUIXQUILUCAN.map(extraerPrograma)
    .filter((p) => !nombres.has(p.nombre.toLowerCase()))
    .map((p) => ({ ...p, id: id(), createdAt: ahora(), updatedAt: ahora() }))
  escribir(K.p, [...existentes, ...nuevos])
  localStorage.setItem(K.seed, ahora())
}
precargarProgramas()

export const localBackend = {
  modo: 'demo',
  auth: {
    actual: () => leer(K.u, null),
    async login(username) {
      const u = { id: 'demo', username: username || 'capturista' }
      escribir(K.u, u)
      return u
    },
    async logout() { localStorage.removeItem(K.u) },
  },
  beneficiarios: {
    async crear(data) {
      const lista = leer(K.b, [])
      const n = leer(K.n, 0) + 1
      escribir(K.n, n)
      const b = { ...data, id: id(), folio: formatearFolio(n), qrToken: nuevoToken(), createdAt: ahora(), updatedAt: ahora() }
      b.busqueda = textoBusqueda(b)
      escribir(K.b, [b, ...lista])
      return b
    },
    async obtener(bid) { return leer(K.b, []).find((b) => b.id === bid) || null },
    async porQr(token) { return leer(K.b, []).find((b) => b.qrToken === token) || null },
    async porFolio(folio) { return leer(K.b, []).find((b) => b.folio?.toUpperCase() === folio.trim().toUpperCase()) || null },
    async porCurp(curp) { return leer(K.b, []).find((b) => b.curp === curp.trim().toUpperCase()) || null },
    async buscar(q = '', { limite = 50 } = {}) {
      const ts = tokens(q)
      return leer(K.b, []).filter((b) => ts.every((t) => b.busqueda.includes(t))).slice(0, limite)
    },
    async actualizar(bid, cambios) {
      const lista = leer(K.b, [])
      const i = lista.findIndex((b) => b.id === bid)
      if (i < 0) throw new Error('Derechohabiente no encontrado')
      lista[i] = { ...lista[i], ...cambios, updatedAt: ahora() }
      lista[i].busqueda = textoBusqueda(lista[i])
      escribir(K.b, lista)
      return lista[i]
    },
    async contar() { return leer(K.b, []).length },
  },
  programas: {
    async listar() { return leer(K.p, []) },
    async obtener(pid) { return leer(K.p, []).find((p) => p.id === pid) || null },
    async crear(data) {
      const p = { ...data, id: id(), createdAt: ahora(), updatedAt: ahora() }
      escribir(K.p, [p, ...leer(K.p, [])])
      return p
    },
    async actualizar(pid, cambios) {
      const lista = leer(K.p, [])
      const i = lista.findIndex((p) => p.id === pid)
      lista[i] = { ...lista[i], ...cambios, updatedAt: ahora() }
      escribir(K.p, lista)
      return lista[i]
    },
    async eliminar(pid) { escribir(K.p, leer(K.p, []).filter((p) => p.id !== pid)) },
  },
}
