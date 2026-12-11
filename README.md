# DIF · Padrón de Derechohabientes y Programas Sociales

Aplicación web (React + Vite + Tailwind CSS v4) sobre **Parse Server en Back4App** para el personal de captura del DIF municipal.

## Módulos

| # | Módulo | Ruta |
|---|--------|------|
| 1 | **Alta de derechohabiente** con folio consecutivo (`HX-2026-000001`), credencial imprimible (tamaño CR80) y **código QR único** | `#/alta` |
| 2 | **Escáner QR** con cámara de laptop/celular (también lee desde imagen, folio o CURP) | `#/escaner` |
| 3 | **Carga de programas sociales desde texto**: extractor por patrones que estandariza el programa | `#/programas/nuevo` |
| 4 | **Generación automática de 10–15 preguntas** de perfilamiento por programa | (en el módulo 3) |
| 5 | **3–4 preguntas al azar en el alta** y recomendación de programas al terminar | `#/alta` → perfil |
| 6 | **Consulta y búsqueda** por nombre, folio, CURP, teléfono o colonia | `#/beneficiarios` |
| 7 | **Perfil del derechohabiente** con botón “Buscar programas” y preguntas para afinar | `#/beneficiarios/:id` |

Extras: ficha de programa con “Buscar candidatos” en el padrón, activación/desactivación de programas, carga inicial de 10 programas de Huixquilucan.

## Cómo funciona el algoritmo (`src/engine/`)

- `catalogo.js` — vocabulario estandarizado: ~20 atributos de perfil (madre/padre solo, discapacidad, adulto mayor, ingreso bajo, etc.), cada uno con patrones de texto y una pregunta estándar. Tipos de apoyo, documentos y periodicidades.
- `extractor.js` — texto libre → programa estandarizado: nombre, dependencia, monto (`$3,070`, `3 mil 70 pesos`), periodicidad, rango de edad (distingue la edad del solicitante de la de sus hijos), sexo, municipio de residencia, vigencia, contacto, requisitos, **población objetivo** y **condiciones** (lo mencionado como “prioridad” se trata como condición, no requisito). Devuelve un % de confianza para revisión humana.
- `preguntas.js` — arma 10–15 preguntas: población objetivo (peso 3), condiciones (peso 2), relacionadas y generales (peso 1). Como todas salen del catálogo, una respuesta sirve para todos los programas. También elige preguntas aleatorias ponderadas para el alta.
- `matching.js` — elegibilidad: criterios duros (edad, sexo, municipio), población objetivo (regla OR) y puntaje por condiciones con suavizado bayesiano. Estados: *Elegible*, *Posible candidato* (faltan datos), *No elegible*.

Pruebas: `npm test`.

## Desarrollo local

```bash
npm install
npm run dev
```

Sin `.env` la app corre en **modo demo** (datos en `localStorage`, cualquier usuario entra). Para conectar a Back4App copie `.env.example` a `.env` y llene las llaves.

> La cámara requiere HTTPS (o `localhost`).

## Configuración en Back4App

1. Cree una app en Back4App. En **App Settings → Security & Keys** copie *Application ID* y *JavaScript Key* a `.env`.
2. Cree los usuarios capturistas en el **Dashboard → _User** (username/password). No hay registro público.
3. Despliegue el Cloud Code (folio consecutivo atómico, validación y unicidad de CURP, bloqueo de cambios de folio/QR):
   ```bash
   npm i -g b4a          # CLI de Back4App
   cd back4app && b4a configure accountkey && b4a add   # vincula la carpeta con su app
   ```
4. **Permisos (Class Level Permissions)** — en el Dashboard, para `Beneficiario` y `ProgramaSocial`: quite *Public* y otorgue lectura/escritura solo a *Authenticated* (o a un Role `capturista`). La clase `Contador` solo con master key.
5. Índices recomendados: `Beneficiario.folio`, `Beneficiario.curp`, `Beneficiario.qrToken` (únicos).

## Despliegue (Back4App Web Hosting)

```bash
npm run deploy     # vite build → back4app/public  y  b4a deploy (cloud + public)
```

Active **Server Settings → Web Hosting** y asigne un subdominio (`https://<sub>.b4a.app`). La app usa `HashRouter`, así que no requiere reglas de reescritura. Si el dominio público difiere, defina `VITE_PUBLIC_URL` para que los QR apunten a él.

## Modelo de datos

**Beneficiario**: `folio`, `qrToken` (aleatorio; el QR no contiene datos personales), `nombre`, `apellidoPaterno`, `apellidoMaterno`, `curp`, `fechaNacimiento`, `sexo`, `telefono`, `email`, `calle`, `colonia`, `municipio`, `cp`, `estado`, `perfil` (objeto clave→respuesta), `busqueda` (texto normalizado), `creadoPor`.

**ProgramaSocial**: `nombre`, `dependencia`, `descripcion`, `tiposApoyo[]`, `monto`, `periodicidad`, `criterios{edadMin, edadMax, sexo, municipio, grupos[], condiciones{}}`, `requisitos[]`, `vigencia`, `contacto`, `preguntas[]`, `palabrasClave[]`, `textoOriginal`, `confianza`, `activo`.

## Datos de prueba

`src/data/programasHuixquilucan.js` contiene 10 programas redactados con información pública 2026 del DIF / Gobierno de Huixquilucan (Tarjeta Mamá Soltera, Apoyo Alimentario, Monedero Electrónico, Tarjeta Plateada, Necesidades Especiales, Mejoramiento de Vivienda, Becas, UBR, Atención a Violencia, Emprendimiento). **Son datos de prueba**: validar montos y requisitos contra las convocatorias oficiales (documentos.huixquilucan.gob.mx) antes de operar.
