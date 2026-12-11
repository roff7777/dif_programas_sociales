import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, UserPlus } from 'lucide-react'
import { api } from '../services/api.js'
import { nombreCompleto } from '../services/comun.js'
import { calcularEdad } from '../engine/matching.js'
import { Alerta, Encabezado, Spinner, formatoFecha } from '../components/ui.jsx'

export default function Beneficiarios() {
  const [q, setQ] = useState('')
  const [lista, setLista] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setCargando(true)
    const t = setTimeout(() => {
      api.beneficiarios.buscar(q, { limite: 100 })
        .then((r) => { setLista(r); setError('') })
        .catch((e) => setError(e.message))
        .finally(() => setCargando(false))
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div>
      <Encabezado titulo="Derechohabientes" subtitulo="Consulta y búsqueda en el padrón">
        <Link to="/alta" className="btn-primary"><UserPlus className="h-4 w-4" /> Nuevo</Link>
      </Encabezado>
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input className="input pl-9" placeholder="Buscar por nombre, apellidos, folio, CURP, teléfono o colonia" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      </div>
      {error && <Alerta>{error}</Alerta>}
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="px-4 py-3">Folio</th><th className="px-4 py-3">Nombre</th><th className="px-4 py-3">CURP</th><th className="px-4 py-3">Edad</th><th className="px-4 py-3">Colonia</th><th className="px-4 py-3">Alta</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lista.map((b) => (
              <tr key={b.id} className="hover:bg-dif-50">
                <td className="px-4 py-3 font-mono text-xs"><Link to={`/beneficiarios/${b.id}`} className="text-dif-700 hover:underline">{b.folio}</Link></td>
                <td className="px-4 py-3 font-medium"><Link to={`/beneficiarios/${b.id}`}>{nombreCompleto(b)}</Link></td>
                <td className="px-4 py-3 font-mono text-xs">{b.curp}</td>
                <td className="px-4 py-3">{calcularEdad(b.fechaNacimiento) ?? '—'}</td>
                <td className="px-4 py-3">{b.colonia}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{formatoFecha(b.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {cargando && <Spinner texto="Buscando…" />}
        {!cargando && lista.length === 0 && <p className="p-6 text-center text-sm text-slate-500">Sin resultados.</p>}
      </div>
    </div>
  )
}
