/**
 * Contenido del QR: URL hacia la app (#/qr/<token>). Así, cualquier cámara de celular
 * abre directamente la ficha, y el escáner interno también la reconoce.
 * El token es aleatorio: el QR no contiene datos personales.
 */
export const urlBase = () => import.meta.env.VITE_PUBLIC_URL || `${window.location.origin}${window.location.pathname}`

export const contenidoQR = (token) => `${urlBase()}#/qr/${token}`

/** Extrae el token de lo leído por la cámara (URL completa o token suelto). */
export function tokenDesdeLectura(texto = '') {
  const t = texto.trim()
  const m = t.match(/#\/qr\/([a-zA-Z0-9]+)/) || t.match(/^(?:DIF[:|])?([a-f0-9]{32})$/i)
  return m ? m[1] : null
}
