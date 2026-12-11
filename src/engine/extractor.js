/**
 * Extractor de programas sociales a partir de texto libre.
 *
 * Algoritmo basado en reglas (patrones/expresiones regulares + heurísticas de contexto):
 *   1. Normaliza el texto y lo divide en líneas/oraciones.
 *   2. Detecta campos estructurados: nombre, dependencia, monto, periodicidad, edades,
 *      sexo, municipio de residencia, vigencia, contacto, requisitos documentales.
 *   3. "Discretiza" la población objetivo y condiciones socioeconómicas contra el
 *      catálogo estandarizado (catalogo.js), de modo que cualquier programa queda
 *      descrito con las mismas claves que el perfil de un derechohabiente.
 *   4. Calcula un nivel de confianza para que el capturista revise antes de guardar.
 *
 * No depende de servicios externos: corre en el navegador o en Cloud Code.
 */
import { ATRIBUTOS, GRUPOS, TIPOS_APOYO, DOCUMENTOS, PERIODICIDADES } from './catalogo.js'
import { generarPreguntas } from './preguntas.js'

const MESES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 }

const STOPWORDS = new Set('de la el los las y o a en del al para por con un una que se su sus es son como más mas este esta estos estas ser sea sean dif programa programas apoyo apoyos personas persona deberán deberan debe podrán podran cual cuales entre sin sobre hasta desde cada año años lo le les ya no si ni muy también tambien así asi mismo misma'.split(' '))

