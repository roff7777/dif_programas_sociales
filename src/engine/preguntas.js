/**
 * Generación del set de preguntas de perfilamiento (10 a 15) para un programa.
 *
 * Las preguntas se toman del catálogo estandarizado para que la respuesta de un
 * derechohabiente sirva para TODOS los programas que usan la misma clave.
 * Prioridad (peso):
 *   3 → población objetivo detectada en el texto (grupo)
 *   2 → condición socioeconómica detectada en el texto
 *   1 → atributos relacionados y preguntas socioeconómicas generales (contexto)
 */
import { ATRIBUTOS, ATRIBUTOS_GENERALES, GRUPOS } from './catalogo.js'

export const MIN_PREGUNTAS = 10
export const MAX_PREGUNTAS = 15

export function crearPregunta(clave, peso, origen) {
  const a = ATRIBUTOS[clave]
  return { clave, texto: a.pregunta, tipo: a.tipo, esperado: a.esperado, peso, origen }
}

export function generarPreguntas(programa) {
  const { grupos = [], condiciones = {} } = programa.criterios || {}
  const preguntas = []
  const usadas = new Set()
  const agregar = (clave, peso, origen) => {
    const a = ATRIBUTOS[clave]
    if (!a || a.derivado || usadas.has(clave) || preguntas.length >= MAX_PREGUNTAS) return
    usadas.add(clave)
    preguntas.push(crearPregunta(clave, peso, origen))
  }

  grupos.forEach((c) => agregar(c, 3, 'poblacion'))
  Object.keys(condiciones).forEach((c) => agregar(c, 2, 'requisito'))
  ;[...grupos, ...Object.keys(condiciones)].forEach((c) => (ATRIBUTOS[c]?.relacionados || []).forEach((r) => agregar(r, 1, 'relacionado')))
  ATRIBUTOS_GENERALES.forEach((c) => agregar(c, 1, 'general'))
  // Garantiza el mínimo con cualquier otro atributo del catálogo no usado.
  Object.keys(ATRIBUTOS).filter((c) => !GRUPOS.includes(c)).forEach((c) => preguntas.length < MIN_PREGUNTAS && agregar(c, 1, 'general'))

  return preguntas
}

/**
 * Elige N preguntas al azar para el alta de un derechohabiente, ponderadas por
 * cuántos programas activos usan esa clave (y con qué peso), omitiendo las ya respondidas.
 */
export function preguntasAleatorias(programas, perfil = {}, n = 4, rnd = Math.random) {
  const pesos = {}
  for (const p of programas) {
    if (p.activo === false) continue
    for (const q of p.preguntas || []) {
      if (ATRIBUTOS[q.clave]?.derivado || perfil[q.clave] !== undefined) continue
      pesos[q.clave] = (pesos[q.clave] || 0) + q.peso
    }
  }
  if (!Object.keys(pesos).length) ATRIBUTOS_GENERALES.forEach((c) => perfil[c] === undefined && (pesos[c] = 1))

  const elegidas = []
  const bolsa = { ...pesos }
  while (elegidas.length < n && Object.keys(bolsa).length) {
    const total = Object.values(bolsa).reduce((a, b) => a + b, 0)
    let r = rnd() * total
    for (const [clave, w] of Object.entries(bolsa)) {
      r -= w
      if (r <= 0) {
        elegidas.push(crearPregunta(clave, 1, 'alta'))
        delete bolsa[clave]
        break
      }
    }
  }
  return elegidas
}
