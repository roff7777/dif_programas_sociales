import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Html5Qrcode } from 'html5-qrcode'
import { Camera, CameraOff, ImageUp, Search, UserCheck, RotateCcw } from 'lucide-react'
import { api } from '../services/api.js'
import { tokenDesdeLectura } from '../lib/qr.js'
import { nombreCompleto } from '../services/comun.js'
import { calcularEdad } from '../engine/matching.js'
import { Alerta, Encabezado, formatoFecha } from '../components/ui.jsx'
import { CURP_RE } from '../lib/curp.js'

const LECTOR_ID = 'lector-qr'

/** Busca al derechohabiente a partir de lo leído (QR, folio o CURP). */
async function identificar(texto) {
  const token = tokenDesdeLectura(texto)
  if (token) return api.beneficiarios.porQr(token)
  const t = texto.trim().toUpperCase()
  if (CURP_RE.test(t)) return api.beneficiarios.porCurp(t)
  return api.beneficiarios.porFolio(t)
}

export default function Escaner() {
  const lector = useRef(null)
  const [activa, setActiva] = useState(false)
  const [camaras, setCamaras] = useState([])
  const [camara, setCamara] = useState('')
  const [encontrado, setEncontrado] = useState(null)
  const [error, setError] = useState('')
  const [manual, setManual] = useState('')
  const [buscando, setBuscando] = useState(false)

  useEffect(() => {
    lector.current = new Html5Qrcode(LECTOR_ID, { verbose: false })
    return () => {
      const l = lector.current
      if (l?.isScanning) l.stop().catch(() => {})
    }
  }, [])

  const resolver = async (texto) => {
    setBuscando(true)
    setError('')
    try {
      const b = await identificar(texto)
      if (b) setEncontrado(b)
      else setError('No se encontró ningún derechohabiente con ese código.')
    } catch (e) {
      setError(e.message)
    } finally {
      setBuscando(false)
    }
  }

  const detener = async () => {
    if (lector.current?.isScanning) await lector.current.stop()
    setActiva(false)
  }

  const iniciar = async (idCamara = camara) => {
    setError('')
    setEncontrado(null)
    setActiva(true) // el visor debe estar visible antes de iniciar la cámara
    try {
      if (!camaras.length) {
        const lista = await Html5Qrcode.getCameras()
        setCamaras(lista)
      }
      if (lector.current.isScanning) await lector.current.stop()
      await lector.current.start(
        idCamara ? { deviceId: { exact: idCamara } } : { facingMode: 'environment' },
        { fps: 10, qrbox: (w, h) => { const s = Math.floor(Math.min(w, h) * 0.7); return { width: s, height: s } } },
        async (texto) => { await detener(); resolver(texto) },
        () => {},
      )
    } catch (e) {
      setError(`No fue posible acceder a la cámara (${e?.message || e}). Verifica permisos y que el sitio use HTTPS.`)
      setActiva(false)
    }
  }

  const desdeImagen = async (e) => {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    await detener()
    try { resolver(await lector.current.scanFile(archivo, false)) } catch { setError('No se detectó un código QR en la imagen.') }
    e.target.value = ''
  }

  const edad = encontrado ? calcularEdad(encontrado.fechaNacimiento) : null

  return (
    <div>
      <Encabezado titulo="Escanear credencial" subtitulo="Identifica al derechohabiente con la cámara de la laptop o del celular" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card space-y-4">
          <div id={LECTOR_ID} className={`overflow-hidden rounded-lg bg-slate-900 ${activa ? '' : 'hidden'}`} />
          {!activa && (
            <div className="flex aspect-video flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-slate-400">
              <Camera className="mb-2 h-10 w-10" /><p className="text-sm">Cámara apagada</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {activa
              ? <button className="btn-secondary" onClick={detener}><CameraOff className="h-4 w-4" /> Detener</button>
              : <button className="btn-primary" onClick={() => iniciar()}><Camera className="h-4 w-4" /> Activar cámara</button>}
            <label className="btn-secondary cursor-pointer"><ImageUp className="h-4 w-4" /> Leer desde imagen<input type="file" accept="image/*" className="hidden" onChange={desdeImagen} /></label>
            {camaras.length > 1 && (
              <select className="input w-auto" value={camara} onChange={(e) => { setCamara(e.target.value); iniciar(e.target.value) }}>
                <option value="">Cámara trasera (auto)</option>
                {camaras.map((c) => <option key={c.id} value={c.id}>{c.label || c.id}</option>)}
              </select>
            )}
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) resolver(manual) }}>
            <input className="input" placeholder="O escribe folio (HX-2026-000001) o CURP" value={manual} onChange={(e) => setManual(e.target.value)} />
            <button className="btn-secondary" disabled={buscando}><Search className="h-4 w-4" /></button>
          </form>
        </div>

        <div className="space-y-4">
          {error && <Alerta>{error}</Alerta>}
          {buscando && <Alerta tipo="info">Buscando en la base de datos…</Alerta>}
          {encontrado ? (
            <div className="card border-emerald-200">
              <div className="mb-3 flex items-center gap-2 text-emerald-700"><UserCheck className="h-5 w-5" /><span className="font-semibold">Derechohabiente identificado</span></div>
              <p className="text-xl font-bold text-slate-900">{nombreCompleto(encontrado)}</p>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div><dt className="label">Folio</dt><dd className="font-mono">{encontrado.folio}</dd></div>
                <div><dt className="label">CURP</dt><dd className="font-mono">{encontrado.curp}</dd></div>
                <div><dt className="label">Nacimiento</dt><dd>{formatoFecha(encontrado.fechaNacimiento)} {edad !== null && `(${edad} años)`}</dd></div>
                <div><dt className="label">Teléfono</dt><dd>{encontrado.telefono || '—'}</dd></div>
                <div className="col-span-2"><dt className="label">Domicilio</dt><dd>{[encontrado.calle, encontrado.colonia, encontrado.municipio].filter(Boolean).join(', ')}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to={`/beneficiarios/${encontrado.id}`} className="btn-primary">Ver perfil completo</Link>
                <button className="btn-secondary" onClick={() => iniciar()}><RotateCcw className="h-4 w-4" /> Escanear otro</button>
              </div>
            </div>
          ) : (
            !error && <div className="card text-sm text-slate-500">Coloca el código QR de la credencial frente a la cámara. La identificación es automática.</div>
          )}
        </div>
      </div>
    </div>
  )
}
