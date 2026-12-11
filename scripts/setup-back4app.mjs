/**
 * Configuración inicial de Back4App (idempotente: se puede correr varias veces).
 *
 *  1. Esquemas de Beneficiario, ProgramaSocial y Contador con permisos (CLP):
 *     solo usuarios autenticados; Contador solo con master key; sin borrar derechohabientes.
 *  2. _User: se bloquea el registro público (solo se crean usuarios con master key).
 *  3. Índices para folio, CURP, qrToken y búsqueda.
 *  4. Usuario capturista inicial (si no existe) con contraseña aleatoria.
 *  5. Carga inicial de los programas sociales de Huixquilucan (omite los existentes).
 *
 * Uso: node scripts/setup-back4app.mjs [--usuario capturista1]
 * Requiere .env (VITE_PARSE_APP_ID, VITE_PARSE_SERVER_URL) y .env.deploy (PARSE_MASTER_KEY).
 */
import { readFileSync, existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { extraerPrograma } from '../src/engine/extractor.js'
import { PROGRAMAS_HUIXQUILUCAN } from '../src/data/programasHuixquilucan.js'

const leerEnv = (f) => (existsSync(f) ? Object.fromEntries(readFileSync(f, 'utf8').split('\n').map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map((m) => [m[1], m[2]])) : {})
const env = { ...leerEnv('.env'), ...leerEnv('.env.deploy'), ...process.env }
const APP_ID = env.VITE_PARSE_APP_ID
const MASTER = env.PARSE_MASTER_KEY
const SERVER = (env.VITE_PARSE_SERVER_URL || 'https://parseapi.back4app.com/').replace(/\/$/, '')
const USUARIO = process.argv.includes('--usuario') ? process.argv[process.argv.indexOf('--usuario') + 1] : 'capturista1'

if (!APP_ID || !MASTER) {
  console.error('Faltan VITE_PARSE_APP_ID (.env) o PARSE_MASTER_KEY (.env.deploy)')
  process.exit(1)
}

async function api(method, path, body) {
  const r = await fetch(`${SERVER}${path}`, {
    method,
    headers: { 'X-Parse-Application-Id': APP_ID, 'X-Parse-Master-Key': MASTER, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(`${method} ${path}: ${json.error || r.status}`), { code: json.code, status: r.status })
  return json
}

const AUT = { requiresAuthentication: true }
const NADIE = {}
const S = { type: 'String' }

const ESQUEMAS = {
  Beneficiario: {
    fields: {
      folio: S, qrToken: S, nombre: S, apellidoPaterno: S, apellidoMaterno: S, curp: S, fechaNacimiento: S, sexo: S,
      telefono: S, email: S, calle: S, colonia: S, municipio: S, cp: S, estado: S, notas: S, busqueda: S,
      perfil: { type: 'Object' }, creadoPor: { type: 'Pointer', targetClass: '_User' },
    },
    classLevelPermissions: { find: AUT, count: AUT, get: AUT, create: AUT, update: AUT, delete: NADIE, addField: NADIE, protectedFields: {} },
    indexes: { folio_1: { folio: 1 }, curp_1: { curp: 1 }, qrToken_1: { qrToken: 1 } },
  },
  ProgramaSocial: {
    fields: {
      nombre: S, dependencia: S, descripcion: S, periodicidad: S, textoOriginal: S,
      monto: { type: 'Number' }, confianza: { type: 'Number' }, activo: { type: 'Boolean' },
      tiposApoyo: { type: 'Array' }, requisitos: { type: 'Array' }, preguntas: { type: 'Array' }, palabrasClave: { type: 'Array' },
      criterios: { type: 'Object' }, vigencia: { type: 'Object' }, contacto: { type: 'Object' },
      creadoPor: { type: 'Pointer', targetClass: '_User' },
    },
    classLevelPermissions: { find: AUT, count: AUT, get: AUT, create: AUT, update: AUT, delete: AUT, addField: NADIE, protectedFields: {} },
    indexes: {},
  },
  Contador: {
    fields: { nombre: S, valor: { type: 'Number' } },
    classLevelPermissions: { find: NADIE, count: NADIE, get: NADIE, create: NADIE, update: NADIE, delete: NADIE, addField: NADIE, protectedFields: {} },
    indexes: {},
  },
}

async function configurarEsquema(clase, def) {
  let actual = null
  try { actual = await api('GET', `/schemas/${clase}`) } catch (e) { if (e.status !== 400 && e.code !== 103) throw e }
  if (!actual) {
    await api('POST', `/schemas/${clase}`, { className: clase, ...def })
    console.log(`✓ ${clase}: clase creada con permisos e índices`)
    return
  }
  const nuevos = Object.fromEntries(Object.entries(def.fields).filter(([k]) => !(k in actual.fields)))
  const indices = Object.fromEntries(Object.entries(def.indexes).filter(([k]) => !(actual.indexes && k in actual.indexes)))
  await api('PUT', `/schemas/${clase}`, { className: clase, fields: nuevos, indexes: indices, classLevelPermissions: def.classLevelPermissions })
  console.log(`✓ ${clase}: actualizada (${Object.keys(nuevos).length} campos nuevos, ${Object.keys(indices).length} índices nuevos)`)
}

async function bloquearRegistroPublico() {
  const clp = { find: NADIE, count: NADIE, get: AUT, create: NADIE, update: AUT, delete: NADIE, addField: NADIE, protectedFields: { '*': ['email'] } }
  try {
    await api('PUT', '/schemas/_User', { className: '_User', classLevelPermissions: clp })
  } catch (e) {
    if (e.status !== 400) throw e
    await api('POST', '/schemas/_User', { className: '_User', classLevelPermissions: clp })
  }
  console.log('✓ _User: registro público bloqueado, solo login')
}

async function crearCapturista() {
  const existe = await api('GET', `/classes/_User?where=${encodeURIComponent(JSON.stringify({ username: USUARIO }))}&limit=1`)
  if (existe.results.length) {
    console.log(`• Usuario "${USUARIO}" ya existe (no se cambió su contraseña)`)
    return
  }
  const password = randomBytes(9).toString('base64url')
  await api('POST', '/users', { username: USUARIO, password })
  console.log(`✓ Usuario creado → usuario: ${USUARIO}  contraseña: ${password}`)
}

async function cargarProgramas() {
  const { results } = await api('GET', '/classes/ProgramaSocial?limit=1000&keys=nombre')
  const existentes = new Set(results.map((p) => p.nombre.toLowerCase()))
  let n = 0
  for (const texto of PROGRAMAS_HUIXQUILUCAN) {
    const p = extraerPrograma(texto)
    if (existentes.has(p.nombre.toLowerCase())) continue
    await api('POST', '/classes/ProgramaSocial', p)
    n++
  }
  console.log(`✓ Programas de Huixquilucan: ${n} cargados, ${PROGRAMAS_HUIXQUILUCAN.length - n} ya existían`)
}

for (const [clase, def] of Object.entries(ESQUEMAS)) await configurarEsquema(clase, def)
await bloquearRegistroPublico()
await crearCapturista()
await cargarProgramas()
console.log('Listo.')
