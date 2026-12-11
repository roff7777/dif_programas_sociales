import { useState } from 'react'
import { HeartHandshake, Loader2 } from 'lucide-react'
import { api } from '../services/api.js'
import { Alerta, Campo } from '../components/ui.jsx'

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    setCargando(true)
    try { onLogin(await api.auth.login(username, password)) } catch (err) { setError(err.message || 'No se pudo iniciar sesión') } finally { setCargando(false) }
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-dif-700 to-dif-500 p-4">
      <form onSubmit={enviar} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow-xl">
        <div className="flex flex-col items-center gap-2 text-center">
          <HeartHandshake className="h-10 w-10 text-dif-600" />
          <h1 className="text-xl font-bold text-slate-900">Padrón de Derechohabientes</h1>
          <p className="text-sm text-slate-500">Sistema Municipal DIF · Acceso para personal de captura</p>
        </div>
        {api.modo === 'demo' && <Alerta tipo="aviso">Modo demo: no hay credenciales de Back4App configuradas. Escribe cualquier usuario para entrar.</Alerta>}
        {error && <Alerta>{error}</Alerta>}
        <Campo label="Usuario"><input className="input" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus /></Campo>
        <Campo label="Contraseña"><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required={api.modo !== 'demo'} /></Campo>
        <button className="btn-primary w-full" disabled={cargando}>{cargando && <Loader2 className="h-4 w-4 animate-spin" />} Entrar</button>
      </form>
    </div>
  )
}