export const normalizar = (t = '') => t.toLowerCase().normalize('NFC')
export const sinAcentos = (t = '') => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const algunPatron = (texto, patrones) => patrones.some((p) => p.test(texto))
const limpiar = (s) => s.replace(/\s+/g, ' ').replace(/^[\s"“'«:–—-]+|[\s"”'».,:;–—-]+$/g, '').trim()

function extraerNombre(original, lineas) {
  const etiquetado = original.match(/(?:nombre del programa|programa)\s*:\s*([^\n]+)/i)
  if (etiquetado) return limpiar(etiquetado[1])
  const entreComillas = original.match(/[“"«]([^”"»\n]{4,90})[”"»]/)
  const primera = lineas[0] || ''
  if (primera.length > 3 && primera.length <= 110 && !/[.:]$/.test(primera.trim())) return limpiar(primera)
  if (entreComillas) return limpiar(entreComillas[1])
  // Texto de un solo párrafo: primera oración si es corta
  const primeraOracion = primera.split(/(?<=\.)\s/)[0]
  if (primeraOracion.length > 3 && primeraOracion.length <= 110) return limpiar(primeraOracion)
  const prog = original.match(/(?:[Pp]rograma|[Aa]poyo|[Tt]arjeta|[Bb]eca)\s+([A-ZÁÉÍÓÚÑ][^.\n,]{3,70})/)
  if (prog) return limpiar(prog[0])
  return limpiar(primera.slice(0, 90)) || 'Programa sin nombre'
}

function extraerDependencia(original) {
  const nombrePropio = '(?:[ \\t]+(?:de[ \\t]+|del[ \\t]+|la[ \\t]+)?[A-ZÁÉÍÓÚÑ][\\wáéíóúñ]+)'
  const re = new RegExp(
    `(Sistema(?:[ \\t]+(?:Municipal|Nacional|Estatal))?[ \\t]+(?:para el[ \\t]+Desarrollo Integral de la Familia|DIF)${nombrePropio}{0,3}` +
      `|DIF(?:[ \\t]+Municipal)?(?:[ \\t]+de)?[ \\t]+[A-ZÁÉÍÓÚÑ][\\wáéíóúñ]+` +
      `|Gobierno(?:[ \\t]+Municipal)?[ \\t]+de${nombrePropio}{1,3}` +
      `|(?:Secretar[ií]a|Subdirecci[oó]n|Direcci[oó]n|Coordinaci[oó]n)[ \\t]+de${nombrePropio}{1,4})`,
  )
  const m = original.match(re)
  return m ? limpiar(m[1]) : ''
}

function extraerMonto(original) {
  const t = original.replace(/ /g, ' ')
  // "3 mil 70 pesos" / "2 mil pesos"
  const conMil = t.match(/(\d{1,3})\s*mil(?:\s+(\d{1,3}))?\s*pesos/i)
  const conSigno = t.match(/\$\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?/)
  const pesos = t.match(/(\d{1,3}(?:,\d{3})+|\d{3,})(?:\.\d{1,2})?\s*(?:pesos|m\.?n\.?)/i)
  if (conSigno) return Number(conSigno[1].replace(/,/g, '') + (conSigno[2] ? '.' + conSigno[2] : ''))
  if (conMil) return Number(conMil[1]) * 1000 + Number(conMil[2] || 0)
  if (pesos) return Number(pesos[1].replace(/,/g, ''))
  return null
}

function extraerPeriodicidad(texto) {
  for (const [nombre, patrones] of Object.entries(PERIODICIDADES)) if (algunPatron(texto, patrones)) return nombre
  return ''
}

/** Determina si un rango de edad se refiere al solicitante o a sus hijos/dependientes. */
function esEdadDeTerceros(texto, indice) {
  const antes = texto.slice(Math.max(0, indice - 30), indice)
  return /(hij[oa]s?|niñ[oa]s?|menores|dependientes|beb[eé]s|nietos?)\s*(de\s*)?(entre\s*)?$/.test(antes) || /(hij[oa]s?|niñ[oa]s?|nietos?)\b[^.]{0,15}$/.test(antes)
}

function extraerEdades(texto) {
  let edadMin = null
  let edadMax = null
  const rangos = [/entre (?:los )?(\d{1,2}) y (?:los )?(\d{1,2}) a[nñ]os/g, /de (\d{1,2}) a (\d{1,2}) a[nñ]os/g]
  for (const re of rangos) {
    for (const m of texto.matchAll(re)) {
      if (esEdadDeTerceros(texto, m.index)) continue
      edadMin ??= Number(m[1])
      edadMax ??= Number(m[2])
    }
  }
  for (const m of texto.matchAll(/(?:mayores de|a partir de(?: los)?|desde los|tener al menos|tener|con)\s+(\d{1,2})\s*a[nñ]os(?:\s+cumplidos)?/g)) {
    if (esEdadDeTerceros(texto, m.index)) continue
    if (/^(?:tener|con)\b/.test(m[0]) && !/cumplidos|o m[aá]s|en adelante/.test(texto.slice(m.index, m.index + m[0].length + 12))) continue
    edadMin ??= Number(m[1])
  }
  for (const m of texto.matchAll(/(\d{1,2})\s*a[nñ]os\s+(?:o|y)\s+m[aá]s/g)) {
    if (esEdadDeTerceros(texto, m.index)) continue
    edadMin ??= Number(m[1])
  }
  for (const m of texto.matchAll(/(?:menores de|hasta(?: los)?|no mayores de)\s+(\d{1,2})\s*a[nñ]os/g)) {
    if (esEdadDeTerceros(texto, m.index) || /hij|niñ|menores de edad a su cargo/.test(texto.slice(Math.max(0, m.index - 40), m.index))) continue
    edadMax ??= Number(m[1])
  }
  if (edadMin === null && /mayores de edad|ser mayor de edad/.test(texto)) edadMin = 18
  return { edadMin, edadMax }
}

function extraerSexo(texto) {
  const mujeres = /\bmujeres\b|\bmadres\b|\bjefas\b|\bmam[aá]s?\b|embarazadas|\bmujer\b/.test(texto)
  const hombres = /\bhombres\b|\bpadres\b|\bjefes\b|\bvarones\b/.test(texto)
  if (/ambos sexos|mujeres y hombres|hombres y mujeres|sin distinci[oó]n de (sexo|g[eé]nero)/.test(texto)) return null
  if (mujeres && !hombres) return 'F'
  if (hombres && !mujeres) return 'M'
  return null
}

function extraerMunicipio(original) {
  const re = /(?:residir|residan|resida|radicar|radiquen|radique|habiten|habitar|vivan|vivir|habitantes|vecin[oa]s|domicilio)\s+(?:en|de|del|dentro del)\s+(?:el\s+|la\s+)?(?:municipio\s+de\s+|alcald[ií]a\s+)?([A-ZÁÉÍÓÚÑ][\wáéíóúñ]+(?:\s+(?:de\s+)?[A-ZÁÉÍÓÚÑ][\wáéíóúñ]+)*)/
  const m = original.match(re)
  if (m && !/^(M[eé]xico|Estado)$/.test(m[1])) return limpiar(m[1])
  if (/huixquiluquenses?/i.test(original)) return 'Huixquilucan'
  return ''
}

function extraerFechas(texto) {
  const fechas = []
  const re = /(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+(?:de|del)\s+(\d{4}))?/g
  for (const m of texto.matchAll(re)) {
    const anio = m[3] ? Number(m[3]) : new Date().getFullYear()
    fechas.push(`${anio}-${String(MESES[m[2]]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`)
  }
  return fechas
}

function extraerContacto(original) {
  const tel = original.match(/(?:tel[eé]fono|tel\.?|llamar al)?\s*:?\s*(\(?\d{2,3}\)?[\s-]?\d{3,4}[\s-]?\d{4})/i)
  const url = original.match(/(https?:\/\/[^\s)]+|(?:www\.)?[\w-]+(?:\.[\w-]+)*\.gob\.mx[^\s)]*)/i)
  const dir = original.match(/(?:ubicad[oa]s? en|domicilio:|oficinas? (?:del DIF )?(?:en|ubicadas en))\s+([^.\n]{8,120})/i)
  return {
    telefono: tel ? tel[1].trim() : '',
    url: url ? url[1].replace(/[.,;]$/, '') : '',
    direccion: dir ? limpiar(dir[1]) : '',
  }
}

function extraerDescripcion(original, nombre) {
  const sinNombre = original.replace(nombre, '').trim()
  const oraciones = sinNombre.split(/(?<=[.!?])\s+/).map((o) => o.replace(/\s+/g, ' ').trim()).filter((o) => o.length > 20)
  let desc = ''
  for (const o of oraciones) {
    if ((desc + ' ' + o).length > 380) break
    desc = (desc + ' ' + o).trim()
  }
  return desc || oraciones[0]?.slice(0, 380) || ''
}

function extraerPalabrasClave(texto, n = 8) {
  const freq = {}
  for (const w of sinAcentos(texto).match(/[a-zñ]{4,}/g) || []) {
    if (STOPWORDS.has(w)) continue
    freq[w] = (freq[w] || 0) + 1
  }
  return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, n).map(([w]) => w)
}

