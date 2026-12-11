/**
 * Motor de elegibilidad: compara el perfil de un derechohabiente contra los
 * criterios estandarizados de cada programa social.
 *
 *  - Criterios duros: edad, sexo, municipio de residencia. Si no se cumplen → no elegible.
 *  - Población objetivo (grupos, regla OR): debe pertenecer al menos a uno.
 *  - Condiciones y preguntas de contexto: suman/restan puntaje (peso de cada pregunta).
 *  - Lo que no se ha respondido queda como "pendiente" (no penaliza, pero baja la certeza).
 */
import { ATRIBUTOS } from './catalogo.js'
import { sinAcentos } from './extractor.js'

export function calcularEdad(fechaNacimiento, hoy = new Date()) {
  if (!fechaNacimiento) return null
  const f = new Date(typeof fechaNacimiento === 'string' && fechaNacimiento.length === 10 ? fechaNacimiento + 'T12:00:00' : fechaNacimiento)
  if (isNaN(f)) return null
  let edad = hoy.getFullYear() - f.getFullYear()
  const m = hoy.getMonth() - f.getMonth()
  if (m < 0 || (m === 0 && hoy.getDate() < f.getDate())) edad--
  return edad
}

/** Perfil completo: respuestas guardadas + atributos derivados de los datos generales. */
export function perfilCompleto(b) {
  const edad = calcularEdad(b.fechaNacimiento)
  const perfil = { ...(b.perfil || {}) }
  if (edad !== null) {
    perfil.adulto_mayor = edad >= 60
    perfil.joven = edad >= 12 && edad <= 29
  }
  if (perfil.hijos_menores !== undefined && perfil.hijos_menores !== null) perfil.hijos_menores = Number(perfil.hijos_menores)
  if (perfil.dependientes !== undefined && perfil.dependientes !== null) perfil.dependientes = Number(perfil.dependientes)
  return { perfil, edad }
}

export function cumple(valor, esperado) {
  if (valor === undefined || valor === null || valor === '') return null
  switch (esperado.op) {
    case 'gte': return Number(valor) >= esperado.valor
    case 'lte': return Number(valor) <= esperado.valor
    default: return valor === esperado.valor
  }
}

const mismoLugar = (a, b) => sinAcentos(a).trim() === sinAcentos(b).trim()

