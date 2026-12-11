import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { api } from '../services/api.js'
import { Alerta, Spinner } from '../components/ui.jsx'

/** Destino del QR cuando se abre con la cámara nativa del celular. */
export default function QrRedirect() {
  const { token } = useParams()
  const [estado, setEstado] = useState({ cargando: true })
  useEffect(() => {
    api.beneficiarios.porQr(token).then((b) => setEstado({ b })).catch((e) => setEstado({ error: e.message }))
  }, [token])
  if (estado.cargando) return <Spinner texto="Identificando derechohabiente…" />
  if (estado.b) return <Navigate to={`/beneficiarios/${estado.b.id}`} replace />
  return <Alerta>{estado.error || 'Código QR no válido o derechohabiente no encontrado.'}</Alerta>
}
