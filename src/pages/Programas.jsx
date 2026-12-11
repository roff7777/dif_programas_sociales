import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Download, Loader2 } from 'lucide-react'
import { api } from '../services/api.js'
import { useProgramas } from '../lib/hooks.js'
import { extraerPrograma } from '../engine/extractor.js'
import { ATRIBUTOS, ETIQUETA_TIPO } from '../engine/catalogo.js'
import { PROGRAMAS_HUIXQUILUCAN } from '../data/programasHuixquilucan.js'
import { Alerta, Encabezado, Spinner, formatoMoneda } from '../components/ui.jsx'

export default function Programas() {
  const { programas, cargando, error, recargar } = useProgramas()
  const [importando, setImportando] = useState(false)
  const [mensaje, setMensaje] = useState('')

  const cargaInicial = async () => {
    setImportando(true)
    const existentes = new Set(programas.map((p) => p.nombre.toLowerCase()))
    let n = 0
    try {
      for (const texto of PROGRAMAS_HUIXQUILUCAN) {
        const p = extraerPrograma(texto)
        if (existentes.has(p.nombre.toLowerCase())) continue
        await api.programas.crear(p)
        n++
      }
      setMensaje(`Se cargaron ${n} programas de Huixquilucan (${PROGRAMAS_HUIXQUILUCAN.length - n} ya existían).`)
      await recargar()
    } catch (e) { setMensaje(`Error: ${e.message}`) } finally { setImportando(false) }
  }

  const alternarActivo = async (p) => { await api.programas.actualizar(p.id, { activo: p.activo === false }); recargar() }

  return (
    <div>
      <Encabezado titulo="Programas sociales" subtitulo="Catálogo estandarizado de programas y sus criterios">
        <button className="btn-secondary" onClick={cargaInicial} disabled={importando}>
          {importando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Carga inicial Huixquilucan
        </button>
        <Link to="/programas/nuevo" className="btn-primary"><Plus className="h-4 w-4" /> Cargar desde texto</Link>
      </Encabezado>
      {mensaje && <div className="mb-4"><Alerta tipo={mensaje.startsWith('Error') ? 'error' : 'ok'}>{mensaje}</Alerta></div>}
      {error && <Alerta>{error}</Alerta>}
      {cargando ? <Spinner /> : programas.length === 0 ? (
        <div className="card text-center text-sm text-slate-500">No hay programas. Usa “Carga inicial Huixquilucan” para cargar 10 programas de prueba basados en información pública 2026.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {programas.map((p) => (
            <div key={p.id} className={`card flex flex-col ${p.activo === false ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <Link to={`/programas/${p.id}`} className="font-semibold text-slate-900 hover:text-dif-700">{p.nombre}</Link>
                <label className="flex shrink-0 items-center gap-1 text-xs text-slate-500">
                  <input type="checkbox" checked={p.activo !== false} onChange={() => alternarActivo(p)} /> Activo
                </label>
              </div>
              <p className="text-xs text-slate-500">{p.dependencia}</p>
              <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.descripcion}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.tiposApoyo?.map((t) => <span key={t} className="chip bg-dif-50 text-dif-700">{ETIQUETA_TIPO[t]}</span>)}
                {p.criterios?.grupos?.map((g) => <span key={g} className="chip">{ATRIBUTOS[g]?.poblacion}</span>)}
                {p.criterios?.sexo && <span className="chip">{p.criterios.sexo === 'F' ? 'Mujeres' : 'Hombres'}</span>}
                {(p.criterios?.edadMin != null || p.criterios?.edadMax != null) && <span className="chip">{p.criterios.edadMin ?? 0}–{p.criterios.edadMax ?? '∞'} años</span>}
              </div>
              <div className="mt-auto flex justify-between pt-3 text-xs text-slate-500">
                <span>{p.preguntas?.length || 0} preguntas de perfilamiento</span>
                <span className="font-semibold text-slate-700">{formatoMoneda(p.monto)} {p.periodicidad}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
