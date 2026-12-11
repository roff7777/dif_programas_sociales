import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Shuffle, Save, Loader2 } from 'lucide-react'
import { api } from '../services/api.js'
import { useProgramas } from '../lib/hooks.js'
import { preguntasAleatorias } from '../engine/preguntas.js'
import FormularioDatos, { VACIO } from '../components/FormularioDatos.jsx'
import Pregunta from '../components/Pregunta.jsx'
import { Alerta, Encabezado } from '../components/ui.jsx'

export default function AltaBeneficiario() {
  const navigate = useNavigate()
  const { programas, cargando } = useProgramas()
  const [datos, setDatos] = useState(VACIO)
  const [preguntas, setPreguntas] = useState([])
  const [respuestas, setRespuestas] = useState({})
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)

  // 3 o 4 preguntas al azar, ponderadas por los programas activos
  const barajar = () => setPreguntas(preguntasAleatorias(programas, {}, 3 + Math.round(Math.random())))
  useEffect(() => { if (!cargando) barajar() }, [cargando]) // eslint-disable-line react-hooks/exhaustive-deps

  const guardar = async (e) => {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      const existente = await api.beneficiarios.porCurp(datos.curp)
      if (existente) {
        setError(<>Ya existe un derechohabiente con esa CURP: <Link className="font-semibold underline" to={`/beneficiarios/${existente.id}`}>{existente.folio}</Link></>)
        return
      }
      const perfil = Object.fromEntries(Object.entries(respuestas).filter(([, v]) => v !== undefined))
      const b = await api.beneficiarios.crear({ ...datos, perfil })
      navigate(`/beneficiarios/${b.id}?nuevo=1`)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar}>
      <Encabezado titulo="Alta de derechohabiente" subtitulo="Captura los datos para generar el folio y la credencial con código QR" />
      <div className="space-y-6">
        <div className="card"><FormularioDatos datos={datos} setDatos={setDatos} /></div>
        <div className="card">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-dif-700">Perfilamiento rápido</h3>
              <p className="text-xs text-slate-500">Preguntas al azar para identificar programas sociales que le podrían servir. Son opcionales.</p>
            </div>
            <button type="button" className="btn-ghost" onClick={barajar}><Shuffle className="h-4 w-4" /> Otras preguntas</button>
          </div>
          {!cargando && programas.length === 0 && <Alerta tipo="aviso">No hay programas cargados; se muestran preguntas generales.</Alerta>}
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {preguntas.map((q) => <Pregunta key={q.clave} pregunta={q} valor={respuestas[q.clave]} onChange={(v) => setRespuestas((r) => ({ ...r, [q.clave]: v }))} />)}
          </div>
        </div>
        {error && <Alerta>{error}</Alerta>}
        <div className="flex justify-end">
          <button className="btn-primary px-6 py-3" disabled={guardando}>
            {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Registrar y generar credencial
          </button>
        </div>
      </div>
    </form>
  )
}
