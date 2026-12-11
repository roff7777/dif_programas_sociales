import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Sparkles, Pencil, Save, X, ListChecks, Loader2 } from 'lucide-react'
import { api } from '../services/api.js'
import { useProgramas } from '../lib/hooks.js'
import { nombreCompleto } from '../services/comun.js'
import { ATRIBUTOS } from '../engine/catalogo.js'
import { crearPregunta } from '../engine/preguntas.js'
import { calcularEdad, recomendarProgramas, preguntasParaAfinar } from '../engine/matching.js'
import Credencial from '../components/Credencial.jsx'
import FormularioDatos, { VACIO } from '../components/FormularioDatos.jsx'
import Pregunta from '../components/Pregunta.jsx'
import ResultadosProgramas from '../components/ResultadosProgramas.jsx'
import { Alerta, Encabezado, Spinner, formatoFecha } from '../components/ui.jsx'

const SEXO = { F: 'Mujer', M: 'Hombre', X: 'No binario / otro' }
const mostrarValor = (clave, v) => (ATRIBUTOS[clave]?.tipo === 'num' ? String(v) : v ? 'Sí' : 'No')

export default function PerfilBeneficiario() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const esNuevo = params.get('nuevo') === '1'
  const { programas } = useProgramas()
  const [b, setB] = useState(null)
  const [error, setError] = useState('')
  const [editando, setEditando] = useState(false)
  const [datos, setDatos] = useState(null)
  const [editandoPerfil, setEditandoPerfil] = useState(false)
  const [respuestas, setRespuestas] = useState({})
  const [buscado, setBuscado] = useState(esNuevo)
  const [verNoElegibles, setVerNoElegibles] = useState(false)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    api.beneficiarios.obtener(id).then((r) => (r ? setB(r) : setError('Derechohabiente no encontrado'))).catch((e) => setError(e.message))
  }, [id])

  const resultados = useMemo(
    () => (b && buscado ? recomendarProgramas(b, programas, { incluirNoElegibles: verNoElegibles }) : []),
    [b, programas, buscado, verNoElegibles],
  )
  const afinar = useMemo(() => preguntasParaAfinar(resultados.filter((r) => r.estado !== 'no_elegible')), [resultados])

  if (error) return <Alerta>{error}</Alerta>
  if (!b) return <Spinner />

  const actualizar = async (cambios) => {
    setGuardando(true)
    try { setB(await api.beneficiarios.actualizar(b.id, cambios)); return true } catch (e) { setError(e.message); return false } finally { setGuardando(false) }
  }
  const guardarDatos = async (e) => {
    e.preventDefault()
    // Solo campos editables (folio y QR no se modifican)
    const cambios = Object.fromEntries(Object.keys(VACIO).map((k) => [k, datos[k] ?? '']))
    if (await actualizar(cambios)) setEditando(false)
  }
  const guardarRespuestas = async () => {
    const perfil = { ...(b.perfil || {}) }
    for (const [k, v] of Object.entries(respuestas)) { if (v === undefined) delete perfil[k]; else perfil[k] = v }
    if (await actualizar({ perfil })) { setRespuestas({}); setEditandoPerfil(false) }
  }
  const valor = (clave) => (clave in respuestas ? respuestas[clave] : b.perfil?.[clave])
  const responder = (clave) => (v) => setRespuestas((r) => ({ ...r, [clave]: v }))

  const edad = calcularEdad(b.fechaNacimiento)
  const respondidas = Object.entries(b.perfil || {}).filter(([k, v]) => ATRIBUTOS[k] && v !== undefined && v !== null)
  const todasLasPreguntas = Object.keys(ATRIBUTOS).filter((k) => !ATRIBUTOS[k].derivado).map((k) => crearPregunta(k, 1, 'perfil'))
  const hayCambios = Object.keys(respuestas).length > 0

  return (
    <div>
      {esNuevo && <div className="mb-4"><Alerta tipo="ok">Derechohabiente registrado con el folio <b className="font-mono">{b.folio}</b>. Ya puedes imprimir su credencial.</Alerta></div>}
      <Encabezado titulo={nombreCompleto(b)} subtitulo={`Folio ${b.folio} · Alta ${formatoFecha(b.createdAt)}`}>
        {!editando && <button className="btn-secondary" onClick={() => { setDatos(b); setEditando(true) }}><Pencil className="h-4 w-4" /> Editar datos</button>}
      </Encabezado>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="card">
          {editando ? (
            <form onSubmit={guardarDatos}>
              <FormularioDatos datos={datos} setDatos={setDatos} />
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" className="btn-ghost" onClick={() => setEditando(false)}><X className="h-4 w-4" /> Cancelar</button>
                <button className="btn-primary" disabled={guardando}><Save className="h-4 w-4" /> Guardar</button>
              </div>
            </form>
          ) : (
            <dl className="grid gap-4 text-sm sm:grid-cols-3">
              <div><dt className="label">CURP</dt><dd className="font-mono">{b.curp}</dd></div>
              <div><dt className="label">Fecha de nacimiento</dt><dd>{formatoFecha(b.fechaNacimiento)} {edad !== null && `(${edad} años)`}</dd></div>
              <div><dt className="label">Sexo</dt><dd>{SEXO[b.sexo] || '—'}</dd></div>
              <div><dt className="label">Teléfono</dt><dd>{b.telefono || '—'}</dd></div>
              <div className="sm:col-span-2"><dt className="label">Correo</dt><dd>{b.email || '—'}</dd></div>
              <div className="sm:col-span-3"><dt className="label">Domicilio</dt><dd>{[b.calle, b.colonia, b.cp && `C.P. ${b.cp}`, b.municipio, b.estado].filter(Boolean).join(', ') || '—'}</dd></div>
            </dl>
          )}
        </div>
        <div className="card"><Credencial beneficiario={b} /></div>
      </div>

      {/* Perfil socioeconómico */}
      <div className="card mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-bold text-slate-900"><ListChecks className="h-5 w-5 text-dif-600" /> Perfil socioeconómico</h2>
          {editandoPerfil ? (
            <div className="flex gap-2">
              <button className="btn-ghost" onClick={() => { setRespuestas({}); setEditandoPerfil(false) }}>Cancelar</button>
              <button className="btn-primary" onClick={guardarRespuestas} disabled={guardando}><Save className="h-4 w-4" /> Guardar respuestas</button>
            </div>
          ) : (
            <button className="btn-secondary" onClick={() => setEditandoPerfil(true)}><Pencil className="h-4 w-4" /> Responder / editar</button>
          )}
        </div>
        {editandoPerfil ? (
          <div className="grid gap-3 md:grid-cols-2">
            {todasLasPreguntas.map((q) => <Pregunta key={q.clave} compacta pregunta={q} valor={valor(q.clave)} onChange={responder(q.clave)} />)}
          </div>
        ) : respondidas.length ? (
          <div className="flex flex-wrap gap-2">
            {respondidas.map(([k, v]) => <span key={k} className="chip">{ATRIBUTOS[k].etiqueta}: <b>{mostrarValor(k, v)}</b></span>)}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Sin respuestas de perfilamiento todavía.</p>
        )}
      </div>

      {/* Programas sociales */}
      <div className="card mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-bold text-slate-900"><Sparkles className="h-5 w-5 text-dif-600" /> Programas sociales que le corresponden</h2>
          <div className="flex items-center gap-3">
            {buscado && (
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={verNoElegibles} onChange={(e) => setVerNoElegibles(e.target.checked)} /> Mostrar no elegibles
              </label>
            )}
            <button className="btn-primary" onClick={() => setBuscado(true)}><Sparkles className="h-4 w-4" /> Buscar programas</button>
          </div>
        </div>
        {!buscado && <p className="text-sm text-slate-500">Presiona “Buscar programas” para evaluar su perfil contra los {programas.length} programas cargados.</p>}
        {buscado && programas.length === 0 && <Alerta tipo="aviso">No hay programas sociales cargados.</Alerta>}
        {buscado && programas.length > 0 && (
          <div className="space-y-5">
            {afinar.length > 0 && !editandoPerfil && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="mb-3 text-sm font-semibold text-amber-900">Afina el resultado respondiendo estas preguntas:</p>
                <div className="grid gap-3 md:grid-cols-2">
                  {afinar.map((q) => <Pregunta key={q.clave} compacta pregunta={q} valor={valor(q.clave)} onChange={responder(q.clave)} />)}
                </div>
                <div className="mt-3 flex justify-end">
                  <button className="btn-primary" onClick={guardarRespuestas} disabled={!hayCambios || guardando}>
                    {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Guardar y recalcular
                  </button>
                </div>
              </div>
            )}
            <ResultadosProgramas resultados={resultados} />
          </div>
        )}
      </div>
    </div>
  )
}
