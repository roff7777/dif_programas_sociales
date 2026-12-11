import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { api } from './services/api.js'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Inicio from './pages/Inicio.jsx'
import AltaBeneficiario from './pages/AltaBeneficiario.jsx'
import Escaner from './pages/Escaner.jsx'
import QrRedirect from './pages/QrRedirect.jsx'
import Beneficiarios from './pages/Beneficiarios.jsx'
import PerfilBeneficiario from './pages/PerfilBeneficiario.jsx'
import Programas from './pages/Programas.jsx'
import CargarPrograma from './pages/CargarPrograma.jsx'
import ProgramaDetalle from './pages/ProgramaDetalle.jsx'

export default function App() {
  const [usuario, setUsuario] = useState(() => api.auth.actual())
  if (!usuario) return <Login onLogin={setUsuario} />
  const salir = async () => { await api.auth.logout(); setUsuario(null) }
  return (
    <Routes>
      <Route element={<Layout usuario={usuario} onLogout={salir} />}>
        <Route index element={<Inicio />} />
        <Route path="alta" element={<AltaBeneficiario />} />
        <Route path="escaner" element={<Escaner />} />
        <Route path="qr/:token" element={<QrRedirect />} />
        <Route path="beneficiarios" element={<Beneficiarios />} />
        <Route path="beneficiarios/:id" element={<PerfilBeneficiario />} />
        <Route path="programas" element={<Programas />} />
        <Route path="programas/nuevo" element={<CargarPrograma />} />
        <Route path="programas/:id/editar" element={<CargarPrograma />} />
        <Route path="programas/:id" element={<ProgramaDetalle />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