export function evaluarPrograma(beneficiario, programa) {
  const { perfil, edad } = perfilCompleto(beneficiario)
  const c = programa.criterios || {}
  const bloqueos = []
  const motivos = []
  const pendientes = new Set()

  // 1. Criterios duros
  if (c.edadMin != null || c.edadMax != null) {
    if (edad === null) pendientes.add('fechaNacimiento')
    else if (c.edadMin != null && edad < c.edadMin) bloqueos.push(`Requiere ${c.edadMin} años o más (tiene ${edad})`)
    else if (c.edadMax != null && edad > c.edadMax) bloqueos.push(`Edad máxima ${c.edadMax} años (tiene ${edad})`)
    else motivos.push(`Edad dentro del rango (${edad} años)`)
  }
  if (c.sexo) {
    if (!beneficiario.sexo) pendientes.add('sexo')
    else if (beneficiario.sexo !== c.sexo) bloqueos.push(c.sexo === 'F' ? 'Dirigido a mujeres' : 'Dirigido a hombres')
  }
  if (c.municipio) {
    if (!beneficiario.municipio) pendientes.add('municipio')
    else if (!mismoLugar(beneficiario.municipio, c.municipio)) bloqueos.push(`Requiere residir en ${c.municipio}`)
    else motivos.push(`Reside en ${c.municipio}`)
  }

  // 2. Población objetivo (OR)
  const grupos = c.grupos || []
  let grupoOk = grupos.length === 0
  if (grupos.length) {
    const evals = grupos.map((g) => ({ g, r: cumple(perfil[g], ATRIBUTOS[g].esperado) }))
    const si = evals.filter((e) => e.r === true)
    if (si.length) {
      grupoOk = true
      si.forEach((e) => motivos.push(ATRIBUTOS[e.g].poblacion))
    } else if (evals.every((e) => e.r === false)) {
      bloqueos.push(`No pertenece a la población objetivo: ${grupos.map((g) => ATRIBUTOS[g].poblacion).join(', ')}`)
    } else {
      evals.filter((e) => e.r === null).forEach((e) => pendientes.add(e.g))
    }
  }

  // 3. Condiciones y preguntas de contexto → puntaje
  let obtenido = 0
  let posible = 0
  const evaluadas = new Set(grupos)
  const items = [
    ...Object.entries(c.condiciones || {}).map(([clave, esperado]) => ({ clave, esperado, peso: 2 })),
    ...(programa.preguntas || []).map((q) => ({ clave: q.clave, esperado: q.esperado, peso: q.peso })),
  ]
  for (const it of items) {
    if (evaluadas.has(it.clave) || !ATRIBUTOS[it.clave]) continue
    evaluadas.add(it.clave)
    const r = cumple(perfil[it.clave], it.esperado)
    if (r === null) {
      if (!ATRIBUTOS[it.clave].derivado) pendientes.add(it.clave)
      continue
    }
    posible += it.peso
    if (r) {
      obtenido += it.peso
      if (it.peso >= 2) motivos.push(ATRIBUTOS[it.clave].etiqueta)
    }
  }
  // Suavizado bayesiano: con poca evidencia la afinidad tiende a 0.5 (no sobreestima).
  const PRIOR = 2
  const afinidad = (obtenido + 0.5 * PRIOR) / (posible + PRIOR)
  const condicionesPendientes = Object.keys(c.condiciones || {}).filter((k) => pendientes.has(k))
  const totalPreguntas = evaluadas.size || 1
  const certeza = Math.round(((totalPreguntas - [...pendientes].filter((p) => ATRIBUTOS[p]).length) / totalPreguntas) * 100)

  let estado
  if (bloqueos.length) estado = 'no_elegible'
  // Elegible: pertenece a la población, cumple criterios duros y respondió todas las condiciones del programa.
  else if (grupoOk && afinidad >= 0.6 && !condicionesPendientes.length && ![...pendientes].some((p) => !ATRIBUTOS[p])) estado = 'elegible'
  else estado = 'posible'

  const puntaje = bloqueos.length ? 0 : Math.round(100 * ((grupoOk ? 0.5 : 0.25) + 0.5 * afinidad))

  // Preguntas pendientes ordenadas por relevancia
  const preguntasPendientes = (programa.preguntas || [])
    .filter((q) => pendientes.has(q.clave))
    .sort((a, b) => b.peso - a.peso)

  return { programa, estado, puntaje, certeza, motivos: [...new Set(motivos)], bloqueos, pendientes: [...pendientes], preguntasPendientes }
}

const ORDEN = { elegible: 0, posible: 1, no_elegible: 2 }

export function recomendarProgramas(beneficiario, programas, { incluirNoElegibles = false } = {}) {
  return programas
    .filter((p) => p.activo !== false)
    .map((p) => evaluarPrograma(beneficiario, p))
    .filter((r) => incluirNoElegibles || r.estado !== 'no_elegible')
    .sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado] || b.puntaje - a.puntaje)
}

/** Preguntas pendientes (sin repetir clave) de todas las recomendaciones, por relevancia. */
export function preguntasParaAfinar(resultados, max = 6) {
  const acumulado = {}
  for (const r of resultados) {
    for (const q of r.preguntasPendientes) {
      acumulado[q.clave] ??= { ...q, peso: 0 }
      acumulado[q.clave].peso += q.peso
    }
  }
  return Object.values(acumulado).sort((a, b) => b.peso - a.peso).slice(0, max)
}
