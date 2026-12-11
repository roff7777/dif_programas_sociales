import { useCallback, useEffect, useState } from 'react'
import { api } from '../services/api.js'

/** Carga la lista de programas sociales. */
export function useProgramas() {
  const [programas, setProgramas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const recargar = useCallback(async () => {
    setCargando(true)
    try { setProgramas(await api.programas.listar()); setError('') } catch (e) { setError(e.message) } finally { setCargando(false) }
  }, [])
  useEffect(() => { recargar() }, [recargar])
  return { programas, cargando, error, recargar }
}
