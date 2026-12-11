import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Printer, Download } from 'lucide-react'
import { contenidoQR } from '../lib/qr.js'
import { nombreCompleto } from '../services/comun.js'
import { formatoFecha } from './ui.jsx'

/** Tarjeta de identificación del derechohabiente (tamaño CR80: 85.6 × 54 mm). */
export default function Credencial({ beneficiario: b }) {
  const [qr, setQr] = useState('')
  useEffect(() => {
    QRCode.toDataURL(contenidoQR(b.qrToken), { errorCorrectionLevel: 'M', margin: 1, width: 360, color: { dark: '#4a0f22' } }).then(setQr)
  }, [b.qrToken])

  const descargarQR = () => {
    const a = document.createElement('a')
    a.href = qr
    a.download = `QR-${b.folio}.png`
    a.click()
  }

  return (
    <div>
      <div className="print-area">
        <div className="relative flex overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-slate-200" style={{ width: '85.6mm', height: '54mm' }}>
          <div className="absolute inset-x-0 top-0 h-[11mm] bg-gradient-to-r from-dif-700 to-dif-500 px-3 py-1.5 text-white">
            <p className="text-[7pt] font-semibold uppercase leading-tight tracking-wider opacity-90">Sistema Municipal para el Desarrollo Integral de la Familia</p>
            <p className="text-[9pt] font-bold leading-tight">Credencial de Derechohabiente</p>
          </div>
          <div className="flex w-full gap-2 px-3 pt-[13mm] pb-2">
            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <p className="text-[6pt] font-semibold uppercase text-slate-400">Nombre</p>
                <p className="text-[9pt] font-bold leading-tight text-slate-900">{nombreCompleto(b)}</p>
                <p className="mt-1 text-[6pt] font-semibold uppercase text-slate-400">CURP</p>
                <p className="font-mono text-[7.5pt] text-slate-800">{b.curp || '—'}</p>
                <p className="mt-1 text-[6pt] font-semibold uppercase text-slate-400">Fecha de nacimiento</p>
                <p className="text-[7.5pt] text-slate-800">{formatoFecha(b.fechaNacimiento) || '—'}</p>
              </div>
              <div>
                <p className="text-[6pt] font-semibold uppercase text-slate-400">Folio</p>
                <p className="font-mono text-[11pt] font-bold tracking-wide text-dif-700">{b.folio}</p>
              </div>
            </div>
            <div className="flex flex-col items-center justify-end">
              {qr && <img src={qr} alt={`Código QR de ${b.folio}`} style={{ width: '27mm', height: '27mm' }} />}
              <p className="mt-0.5 text-[5.5pt] text-slate-400">Escanee para identificar</p>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Imprimir credencial</button>
        <button className="btn-secondary" onClick={descargarQR} disabled={!qr}><Download className="h-4 w-4" /> Descargar QR</button>
      </div>
    </div>
  )
}
