import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Pencil, Trash2, Users } from 'lucide-react'
import { api } from '../services/api.js'
import { ATRIBUTOS, DOCUMENTOS, ETIQUETA_TIPO } from '../engine/catalogo.js'
import { evaluarPrograma } from '../engine/matching.js'
import { nombreCompleto } from '../services/comun.js'
import { Alerta, Encabezado, EstadoBadge, Spinner, formatoFecha, formatoMoneda } from '../components/ui.jsx'

const Dato = ({ t, children }) => <div><dt className="label">{t}</dt><dd className="text-sm text-slate-800">{children || '—'}</dd></div>

export default function ProgramaDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [p, setP] = useState(null)
  const [error, setError] = useState('')
  const [candidatos, setCandidatos] = useState(null)

  useEffect(() => { api.programas.obtener(id).then((r) => (r ? setP(r) : setError('Programa no encontrado'))).catch((e) => setError(e.message)) }, [id])

  const buscarCandidatos = async () => {
    setCandidatos('cargando')
    const todos = await api.beneficiarios.buscar('', { limite: 1000 })
    setCandidatos(todos.map((b) => ({ b, r: evaluarPrograma(b, p) })).filter(({ r }) => r.estado !== 'no_elegible').sort((a, b) => b.r.puntaje - a.r.puntaje))
  }
  const eliminar = async () => {
    if (!confirm(`¿Eliminar el programa "${p.nombre}"?`)) return
    await api.programas.eliminar(p.id)
    navigate('/programas')
  }

  if (error) return <Alerta>{error}</Alerta>
  if (!p) return <Spinner />
  const c = p.criterios || {}

  return (
    <div className="space-y-6">
      <Encabezado titulo={p.nombre} subtitulo={p.dependencia}>
        <Link to={`/programas/${p.id}/editar`} className="btn-secondary"><Pencil className="h-4 w-4" /> Editar</Link>
        <button className="btn-ghost text-red-600" onClick={eliminar}><Trash2 className="h-4 w-4" /> Eliminar</button>
      </Encabezado>
      {p.activo === false && <Alerta tipo="aviso">Programa inactivo: no se considera en las recomendaciones.</Alerta>}
      <div className="card space-y-5">
        <p className="text-sm text-slate-700">{p.descripcion}</p>
        <dl className="grid gap-4 sm:grid-cols-4">
          <Dato t="Tipo de apoyo">{p.tiposApoyo?.map((t) => ETIQUETA_TIPO[t]).join(', ')}</Dato>
          <Dato t="Monto">{formatoMoneda(p.monto)} {p.periodicidad}</Dato>
          <Dato t="Edad">{c.edadMin != null || c.edadMax != null ? `${c.edadMin ?? 0} a ${c.edadMax ?? '∞'} años` : 'Sin restricción'}</Dato>
          <Dato t="Sexo">{c.sexo === 'F' ? 'Mujeres' : c.sexo === 'M' ? 'Hombres' : 'Indistinto'}</Dato>
          <Dato t="Residencia">{c.municipio}</Dato>
          <Dato t="Vigencia">{[formatoFecha(p.vigencia?.inicio), formatoFecha(p.vigencia?.fin)].filter(Boolean).join(' – ')}</Dato>
          <Dato t="Contacto">{[p.contacto?.telefono, p.contacto?.url].filter(Boolean).join(' · ')}</Dato>
          <Dato t="Palabras clave">{p.palabrasClave?.join(', ')}</Dato>
        </dl>
        <div>
          <p className="label">Población objetivo</p>
          <div className="flex flex-wrap gap-1.5">{c.grupos?.length ? c.grupos.map((g) => <span key={g} className="chip bg-dif-50 text-dif-700">{ATRIBUTOS[g]?.poblacion}</span>) : <span className="text-sm text-slate-500">Abierta (sin grupo específico)</span>}</div>
        </div>
        <div>
          <p className="label">Condiciones</p>
          <div className="flex flex-wrap gap-1.5">{Object.keys(c.condiciones || {}).map((k) => <span key={k} className="chip">{ATRIBUTOS[k]?.etiqueta}{c.condiciones[k].valor === false ? ': No' : ''}</span>)}</div>
        </div>
        <div>
          <p className="label">Requisitos</p>
          <ul className="list-inside list-disc text-sm text-slate-700">{p.requisitos?.map((r) => <li key={r}>{DOCUMENTOS[r]?.etiqueta}</li>)}</ul>
        </div>
      </div>

      <div className="card">
        <h2 className="mb-3 font-bold text-slate-900">Preguntas de perfilamiento ({p.preguntas?.length})</h2>
        <ol className="list-inside list-decimal space-y-1 text-sm text-slate-700">{p.preguntas?.map((q) => <li key={q.clave}>{q.texto} <span className="text-xs text-slate-400">(peso {q.peso})</span></li>)}</ol>
      </div>

      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-slate-900">Candidatos en el padrón</h2>
          <button className="btn-secondary" onClick={buscarCandidatos}><Users className="h-4 w-4" /> Buscar candidatos</button>
        </div>
        {candidatos === 'cargando' && <Spinner />}
        {Array.isArray(candidatos) && (candidatos.length === 0 ? <p className="text-sm text-slate-500">No hay derechohabientes compatibles.</p> : (
          <ul className="divide-y divide-slate-100">
            {candidatos.map(({ b, r }) => (
              <li key={b.id} className="flex items-center justify-between py-2">
                <Link to={`/beneficiarios/${b.id}`} className="text-sm font-medium hover:text-dif-700">{nombreCompleto(b)} <span className="font-mono text-xs text-slate-400">{b.folio}</span></Link>
                <span className="flex items-center gap-2"><EstadoBadge estado={r.estado} /><b className="text-sm">{r.puntaje}%</b></span>
              </li>
            ))}
          </ul>
        ))}
      </div>

      <details className="card">
        <summary className="cursor-pointer text-sm font-semibold text-slate-700">Texto original</summary>
        <pre className="mt-3 whitespace-pre-wrap text-xs text-slate-600">{p.textoOriginal}</pre>
      </details>
    </div>
  )
}
