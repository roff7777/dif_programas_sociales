export const CURP_RE = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{5}[A-Z\d]\d$/

const ESTADOS = { AS: 'Aguascalientes', BC: 'Baja California', BS: 'Baja California Sur', CC: 'Campeche', CL: 'Coahuila', CM: 'Colima', CS: 'Chiapas', CH: 'Chihuahua', DF: 'Ciudad de México', DG: 'Durango', GT: 'Guanajuato', GR: 'Guerrero', HG: 'Hidalgo', JC: 'Jalisco', MC: 'Estado de México', MN: 'Michoacán', MS: 'Morelos', NT: 'Nayarit', NL: 'Nuevo León', OC: 'Oaxaca', PL: 'Puebla', QT: 'Querétaro', QR: 'Quintana Roo', SP: 'San Luis Potosí', SL: 'Sinaloa', SR: 'Sonora', TC: 'Tabasco', TS: 'Tamaulipas', TL: 'Tlaxcala', VZ: 'Veracruz', YN: 'Yucatán', ZS: 'Zacatecas', NE: 'Nacido en el extranjero' }

/** Obtiene fecha de nacimiento, sexo y entidad de nacimiento a partir de la CURP. */
export function datosDeCurp(curp) {
  const c = (curp || '').toUpperCase().trim()
  if (!CURP_RE.test(c)) return null
  const yy = Number(c.slice(4, 6))
  // El carácter 17 es letra para nacidos a partir de 2000
  const siglo = /[A-Z]/.test(c[16]) ? 2000 : 1900
  const fecha = `${siglo + yy}-${c.slice(6, 8)}-${c.slice(8, 10)}`
  return { fechaNacimiento: fecha, sexo: c[10] === 'H' ? 'M' : c[10] === 'M' ? 'F' : 'X', entidadNacimiento: ESTADOS[c.slice(11, 13)] || '' }
}
