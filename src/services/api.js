/**
 * Punto único de acceso a datos. Usa Back4App si hay credenciales; si no, modo demo (localStorage).
 */
import { localBackend } from './localBackend.js'
import { parseBackend, iniciarParse } from './parseBackend.js'

const env = import.meta.env
const hayParse = Boolean(env.VITE_PARSE_APP_ID && env.VITE_PARSE_JS_KEY)

if (hayParse) {
  iniciarParse({ appId: env.VITE_PARSE_APP_ID, jsKey: env.VITE_PARSE_JS_KEY, serverURL: env.VITE_PARSE_SERVER_URL || 'https://parseapi.back4app.com/' })
}

export const api = hayParse ? parseBackend : localBackend
