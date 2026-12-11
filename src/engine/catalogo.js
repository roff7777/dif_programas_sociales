/**
 * Catálogo estandarizado de atributos de perfil.
 *
 * Es el "vocabulario" común entre programas sociales y derechohabientes:
 *  - El extractor busca los `patrones` en el texto de un programa para saber qué
 *    condiciones exige (p. ej. "madres solteras" → jefa_familia_sola = true).
 *  - Cada atributo tiene una pregunta estándar; la respuesta del derechohabiente se
 *    guarda en beneficiario.perfil[clave] y se compara con lo que pide el programa.
 *
 * tipo: 'bool' (Sí/No), 'num' (número), 'opcion' (lista).
 * esperado: valor que debe tener el derechohabiente para cumplir. op: eq | gte | lte.
 */
export const ATRIBUTOS = {
  adulto_mayor: {
    etiqueta: 'Adulto mayor (60+)',
    tipo: 'bool',
    derivado: true, // se calcula con la fecha de nacimiento, no se pregunta
    pregunta: '¿Tiene 60 años o más?',
    patrones: [/adult[oa]s? mayores/, /personas? mayores(?! de edad)/, /tercera edad/, /60 a[nñ]os (o|y) m[aá]s/, /tarjeta plateada/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['enfermedad_cronica', 'seguridad_social', 'discapacidad'],
    poblacion: 'Adultos mayores',
  },
  joven: {
    etiqueta: 'Joven (12 a 29 años)',
    tipo: 'bool',
    derivado: true,
    pregunta: '¿Tiene entre 12 y 29 años?',
    patrones: [/j[oó]venes/, /juventud/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['estudiante', 'empleo_formal'],
    poblacion: 'Jóvenes',
  },
  jefa_familia_sola: {
    etiqueta: 'Madre/padre solo(a) jefe(a) de familia',
    tipo: 'bool',
    pregunta: '¿Es usted madre o padre que sostiene solo(a) a su familia (jefe(a) de familia sin pareja)?',
    patrones: [/madres? solteras?/, /padres? solteros?/, /jefas? de familia/, /jefes? de familia/, /monoparental/, /mam[aá] soltera/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['hijos_menores', 'ingreso_bajo', 'empleo_formal', 'seguridad_social'],
    poblacion: 'Madres y padres solos',
  },
  hijos_menores: {
    etiqueta: 'Hijos menores de 18 años a su cargo',
    tipo: 'num',
    pregunta: '¿Cuántas hijas o hijos menores de 18 años tiene a su cargo?',
    patrones: [/hij[oa]s? menores/, /hij[oa]s? de (entre )?\d+/, /menores de edad a su cargo/, /hij[oa]s? en edad escolar/],
    esperado: { op: 'gte', valor: 1 },
    relacionados: ['jefa_familia_sola', 'ingreso_bajo'],
    poblacion: 'Familias con hijos menores',
  },
  discapacidad: {
    etiqueta: 'Persona con discapacidad',
    tipo: 'bool',
    pregunta: '¿Usted o algún integrante de su hogar vive con alguna discapacidad?',
    patrones: [/discapacidad/, /necesidades especiales/, /capacidades diferentes/, /movilidad reducida/, /aparatos? ortop[eé]dicos?/, /sillas? de ruedas/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['cuidador', 'enfermedad_cronica', 'seguridad_social'],
    poblacion: 'Personas con discapacidad',
  },
  enfermedad_cronica: {
    etiqueta: 'Enfermedad crónica',
    tipo: 'bool',
    pregunta: '¿Usted padece alguna enfermedad crónica (diabetes, hipertensión, cáncer, renal, etc.)?',
    patrones: [/enfermedad(es)? cr[oó]nicas?/, /diabetes/, /hipertensi[oó]n/, /c[aá]ncer/, /insuficiencia renal/, /enfermedad(es)? degenerativas?/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['seguridad_social', 'discapacidad'],
    poblacion: 'Personas con enfermedad crónica',
  },
  embarazo: {
    etiqueta: 'Embarazo o lactancia',
    tipo: 'bool',
    pregunta: '¿Se encuentra embarazada o en periodo de lactancia?',
    patrones: [/embarazad[ao]s?/, /gestaci[oó]n/, /lactancia/, /mujeres gestantes/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['seguridad_social', 'ingreso_bajo'],
    poblacion: 'Mujeres embarazadas o en lactancia',
  },
  estudiante: {
    etiqueta: 'Estudiante',
    tipo: 'bool',
    pregunta: '¿Usted (o la persona solicitante) estudia actualmente en una escuela pública?',
    patrones: [/estudiantes?/, /alumn[oa]s?/, /becas?/, /inscrit[oa]s? en (una )?escuela/, /nivel (b[aá]sico|medio superior|superior)/, /escuelas? p[uú]blicas?/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['promedio', 'ingreso_bajo'],
    poblacion: 'Estudiantes',
  },
  promedio: {
    etiqueta: 'Promedio escolar ≥ 8',
    tipo: 'bool',
    pregunta: '¿Su promedio escolar más reciente es de 8.0 o más?',
    patrones: [/promedio/, /aprovechamiento escolar/, /excelencia acad[eé]mica/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['estudiante'],
    poblacion: 'Estudiantes con buen aprovechamiento',
  },
  empleo_formal: {
    etiqueta: 'Cuenta con empleo formal',
    tipo: 'bool',
    pregunta: '¿Cuenta actualmente con un empleo formal (con contrato y prestaciones)?',
    patrones: [/desemplead[oa]s?/, /sin empleo/, /sin trabajo/, /trabajo fijo/, /empleo formal/, /buscadores? de empleo/, /p[eé]rdida (de|del) empleo/],
    esperado: { op: 'eq', valor: false },
    relacionados: ['ingreso_bajo', 'seguridad_social', 'emprendimiento'],
    poblacion: 'Personas sin empleo formal',
  },
  ingreso_bajo: {
    etiqueta: 'Ingreso familiar bajo',
    tipo: 'bool',
    pregunta: '¿El ingreso mensual total de su hogar es menor a dos salarios mínimos (aprox. $16,800)?',
    patrones: [/bajos? ingresos?/, /ingresos? (menor|inferior)/, /pobreza/, /vulnerabilidad/, /marginaci[oó]n/, /escasos recursos/, /situaci[oó]n vulnerable/, /estudio socioecon[oó]mico/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['seguridad_social', 'vivienda_precaria', 'dependientes'],
    poblacion: 'Hogares de bajos ingresos',
  },
  inseguridad_alimentaria: {
    etiqueta: 'Inseguridad alimentaria',
    tipo: 'bool',
    pregunta: 'En los últimos 3 meses, ¿algún integrante de su hogar dejó de comer o comió menos por falta de dinero?',
    patrones: [/alimentari[oa]s?/, /despensas?/, /canasta b[aá]sica/, /nutrici[oó]n/, /desayunos?/, /comedores?/, /desnutrici[oó]n/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['ingreso_bajo', 'dependientes', 'hijos_menores'],
    poblacion: 'Hogares con carencia alimentaria',
  },
  vivienda_precaria: {
    etiqueta: 'Vivienda con carencias',
    tipo: 'bool',
    pregunta: '¿Su vivienda tiene carencias (piso de tierra, techo de lámina, sin tinaco/cisterna o agua caliente)?',
    patrones: [/vivienda/, /tinacos?/, /cisternas?/, /calentador(es)? solar(es)?/, /impermeabilizante/, /piso firme/, /techos?/, /materiales? de construcci[oó]n/, /mejoramiento/, /pintura/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['vivienda_propia', 'ingreso_bajo'],
    poblacion: 'Hogares con carencias en la vivienda',
  },
  vivienda_propia: {
    etiqueta: 'Vivienda propia',
    tipo: 'bool',
    pregunta: '¿La vivienda donde habita es propia (o está a su nombre)?',
    patrones: [/vivienda propia/, /propietari[oa]s?/, /acreditar la propiedad/, /escrituras?/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['vivienda_precaria'],
    poblacion: 'Propietarios de vivienda',
  },
  indigena: {
    etiqueta: 'Pertenece a pueblo indígena',
    tipo: 'bool',
    pregunta: '¿Se considera parte de un pueblo o comunidad indígena, o habla alguna lengua indígena?',
    patrones: [/ind[ií]genas?/, /pueblos? originarios?/, /lengua materna/, /otom[ií]/, /mazahua/, /n[aá]huatl/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['ingreso_bajo'],
    poblacion: 'Población indígena',
  },
  violencia: {
    etiqueta: 'Víctima de violencia',
    tipo: 'bool',
    pregunta: '¿Ha vivido o vive alguna situación de violencia familiar o de género?',
    patrones: [/violencia/, /v[ií]ctimas?/, /maltrato/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['jefa_familia_sola'],
    poblacion: 'Víctimas de violencia',
  },
  cuidador: {
    etiqueta: 'Cuidador(a) de un familiar',
    tipo: 'bool',
    pregunta: '¿Se dedica al cuidado de un familiar enfermo, adulto mayor o con discapacidad?',
    patrones: [/cuidador(a|es)?/, /cuidado de personas/, /a cargo de (una )?persona con/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['discapacidad', 'empleo_formal'],
    poblacion: 'Personas cuidadoras',
  },
  seguridad_social: {
    etiqueta: 'Cuenta con seguridad social',
    tipo: 'bool',
    pregunta: '¿Cuenta con seguridad social (IMSS, ISSSTE, ISSEMyM, PEMEX, etc.)?',
    patrones: [/seguridad social/, /no (sea|ser|est[eé]n?) derechohabientes? del (imss|issste|issemym)/, /sin acceso a (servicios de )?salud/],
    esperado: { op: 'eq', valor: false },
    relacionados: ['empleo_formal', 'ingreso_bajo'],
    poblacion: 'Personas sin seguridad social',
  },
  otro_programa: {
    etiqueta: 'Recibe otro apoyo gubernamental',
    tipo: 'bool',
    pregunta: '¿Actualmente recibe algún otro apoyo económico de gobierno (federal, estatal o municipal)?',
    patrones: [/no (ser|sea|estar|est[eé]) beneficiari[oa]s? de (otro|alg[uú]n) programa/, /no recibir (otro|alg[uú]n) apoyo/],
    esperado: { op: 'eq', valor: false },
    relacionados: ['ingreso_bajo'],
    poblacion: 'Personas sin otros apoyos',
  },
  emprendimiento: {
    etiqueta: 'Tiene o quiere iniciar un negocio',
    tipo: 'bool',
    pregunta: '¿Tiene un pequeño negocio o le interesa iniciar uno (autoempleo)?',
    patrones: [/emprend/, /autoempleo/, /negocios?/, /proyectos? productivos?/, /microempresa/, /capacitaci[oó]n para el (empleo|trabajo)/],
    esperado: { op: 'eq', valor: true },
    relacionados: ['empleo_formal', 'ingreso_bajo'],
    poblacion: 'Emprendedores',
  },
  dependientes: {
    etiqueta: 'Dependientes económicos',
    tipo: 'num',
    pregunta: '¿Cuántas personas dependen económicamente de usted?',
    patrones: [/dependientes? econ[oó]micos?/],
    esperado: { op: 'gte', valor: 2 },
    relacionados: ['ingreso_bajo'],
    poblacion: 'Hogares con dependientes',
  },
}

/**
 * Atributos que definen una POBLACIÓN OBJETIVO (grupo). Si el programa los menciona,
 * el derechohabiente debe pertenecer a al menos uno de ellos (regla OR).
 * El resto son CONDICIONES socioeconómicas que suman/restan puntaje.
 */
export const GRUPOS = ['adulto_mayor', 'joven', 'jefa_familia_sola', 'discapacidad', 'enfermedad_cronica', 'embarazo', 'estudiante', 'indigena', 'violencia', 'cuidador']

/** Preguntas socioeconómicas generales que se usan para completar el set de un programa. */
export const ATRIBUTOS_GENERALES = ['ingreso_bajo', 'seguridad_social', 'dependientes', 'otro_programa', 'vivienda_precaria', 'empleo_formal', 'inseguridad_alimentaria', 'enfermedad_cronica', 'discapacidad', 'hijos_menores']

/** Tipos de apoyo estandarizados. */
export const TIPOS_APOYO = {
  economico: { etiqueta: 'Económico', patrones: [/\$\s?\d/, /pesos/, /apoyo econ[oó]mico/, /transferencia/, /monedero/, /tarjeta/, /dep[oó]sito/] },
  alimentario: { etiqueta: 'Alimentario', patrones: [/despensas?/, /alimentari/, /desayunos?/, /canasta/, /comedor/] },
  vivienda: { etiqueta: 'Vivienda', patrones: [/vivienda/, /tinacos?/, /cisternas?/, /calentador/, /impermeabilizante/, /materiales? de construcci[oó]n/, /pintura/] },
  salud: { etiqueta: 'Salud', patrones: [/salud/, /m[eé]dic[oa]s?/, /rehabilitaci[oó]n/, /terapias?/, /lentes/, /aparatos? (auditivos?|ortop[eé]dicos?)/, /consultas?/, /medicamentos?/] },
  educacion: { etiqueta: 'Educación', patrones: [/becas?/, /educaci[oó]n/, /escolar/, /[uú]tiles/, /uniformes?/] },
  empleo: { etiqueta: 'Empleo / capacitación', patrones: [/capacitaci[oó]n/, /empleo/, /autoempleo/, /talleres?/, /proyectos? productivos?/] },
  especie: { etiqueta: 'En especie', patrones: [/en especie/, /kits?\b/, /aparatos?/, /sillas? de ruedas/, /bastones?/, /andaderas?/, /cobijas?/] },
  servicios: { etiqueta: 'Servicios / asesoría', patrones: [/asesor[ií]a/, /atenci[oó]n psicol[oó]gica/, /jur[ií]dic/, /orientaci[oó]n/] },
}

/** Documentos/requisitos estandarizados. */
export const DOCUMENTOS = {
  curp: { etiqueta: 'CURP', patrones: [/curp/] },
  ine: { etiqueta: 'Identificación oficial (INE)', patrones: [/\bine\b/, /identificaci[oó]n oficial/, /credencial (para votar|de elector)/] },
  comprobante_domicilio: { etiqueta: 'Comprobante de domicilio', patrones: [/comprobante de domicilio/] },
  acta_nacimiento: { etiqueta: 'Acta de nacimiento', patrones: [/acta de nacimiento/, /actas de nacimiento/] },
  certificado_discapacidad: { etiqueta: 'Certificado de discapacidad', patrones: [/certificado (m[eé]dico )?de discapacidad/, /constancia (m[eé]dica )?de discapacidad/] },
  constancia_estudios: { etiqueta: 'Constancia de estudios', patrones: [/constancia de estudios/, /boleta/, /comprobante de inscripci[oó]n/] },
  estudio_socioeconomico: { etiqueta: 'Estudio socioeconómico', patrones: [/estudio socioecon[oó]mico/] },
  fotografia: { etiqueta: 'Fotografía', patrones: [/fotograf[ií]as?/] },
  comprobante_ingresos: { etiqueta: 'Comprobante de ingresos', patrones: [/comprobante de ingresos/, /constancia de ingresos/] },
  receta_medica: { etiqueta: 'Diagnóstico o receta médica', patrones: [/diagn[oó]stico m[eé]dico/, /receta m[eé]dica/, /constancia m[eé]dica/] },
}

export const PERIODICIDADES = {
  mensual: [/mensual(es|mente)?/, /cada mes/],
  bimestral: [/bimestral(es|mente)?/, /cada dos meses/],
  trimestral: [/trimestral(es|mente)?/],
  semestral: [/semestral(es|mente)?/],
  anual: [/anual(es|mente)?/, /una vez al a[nñ]o/],
  'pago único': [/[uú]nica (vez|ocasi[oó]n)/, /pago [uú]nico/, /por [uú]nica/],
}

export const ETIQUETA_TIPO = Object.fromEntries(Object.entries(TIPOS_APOYO).map(([k, v]) => [k, v.etiqueta]))
