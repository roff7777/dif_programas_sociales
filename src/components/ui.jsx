import { Loader2 } from 'lucide-react'

export const Spinner = ({ texto = 'Cargando…' }) => (
  <div className="flex items-center gap-2 p-6 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> {texto}</div>
)

export const Alerta = ({ tipo = 'error', children }) => {
  const estilos = { error: 'border-red-200 bg-red-50 text-red-800', ok: 'border-emerald-200 bg-emerald-50 text-emerald-800', info: 'border-sky-200 bg-sky-50 text-sky-800', aviso: 'border-amber-200 bg-amber-50 text-amber-800' }
  return <div className={`rounded-lg border px-4 py-3 text-sm ${estilos[tipo]}`}>{children}</div>
}

export const Campo = ({ label, children, className = '', ayuda }) => (
  <label className={`block ${className}`}>
    <span className="label">{label}</span>
    {children}
    {ayuda && <span className="mt-1 block text-xs text-slate-500">{ayuda}</span>}
  </label>
)

export const Encabezado = ({ titulo, subtitulo, children }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-bold text-slate-900">{titulo}</h1>
      {subtitulo && <p className="mt-1 text-sm text-slate-500">{subtitulo}</p>}
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
)

const ESTADO_ESTILO = {
  elegible: ['bg-emerald-100 text-emerald-800', 'Elegible'],
  posible: ['bg-amber-100 text-amber-800', 'Posible candidato'],
  no_elegible: ['bg-slate-200 text-slate-600', 'No elegible'],
}
export const EstadoBadge = ({ estado }) => {
  const [c, t] = ESTADO_ESTILO[estado]
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c}`}>{t}</span>
}

export const formatoMoneda = (n) => (n == null ? '' : n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }))
export const formatoFecha = (f) => (f ? new Date(f.length === 10 ? f + 'T12:00:00' : f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '')
