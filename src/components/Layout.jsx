import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Home, UserPlus, ScanLine, Users, ClipboardList, LogOut, Menu, X, HeartHandshake } from 'lucide-react'
import { api } from '../services/api.js'

const LINKS = [
  ['/', 'Inicio', Home],
  ['/alta', 'Alta de derechohabiente', UserPlus],
  ['/escaner', 'Escanear credencial', ScanLine],
  ['/beneficiarios', 'Derechohabientes', Users],
  ['/programas', 'Programas sociales', ClipboardList],
]

export default function Layout({ usuario, onLogout }) {
  const [abierto, setAbierto] = useState(false)
  const nav = (
    <nav className="space-y-1">
      {LINKS.map(([to, texto, Icono]) => (
        <NavLink key={to} to={to} end={to === '/'} onClick={() => setAbierto(false)}
          className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-white/15 text-white' : 'text-dif-100 hover:bg-white/10 hover:text-white'}`}>
          <Icono className="h-4 w-4" /> {texto}
        </NavLink>
      ))}
    </nav>
  )
  const marca = (
    <div className="flex items-center gap-2 text-white">
      <HeartHandshake className="h-7 w-7" />
      <div className="leading-tight"><p className="text-sm font-bold">DIF Municipal</p><p className="text-[11px] text-dif-100">Padrón de derechohabientes</p></div>
    </div>
  )
  const pie = (
    <div className="space-y-2 border-t border-white/15 pt-3 text-xs text-dif-100">
      {api.modo === 'demo' && <p className="rounded bg-amber-400/90 px-2 py-1 font-semibold text-amber-950">Modo demo · datos en este navegador</p>}
      <p>Sesión: <span className="font-semibold text-white">{usuario.username}</span></p>
      <button onClick={onLogout} className="flex items-center gap-2 hover:text-white"><LogOut className="h-3.5 w-3.5" /> Cerrar sesión</button>
    </div>
  )
  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-dif-700 p-4 lg:flex print:hidden">
        <div className="space-y-6">{marca}{nav}</div>{pie}
      </aside>
      <header className="flex items-center justify-between bg-dif-700 px-4 py-3 lg:hidden print:hidden">
        {marca}
        <button onClick={() => setAbierto(!abierto)} className="text-white" aria-label="Menú">{abierto ? <X /> : <Menu />}</button>
      </header>
      {abierto && <div className="space-y-4 bg-dif-700 px-4 pb-4 lg:hidden">{nav}{pie}</div>}
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-8"><Outlet /></main>
    </div>
  )
}
