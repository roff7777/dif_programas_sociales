/**
 * Cloud Code para Back4App (Parse Server).
 * Despliegue: desde la carpeta back4app/ ejecutar `b4a deploy`.
 */
const FOLIO_PREFIX = 'HX'

const CURP_RE = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{5}[A-Z\d]\d$/

/** Siguiente número consecutivo atómico (usa increment de MongoDB). */
async function siguienteConsecutivo(nombre) {
  let contador = await new Parse.Query('Contador').equalTo('nombre', nombre).first({ useMasterKey: true })
  if (!contador) {
    contador = new Parse.Object('Contador')
    contador.set('nombre', nombre)
    contador.set('valor', 0)
    contador.setACL(new Parse.ACL()) // solo master key
    await contador.save(null, { useMasterKey: true })
  }
  contador.increment('valor')
  await contador.save(null, { useMasterKey: true })
  return contador.get('valor')
}

Parse.Cloud.beforeSave('Beneficiario', async (request) => {
  const obj = request.object
  if (!request.master && !request.user) throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Se requiere iniciar sesión')

  const curp = (obj.get('curp') || '').toUpperCase().trim()
  if (curp) {
    if (!CURP_RE.test(curp)) throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'CURP con formato inválido')
    obj.set('curp', curp)
    const q = new Parse.Query('Beneficiario').equalTo('curp', curp)
    if (obj.id) q.notEqualTo('objectId', obj.id)
    if (await q.first({ useMasterKey: true })) throw new Parse.Error(Parse.Error.DUPLICATE_VALUE, 'Ya existe un derechohabiente con esa CURP')
  }

  if (obj.isNew()) {
    const anio = new Date().getFullYear()
    const n = await siguienteConsecutivo(`folio-${anio}`)
    obj.set('folio', `${FOLIO_PREFIX}-${anio}-${String(n).padStart(6, '0')}`)
  } else if (!request.master && (obj.dirty('folio') || obj.dirty('qrToken'))) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'El folio y el código QR no se pueden modificar')
  }
})

Parse.Cloud.beforeSave('ProgramaSocial', async (request) => {
  if (!request.master && !request.user) throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Se requiere iniciar sesión')
  const nombre = (request.object.get('nombre') || '').trim()
  if (!nombre) throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'El programa requiere nombre')
})

/** Reasigna el código QR (p. ej. por credencial extraviada). */
Parse.Cloud.define('regenerarQR', async (request) => {
  if (!request.user) throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Se requiere iniciar sesión')
  const obj = await new Parse.Query('Beneficiario').get(request.params.id, { useMasterKey: true })
  const token = require('crypto').randomUUID().replace(/-/g, '')
  obj.set('qrToken', token)
  await obj.save(null, { useMasterKey: true})
  return token
}, { requireUser: true })
