import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { UserPlus, ScanLine, Users, ClipboardList } from 'lucide-react'
import { api } from '../services/api.js'
import { useProgramas } from '../lib/hooks.js'
import { nombreCompleto } from '../services/comun.js'
import { Encabezado, formatoFecha } from '../components/ui.jsx'

const ACCIONES = [
  ['/alta', 'Alta de derechohabiente', 'Registrar y emitir credencial con QR', UserPlus],
  ['/escaner', 'Escanear credencial', 'Identificar con la cámara', ScanLine],
  ['/beneficiarios', 'Consultar padrón', 'Buscar por nombre, folio o CURP', Users],
  ['/programas/nuevo', 'Cargar programa social', 'Analizar texto de convocatoria', ClipboardList],
]

export default function Inicio() {
  const { programas } = useProgramas()
  const [total, setTotal] = useState(null)
  const [recientes, setRecientes] = useState([])
  useEffect(() => {
    api.beneficiarios.contar().then(setTotal).catch(() => setTotal(0))
    api.beneficiarios.buscar('', { limite: 6 }).then(setRecientes).catch(() => {})
  }, [])
  return (
    <div>
      <Encabezado titulo="Bienvenido(a)" subtitulo="Registro e identificación de derechohabientes y vinculación con programas sociales" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="card"><p className="text-xs font-semibold uppercase text-slate-500">Derechohabientes registrados</p><p className="mt-1 text-3xl font-bold text-dif-700">{total ?? '—'}</p></div>
        <div className="card"><p className="text-xs font-semibold uppercase text-slate-500">Programas sociales activos</p><p className="mt-1 text-3xl font-bold text-dif-700">{programas.filter((p) => p.activo !== false).length}</p></div>
      </div>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ACCIONES.map(([to, t, d, Icono]) => (
          <Link key={to} to={to} className="card group transition hover:border-dif-200 hover:shadow-md">
            <Icono className="mb-3 h-8 w-8 text-dif-600" />
            <p className="font-semibold text-slate-900 group-hover:text-dif-700">{t}</p>
            <p className="text-sm text-slate-500">{d}</p>
          </Link>
        ))}
      </div>
      {programas.length === 0 && (
        <div className="card mb-8 border-amber-200 bg-amber-50 text-sm text-amber-900">
          Aún no hay programas sociales cargados. Ve a <Link className="font-semibold underline" to="/programas">Programas sociales</Link> para hacer la carga inicial de Huixquilucan.
        </div>
      )}
      <h2 className="mb-3 text-lg font-bold text-slate-900">Registros recientes</h2>
      <div className="card divide-y divide-slate-100 p-0">
        {recientes.length === 0 && <p className="p-5 text-sm text-slate-500">Sin registros todavía.</p>}
        {recientes.map((b) => (
          <Link key={b.id} to={`/beneficiarios/${b.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50">
            <span className="font-medium text-slate-800">{nombreCompleto(b)}</span>
            <span className="font-mono text-xs text-slate-500">{b.folio} · {formatoFecha(b.createdAt)}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
