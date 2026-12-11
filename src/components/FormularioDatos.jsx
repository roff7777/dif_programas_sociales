import { datosDeCurp } from '../lib/curp.js'
import { Campo } from './ui.jsx'

export const VACIO = { nombre: '', apellidoPaterno: '', apellidoMaterno: '', curp: '', fechaNacimiento: '', sexo: '', telefono: '', email: '', calle: '', colonia: '', municipio: 'Huixquilucan', cp: '', estado: 'Estado de México', notas: '' }

/** Datos generales y domicilio del derechohabiente (alta y edición). */
export default function FormularioDatos({ datos, setDatos }) {
  const set = (k) => (e) => setDatos((d) => ({ ...d, [k]: e.target.value }))
  const setCurp = (e) => {
    const curp = e.target.value.toUpperCase().replace(/\s/g, '').slice(0, 18)
    const extra = datosDeCurp(curp)
    setDatos((d) => ({ ...d, curp, ...(extra ? { fechaNacimiento: extra.fechaNacimiento, sexo: extra.sexo } : {}) }))
  }
  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-3 text-sm font-bold text-dif-700">Datos personales</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo label="Nombre(s) *"><input required className="input" value={datos.nombre} onChange={set('nombre')} /></Campo>
          <Campo label="Apellido paterno *"><input required className="input" value={datos.apellidoPaterno} onChange={set('apellidoPaterno')} /></Campo>
          <Campo label="Apellido materno"><input className="input" value={datos.apellidoMaterno} onChange={set('apellidoMaterno')} /></Campo>
          <Campo label="CURP *" ayuda="Al capturarla se llenan fecha de nacimiento y sexo">
            <input required className="input font-mono uppercase" value={datos.curp} onChange={setCurp} pattern="[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{5}[A-Z\d]\d" title="CURP de 18 caracteres" />
          </Campo>
          <Campo label="Fecha de nacimiento *"><input required type="date" className="input" value={datos.fechaNacimiento} onChange={set('fechaNacimiento')} /></Campo>
          <Campo label="Sexo *">
            <select required className="input" value={datos.sexo} onChange={set('sexo')}>
              <option value="">Seleccione…</option>
              <option value="F">Mujer</option>
              <option value="M">Hombre</option>
              <option value="X">No binario / otro</option>
            </select>
          </Campo>
          <Campo label="Teléfono"><input type="tel" className="input" value={datos.telefono} onChange={set('telefono')} /></Campo>
          <Campo label="Correo electrónico"><input type="email" className="input" value={datos.email} onChange={set('email')} /></Campo>
        </div>
      </section>
      <section>
        <h3 className="mb-3 text-sm font-bold text-dif-700">Domicilio</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo label="Calle y número" className="sm:col-span-2"><input className="input" value={datos.calle} onChange={set('calle')} /></Campo>
          <Campo label="Colonia / localidad"><input className="input" value={datos.colonia} onChange={set('colonia')} /></Campo>
          <Campo label="Municipio *"><input required className="input" value={datos.municipio} onChange={set('municipio')} /></Campo>
          <Campo label="Código postal"><input className="input" inputMode="numeric" maxLength={5} value={datos.cp} onChange={set('cp')} /></Campo>
          <Campo label="Estado"><input className="input" value={datos.estado} onChange={set('estado')} /></Campo>
        </div>
      </section>
    </div>
  )
}
