import { Plus, Trash2, RefreshCw } from 'lucide-react'
import { ATRIBUTOS, GRUPOS, TIPOS_APOYO, DOCUMENTOS } from '../engine/catalogo.js'
import { generarPreguntas, crearPregunta, MIN_PREGUNTAS, MAX_PREGUNTAS } from '../engine/preguntas.js'
import { Campo } from './ui.jsx'

const Chip = ({ activo, onClick, children }) => (
  <button type="button" onClick={onClick}
    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${activo ? 'border-dif-600 bg-dif-600 text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-dif-500'}`}>
    {children}
  </button>
)

const alternar = (lista, v) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v])

/** Formulario de revisión/edición del programa estandarizado que produjo el extractor. */
export default function EditorPrograma({ programa: p, onChange }) {
  const set = (k, v) => onChange({ ...p, [k]: v })
  const setCriterio = (k, v, regenerar = false) => {
    const nuevo = { ...p, criterios: { ...p.criterios, [k]: v } }
    if (regenerar) {
      // Conserva textos editados de las preguntas que se mantienen
      const textos = Object.fromEntries(p.preguntas.map((q) => [q.clave, q.texto]))
      nuevo.preguntas = generarPreguntas(nuevo).map((q) => ({ ...q, texto: textos[q.clave] || q.texto }))
    }
    onChange(nuevo)
  }
  const numero = (v) => (v === '' ? null : Number(v))
  const condiciones = p.criterios.condiciones || {}
  const disponibles = Object.keys(ATRIBUTOS).filter((k) => !ATRIBUTOS[k].derivado && !p.preguntas.some((q) => q.clave === k))
  const nPreg = p.preguntas.length

  return (
    <div className="space-y-6">
      <section className="grid gap-4 2xl:grid-cols-2">
        <Campo label="Nombre del programa" className="sm:col-span-2"><input className="input" value={p.nombre} onChange={(e) => set('nombre', e.target.value)} /></Campo>
        <Campo label="Dependencia responsable"><input className="input" value={p.dependencia} onChange={(e) => set('dependencia', e.target.value)} /></Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo label="Monto (MXN)"><input type="number" className="input" value={p.monto ?? ''} onChange={(e) => set('monto', numero(e.target.value))} /></Campo>
          <Campo label="Periodicidad">
            <select className="input" value={p.periodicidad} onChange={(e) => set('periodicidad', e.target.value)}>
              {['', 'mensual', 'bimestral', 'trimestral', 'semestral', 'anual', 'pago único'].map((x) => <option key={x} value={x}>{x || '—'}</option>)}
            </select>
          </Campo>
        </div>
        <Campo label="Descripción" className="sm:col-span-2"><textarea rows={3} className="input" value={p.descripcion} onChange={(e) => set('descripcion', e.target.value)} /></Campo>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-bold text-dif-700">Criterios de elegibilidad</h3>
        <div className="grid grid-cols-2 gap-4 2xl:grid-cols-4">
          <Campo label="Edad mínima"><input type="number" className="input" value={p.criterios.edadMin ?? ''} onChange={(e) => setCriterio('edadMin', numero(e.target.value))} /></Campo>
          <Campo label="Edad máxima"><input type="number" className="input" value={p.criterios.edadMax ?? ''} onChange={(e) => setCriterio('edadMax', numero(e.target.value))} /></Campo>
          <Campo label="Sexo">
            <select className="input" value={p.criterios.sexo || ''} onChange={(e) => setCriterio('sexo', e.target.value || null)}>
              <option value="">Indistinto</option><option value="F">Mujeres</option><option value="M">Hombres</option>
            </select>
          </Campo>
          <Campo label="Municipio de residencia"><input className="input" value={p.criterios.municipio} onChange={(e) => setCriterio('municipio', e.target.value)} /></Campo>
        </div>
        <p className="label mt-4">Población objetivo (debe pertenecer al menos a una)</p>
        <div className="flex flex-wrap gap-2">
          {GRUPOS.map((g) => <Chip key={g} activo={p.criterios.grupos.includes(g)} onClick={() => setCriterio('grupos', alternar(p.criterios.grupos, g), true)}>{ATRIBUTOS[g].poblacion}</Chip>)}
        </div>
        <p className="label mt-4">Condiciones socioeconómicas (suman puntaje)</p>
        <div className="flex flex-wrap gap-2">
          {Object.keys(ATRIBUTOS).filter((k) => !GRUPOS.includes(k)).map((k) => (
            <Chip key={k} activo={k in condiciones} onClick={() => {
              const c = { ...condiciones }
              if (k in c) delete c[k]; else c[k] = ATRIBUTOS[k].esperado
              setCriterio('condiciones', c, true)
            }}>{ATRIBUTOS[k].etiqueta}</Chip>
          ))}
        </div>
      </section>

      <section className="grid gap-6 2xl:grid-cols-2">
        <div>
          <p className="label">Tipo de apoyo</p>
          <div className="flex flex-wrap gap-2">{Object.entries(TIPOS_APOYO).map(([k, t]) => <Chip key={k} activo={p.tiposApoyo.includes(k)} onClick={() => set('tiposApoyo', alternar(p.tiposApoyo, k))}>{t.etiqueta}</Chip>)}</div>
        </div>
        <div>
          <p className="label">Requisitos documentales</p>
          <div className="flex flex-wrap gap-2">{Object.entries(DOCUMENTOS).map(([k, d]) => <Chip key={k} activo={p.requisitos.includes(k)} onClick={() => set('requisitos', alternar(p.requisitos, k))}>{d.etiqueta}</Chip>)}</div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Campo label="Vigencia desde"><input type="date" className="input" value={p.vigencia.inicio} onChange={(e) => set('vigencia', { ...p.vigencia, inicio: e.target.value })} /></Campo>
          <Campo label="Vigencia hasta"><input type="date" className="input" value={p.vigencia.fin} onChange={(e) => set('vigencia', { ...p.vigencia, fin: e.target.value })} /></Campo>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Campo label="Teléfono"><input className="input" value={p.contacto.telefono} onChange={(e) => set('contacto', { ...p.contacto, telefono: e.target.value })} /></Campo>
          <Campo label="Sitio web"><input className="input" value={p.contacto.url} onChange={(e) => set('contacto', { ...p.contacto, url: e.target.value })} /></Campo>
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-dif-700">
            Preguntas de perfilamiento <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${nPreg < MIN_PREGUNTAS || nPreg > MAX_PREGUNTAS ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{nPreg} de {MIN_PREGUNTAS}–{MAX_PREGUNTAS}</span>
          </h3>
          <button type="button" className="btn-ghost" onClick={() => set('preguntas', generarPreguntas(p))}><RefreshCw className="h-4 w-4" /> Regenerar</button>
        </div>
        <ol className="space-y-2">
          {p.preguntas.map((q, i) => (
            <li key={q.clave} className="flex items-start gap-2">
              <span className="mt-2 w-6 text-right text-xs font-semibold text-slate-400">{i + 1}.</span>
              <div className="flex-1">
                <input className="input" value={q.texto} onChange={(e) => set('preguntas', p.preguntas.map((x) => (x.clave === q.clave ? { ...x, texto: e.target.value } : x)))} />
                <p className="mt-0.5 text-[11px] text-slate-400">{ATRIBUTOS[q.clave]?.etiqueta} · {q.tipo === 'num' ? 'numérica' : 'sí/no'} · peso {q.peso} · {q.origen}</p>
              </div>
              <button type="button" className="btn-ghost px-2" onClick={() => set('preguntas', p.preguntas.filter((x) => x.clave !== q.clave))} aria-label="Quitar"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ol>
        {nPreg < MAX_PREGUNTAS && disponibles.length > 0 && (
          <div className="mt-3 flex items-center gap-2">
            <Plus className="h-4 w-4 text-slate-400" />
            <select className="input w-auto" value="" onChange={(e) => e.target.value && set('preguntas', [...p.preguntas, crearPregunta(e.target.value, 1, 'manual')])}>
              <option value="">Agregar pregunta del catálogo…</option>
              {disponibles.map((k) => <option key={k} value={k}>{ATRIBUTOS[k].etiqueta}</option>)}
            </select>
          </div>
        )}
      </section>
    </div>
  )
}
