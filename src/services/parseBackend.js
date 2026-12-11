/**
 * Backend real: Parse Server en Back4App.
 * Clases: Beneficiario, ProgramaSocial (y Contador, usada por Cloud Code para folios).
 */
import Parse from 'parse'
import { formatearFolio, nuevoToken, textoBusqueda, tokens } from './comun.js'

let iniciado = false
export function iniciarParse({ appId, jsKey, serverURL }) {
  if (iniciado) return
  Parse.initialize(appId, jsKey)
  Parse.serverURL = serverURL
  iniciado = true
}

const CAMPOS_SISTEMA = ['objectId', 'createdAt', 'updatedAt', 'ACL', 'creadoPor']
const aJSON = (obj) => {
  if (!obj) return null
  const j = obj.toJSON()
  const out = { id: j.objectId, createdAt: j.createdAt, updatedAt: j.updatedAt }
  for (const [k, v] of Object.entries(j)) if (!CAMPOS_SISTEMA.includes(k)) out[k] = v
  return out
}
const limpiarEntrada = (data) => {
  const d = { ...data }
  ;['id', 'createdAt', 'updatedAt', 'busqueda'].forEach((k) => delete d[k])
  return d
}
const escaparRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const Beneficiario = 'Beneficiario'
const ProgramaSocial = 'ProgramaSocial'

const primero = (cls, campo, valor) => new Parse.Query(cls).equalTo(campo, valor).first().then(aJSON)

export const parseBackend = {
  modo: 'back4app',
  auth: {
    actual: () => {
      const u = Parse.User.current()
      return u ? { id: u.id, username: u.get('username') } : null
    },
    async login(username, password) {
      let u
      try {
        u = await Parse.User.logIn(username, password)
      } catch (e) {
        if (e.code === Parse.Error.OBJECT_NOT_FOUND) throw new Error('Usuario o contraseña incorrectos')
        if (e.code === Parse.Error.CONNECTION_FAILED) throw new Error('Sin conexión con el servidor. Revisa tu internet.')
        throw e
      }
      return { id: u.id, username: u.get('username') }
    },
    async logout() { await Parse.User.logOut() },
  },
  beneficiarios: {
    async crear(data) {
      const obj = new Parse.Object(Beneficiario)
      const d = limpiarEntrada(data)
      obj.set({ ...d, qrToken: nuevoToken(), busqueda: textoBusqueda(d) })
      if (Parse.User.current()) obj.set('creadoPor', Parse.User.current())
      await obj.save() // Cloud Code (beforeSave) asigna el folio consecutivo
      if (!obj.get('folio')) {
        // Respaldo si Cloud Code no está desplegado: folio basado en tiempo.
        obj.set('folio', formatearFolio(obj.id.toUpperCase()))
        await obj.save()
      }
      return aJSON(obj)
    },
    obtener: (id) => new Parse.Query(Beneficiario).get(id).then(aJSON).catch(() => null),
    porQr: (token) => primero(Beneficiario, 'qrToken', token),
    porFolio: (folio) => primero(Beneficiario, 'folio', folio.trim().toUpperCase()),
    porCurp: (curp) => primero(Beneficiario, 'curp', curp.trim().toUpperCase()),
    async buscar(q = '', { limite = 50 } = {}) {
      const query = new Parse.Query(Beneficiario).descending('createdAt').limit(limite)
      const ts = tokens(q)
      if (ts.length) query.matches('busqueda', new RegExp(ts.map((t) => `(?=.*${escaparRegex(t)})`).join('')))
      return (await query.find()).map(aJSON)
    },
    async actualizar(id, cambios) {
      const obj = await new Parse.Query(Beneficiario).get(id)
      obj.set(limpiarEntrada(cambios))
      obj.set('busqueda', textoBusqueda({ ...obj.attributes }))
      await obj.save()
      return aJSON(obj)
    },
    contar: () => new Parse.Query(Beneficiario).count(),
  },
  programas: {
    async listar() {
      return (await new Parse.Query(ProgramaSocial).descending('createdAt').limit(500).find()).map(aJSON)
    },
    obtener: (id) => new Parse.Query(ProgramaSocial).get(id).then(aJSON).catch(() => null),
    async crear(data) {
      const obj = new Parse.Object(ProgramaSocial)
      obj.set(limpiarEntrada(data))
      if (Parse.User.current()) obj.set('creadoPor', Parse.User.current())
      await obj.save()
      return aJSON(obj)
    },
    async actualizar(id, cambios) {
      const obj = await new Parse.Query(ProgramaSocial).get(id)
      obj.set(limpiarEntrada(cambios))
      await obj.save()
      return aJSON(obj)
    },
    async eliminar(id) { await (await new Parse.Query(ProgramaSocial).get(id)).destroy() },
  },
}