/**
 * Analiza un texto y devuelve un programa social estandarizado.
 * @param {string} original Texto libre (convocatoria, nota, reglas de operación…)
 */
export function extraerPrograma(original) {
  const textoOriginal = (original || '').trim()
  const texto = normalizar(textoOriginal)
  const lineas = textoOriginal.split(/\n+/).map((l) => l.trim()).filter(Boolean)

  const nombre = extraerNombre(textoOriginal, lineas)
  const { edadMin, edadMax } = extraerEdades(texto)

  const grupos = []
  const condiciones = {}
  const oraciones = texto.split(/(?<=[.;:\n])\s*/)
  for (const [clave, attr] of Object.entries(ATRIBUTOS)) {
    const donde = oraciones.filter((o) => algunPatron(o, attr.patrones))
    if (!donde.length) continue
    // Mencionado solo como "prioridad/preferencia" → condición que suma puntos, no requisito de población.
    const soloPrioridad = donde.every((o) => /prioridad|preferencia|preferentemente|priorizar/.test(o))
    if (GRUPOS.includes(clave) && !soloPrioridad) grupos.push(clave)
    else condiciones[clave] = attr.esperado
  }
  // Si el texto fija edad ≥ 60 se asume población adulta mayor.
  if (edadMin >= 60 && !grupos.includes('adulto_mayor')) grupos.push('adulto_mayor')
  // "adulto mayor" como grupo y edad explícita redundante: no se duplican criterios.
  const criteriosEdad = { edadMin, edadMax }
  if (grupos.includes('adulto_mayor') && edadMin === null && grupos.length === 1) criteriosEdad.edadMin = 60

  const tiposApoyo = Object.entries(TIPOS_APOYO).filter(([, t]) => algunPatron(texto, t.patrones)).map(([k]) => k)
  const requisitos = Object.entries(DOCUMENTOS).filter(([, d]) => algunPatron(texto, d.patrones)).map(([k]) => k)
  const fechas = extraerFechas(texto)

  const programa = {
    nombre,
    dependencia: extraerDependencia(textoOriginal),
    descripcion: extraerDescripcion(textoOriginal, nombre),
    tiposApoyo: tiposApoyo.length ? tiposApoyo : ['servicios'],
    monto: extraerMonto(textoOriginal),
    periodicidad: extraerPeriodicidad(texto),
    criterios: {
      ...criteriosEdad,
      sexo: extraerSexo(texto),
      municipio: extraerMunicipio(textoOriginal),
      grupos,
      condiciones,
    },
    requisitos,
    vigencia: { inicio: fechas.length > 1 ? fechas[0] : '', fin: fechas.length ? fechas[fechas.length - 1] : '' },
    contacto: extraerContacto(textoOriginal),
    palabrasClave: extraerPalabrasClave(texto),
    textoOriginal,
    activo: true,
  }
  programa.preguntas = generarPreguntas(programa)
  programa.confianza = calcularConfianza(programa)
  return programa
}

function calcularConfianza(p) {
  const checks = [
    p.nombre && p.nombre !== 'Programa sin nombre',
    p.descripcion.length > 30,
    p.criterios.grupos.length + Object.keys(p.criterios.condiciones).length > 0,
    p.requisitos.length > 0,
    p.monto !== null || !p.tiposApoyo.includes('economico'),
    !!p.dependencia,
    !!p.criterios.municipio,
  ]
  return Math.round((checks.filter(Boolean).length / checks.length) * 100)
}
