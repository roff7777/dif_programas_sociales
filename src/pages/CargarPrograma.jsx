import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Wand2, Save, Loader2, FileText } from 'lucide-react'
import { api } from '../services/api.js'
import { extraerPrograma } from '../engine/extractor.js'
import { PROGRAMAS_HUIXQUILUCAN } from '../data/programasHuixquilucan.js'
import EditorPrograma from '../components/EditorPrograma.jsx'
import { Alerta, Encabezado, Spinner } from '../components/ui.jsx'

export default function CargarPrograma() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [texto, setTexto] = useState('')
  const [programa, setPrograma] = useState(null)
  const [cargando, setCargando] = useState(Boolean(id))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    api.programas.obtener(id).then((p) => { setPrograma(p); setTexto(p?.textoOriginal || '') }).catch((e) => setError(e.message)).finally(() => setCargando(false))
  }, [id])

  const analizar = () => {
    const nuevo = extraerPrograma(texto)
    // Al re-analizar un programa existente se conserva su id y estado
    setPrograma(programa ? { ...nuevo, id: programa.id, activo: programa.activo } : nuevo)
  }

  const guardar = async () => {
    setGuardando(true)
    setError('')
    try {
      const guardado = id ? await api.programas.actualizar(id, { ...programa, textoOriginal: texto }) : await api.programas.crear({ ...programa, textoOriginal: texto })
      navigate(`/programas/${guardado.id}`)
    } catch (e) { setError(e.message) } finally { setGuardando(false) }
  }

  if (cargando) return <Spinner />

  return (
    <div>
      <Encabezado titulo={id ? 'Editar programa social' : 'Cargar programa social'} subtitulo="Pega el texto de la convocatoria o reglas de operación; el algoritmo identifica criterios, requisitos y genera preguntas de perfilamiento" />
      <div className="grid gap-6 xl:grid-cols-[2fr_3fr]">
        <div className="card h-fit space-y-3">
          <div className="flex items-center justify-between">
            <span className="label">Texto del programa</span>
            <select className="input w-auto text-xs" value="" onChange={(e) => e.target.value !== '' && setTexto(PROGRAMAS_HUIXQUILUCAN[e.target.value])}>
              <option value="">Usar ejemplo…</option>
              {PROGRAMAS_HUIXQUILUCAN.map((t, i) => <option key={i} value={i}>{t.split('\n')[0]}</option>)}
            </select>
          </div>
          <textarea rows={18} className="input font-mono text-xs" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej. Tarjeta Mamá Soltera 2026. El DIF abre el registro para madres solteras con hijos menores de 18 años que residan en el municipio…" />
          <button className="btn-primary w-full" onClick={analizar} disabled={texto.trim().length < 30}><Wand2 className="h-4 w-4" /> Analizar texto</button>
        </div>

        <div className="card">
          {!programa ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center text-slate-400">
              <FileText className="mb-2 h-10 w-10" />
              <p className="text-sm">El resultado del análisis aparecerá aquí para revisión antes de guardarlo.</p>
            </div>
          ) : (
            <>
              {programa.confianza != null && (
                <div className="mb-5">
                  <div className="mb-1 flex justify-between text-xs"><span className="font-semibold text-slate-600">Confianza de la extracción</span><span className="font-bold">{programa.confianza}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full ${programa.confianza >= 80 ? 'bg-emerald-500' : programa.confianza >= 50 ? 'bg-amber-400' : 'bg-red-400'}`} style={{ width: `${programa.confianza}%` }} /></div>
                  <p className="mt-1 text-xs text-slate-500">Revisa y corrige los campos antes de guardar.</p>
                </div>
              )}
              <EditorPrograma programa={programa} onChange={setPrograma} />
              {error && <div className="mt-4"><Alerta>{error}</Alerta></div>}
              <div className="mt-6 flex justify-end">
                <button className="btn-primary px-6 py-3" onClick={guardar} disabled={guardando || !programa.nombre}>
                  {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Guardar programa
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
