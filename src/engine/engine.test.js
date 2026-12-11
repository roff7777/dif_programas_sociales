import { describe, it, expect } from 'vitest'
import { extraerPrograma } from './extractor.js'
import { recomendarProgramas, evaluarPrograma } from './matching.js'
import { preguntasAleatorias, MIN_PREGUNTAS, MAX_PREGUNTAS } from './preguntas.js'
import { PROGRAMAS_HUIXQUILUCAN } from '../data/programasHuixquilucan.js'

const programas = PROGRAMAS_HUIXQUILUCAN.map(extraerPrograma)
const porNombre = (n) => programas.find((p) => p.nombre.includes(n))

describe('extractor', () => {
  it('extrae campos de Tarjeta Mamá Soltera', () => {
    const p = porNombre('Mamá Soltera')
    expect(p.monto).toBe(3070)
    expect(p.criterios.sexo).toBe('F')
    expect(p.criterios.municipio).toBe('Huixquilucan')
    expect(p.criterios.grupos).toContain('jefa_familia_sola')
    expect(p.criterios.edadMax).toBeNull() // "hijos menores de 18" no limita la edad de la solicitante
    expect(p.requisitos).toEqual(expect.arrayContaining(['curp', 'ine', 'comprobante_domicilio']))
  })
  it('detecta rango de edad y prioridad como condición', () => {
    const p = porNombre('Emprendimiento')
    expect([p.criterios.edadMin, p.criterios.edadMax]).toEqual([18, 59])
    expect(p.criterios.grupos).not.toContain('jefa_familia_sola')
  })
  it('genera entre 10 y 15 preguntas por programa', () => {
    for (const p of programas) {
      expect(p.preguntas.length).toBeGreaterThanOrEqual(MIN_PREGUNTAS)
      expect(p.preguntas.length).toBeLessThanOrEqual(MAX_PREGUNTAS)
      expect(new Set(p.preguntas.map((q) => q.clave)).size).toBe(p.preguntas.length)
    }
  })
})

describe('matching', () => {
  const madre = { fechaNacimiento: '1992-05-10', sexo: 'F', municipio: 'Huixquilucan', perfil: { jefa_familia_sola: true, hijos_menores: 2, empleo_formal: false, ingreso_bajo: true } }
  it('recomienda Mamá Soltera a una madre sola', () => {
    const r = evaluarPrograma(madre, porNombre('Mamá Soltera'))
    expect(r.estado).toBe('elegible')
  })
  it('excluye Tarjeta Plateada por edad y otro municipio', () => {
    expect(evaluarPrograma(madre, porNombre('Plateada')).estado).toBe('no_elegible')
    expect(evaluarPrograma({ ...madre, municipio: 'Naucalpan' }, porNombre('Mamá Soltera')).estado).toBe('no_elegible')
  })
  it('adulto mayor recibe Tarjeta Plateada como opción', () => {
    const r = recomendarProgramas({ fechaNacimiento: '1950-01-01', sexo: 'M', municipio: 'huixquilucan', perfil: { seguridad_social: false } }, programas)
    expect(r.map((x) => x.programa.nombre)).toContain('Tarjeta Plateada')
    expect(r.map((x) => x.programa.nombre)).not.toContain('Tarjeta Mamá Soltera 2026')
  })
  it('preguntas aleatorias omiten las ya respondidas', () => {
    const qs = preguntasAleatorias(programas, { ingreso_bajo: true }, 4)
    expect(qs).toHaveLength(4)
    expect(qs.map((q) => q.clave)).not.toContain('ingreso_bajo')
  })
})

describe('casos adicionales', () => {
  it('nombre en texto de un solo párrafo', () => {
    const p = extraerPrograma('Programa Pensión para Personas con Discapacidad. La Secretaría de Bienestar otorga $3,300 pesos bimestrales a personas con discapacidad de 0 a 64 años que residan en la Ciudad de México.')
    expect(p.nombre).toBe('Programa Pensión para Personas con Discapacidad')
    expect(p.monto).toBe(3300)
    expect([p.criterios.edadMin, p.criterios.edadMax]).toEqual([0, 64])
    expect(p.criterios.municipio).toBe('Ciudad de México')
  })
  it('no marca elegible con poca evidencia', () => {
    const r = evaluarPrograma({ fechaNacimiento: '1990-01-01', sexo: 'F', municipio: 'Huixquilucan', perfil: { ingreso_bajo: true } }, porNombre('Vivienda'))
    expect(r.estado).toBe('posible')
    expect(r.puntaje).toBeLessThan(100)
  })
})
