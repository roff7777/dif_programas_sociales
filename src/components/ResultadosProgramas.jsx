import { Link } from 'react-router-dom'
import { CheckCircle2, XCircle, HelpCircle } from 'lucide-react'
import { EstadoBadge, formatoMoneda } from './ui.jsx'
import { ETIQUETA_TIPO } from '../engine/catalogo.js'

/** Lista de programas recomendados para un derechohabiente con su explicación. */
export default function ResultadosProgramas({ resultados }) {
  if (!resultados.length) return <p className="text-sm text-slate-500">No se encontraron programas compatibles con la información disponible.</p>
  return (
    <ul className="space-y-3">
      {resultados.map(({ programa: p, estado, puntaje, certeza, motivos, bloqueos, preguntasPendientes }) => (
        <li key={p.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <Link to={`/programas/${p.id}`} className="font-semibold text-slate-900 hover:text-dif-700">{p.nombre}</Link>
              <p className="text-xs text-slate-500">{[p.dependencia, p.tiposApoyo?.map((t) => ETIQUETA_TIPO[t]).join(' · '), p.monto ? formatoMoneda(p.monto) : '', p.periodicidad].filter(Boolean).join(' — ')}</p>
            </div>
            <div className="flex items-center gap-3">
              <EstadoBadge estado={estado} />
              <div className="text-right">
                <p className="text-lg font-bold text-slate-900">{puntaje}%</p>
                <p className="text-[10px] uppercase text-slate-400">certeza {certeza}%</p>
              </div>
            </div>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full ${estado === 'elegible' ? 'bg-emerald-500' : estado === 'posible' ? 'bg-amber-400' : 'bg-slate-400'}`} style={{ width: `${puntaje}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            {motivos.map((m) => <span key={m} className="chip bg-emerald-50 text-emerald-700"><CheckCircle2 className="h-3 w-3" />{m}</span>)}
            {bloqueos.map((m) => <span key={m} className="chip bg-red-50 text-red-700"><XCircle className="h-3 w-3" />{m}</span>)}
            {preguntasPendientes.length > 0 && <span className="chip bg-amber-50 text-amber-700"><HelpCircle className="h-3 w-3" />{preguntasPendientes.length} preguntas sin responder</span>}
          </div>
        </li>
      ))}
    </ul>
  )
}
