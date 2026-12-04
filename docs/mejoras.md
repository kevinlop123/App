# Auditoría y mejoras

> **Estado al 2026-12-04.** Esta auditoría es del 2026-11-17 y no se ha rehecho. Desde entonces: el respaldo automático ya existe (diario, R2, 30 días); las pruebas viven ahora en `tests/` (45 archivos, aunque muchas dependen de rutas locales); y el cobro de suscripción está construido pero apagado. Los números de líneas y tamaños de archivo de abajo son de aquella fecha. El resto de los hallazgos no se ha vuelto a revisar.

Fecha: 2026-11-17. Alcance: `worker.src.js` (1366 líneas), `admin.html` (1177), `landing.html` (155), `sw.js`, `schema.sql`.
Método: barridos automáticos de patrones (SQL, aislamiento por empresa, cabeceras, accesibilidad, rendimiento) y lectura de los endpoints críticos. No se leyó cada línea una por una; el código está muy compacto.

## Lo que ya está bien
- Aislamiento por empresa: los 40 puntos de entrada con `id` externo verifican `company_id` (`owns()` o consulta con `company_id`).
- SQL siempre parametrizado; lo interpolado son nombres de columna de listas fijas.
- Sesión con SameSite=Lax, comprobación de origen en métodos que escriben, firma del webhook de Stripe, tokens de 144 bits, límite de intentos de login, cabeceras `nosniff`, `frame-ancestors none`.
- Sin `console.log`, sin `transition:all`, sin `outline:none`, `prefers-reduced-motion` respetado, fechas con `toLocaleDateString`.

## Prioridad alta
| # | Hallazgo | Por qué importa | Arreglo |
|---|---|---|---|
| 1 | `boot()` lee `settings` con `like 'jd:%'` y `like 'qx:%'` **sin filtrar por empresa** | Cada carga escanea las filas de todas las empresas; se vuelve lenta al crecer y mezcla datos ajenos en memoria (no los muestra) | Guardar `days` en `jobs` y `tax/fee/dep` en `quotes` como columnas |
| 2 | `boot()` llama `ensureCloses` (escribe en la base) en **cada** carga | Escrituras en lecturas; carga lenta y más costo | Ejecutarlo una vez al día por empresa (ajuste con marca de fecha) o con un trigger programado |
| 3 | `boot()` carga todo el historial sin límite (clientes, trabajos, pagos, materiales, cotizaciones) | Con años de datos el arranque pesa MB | Cargar el último año y paginar lo demás |
| 4 | Fotos y recibos en base64 dentro de D1 (`job_photos.data`, `mat_receipts.data`, `companies.logo`) | Crece rápido la base y hay límite por fila | Mover a R2 y guardar solo la clave |
| 5 | Sin trabajo programado: sesiones, `rate` y `resets` vencidos nunca se borran | La base crece sin fin | Cron diario de limpieza |
| 6 | Sin modo sin conexión; `sw.js` no guarda nada | El trabajador en un sótano sin señal no puede marcar entrada | Cola local que reintenta al volver la señal |
| 7 | Las pruebas de cierres, ubicación, avisos y mapas viven en `/tmp`, no en el repo | Se pueden perder y no corren antes de cada push | Copiarlas a `tests/` |

## Prioridad media
| # | Hallazgo | Arreglo |
|---|---|---|
| 8 | CSP sin `script-src`; hay manejadores `onclick=` en línea (45) | Pasar a eventos delegados y activar CSP con nonce |
| 9 | PBKDF2 con 100 000 iteraciones (límite de Cloudflare) | Mantener, apoyado en el límite de intentos; añadir verificación en dos pasos más adelante |
| 10 | Fuente Onest por `@import` de Google: bloquea el render y envía IP a Google | Alojarla en el propio Worker y precargarla |
| 11 | Accesibilidad: 2 manejadores de teclado, hoja modal sin trampa de foco ni devolución del foco, `aria-live` solo en 2 sitios, 25 `input` frente a 19 `label` | Foco atrapado en `#sheet`, `aria-modal`, etiquetas en todos los campos |
| 12 | Texto pequeño: 27 usos de 10–12 px; `#94a3b8` como texto (contraste ~2.6:1, no cumple AA) en 5 sitios | Mínimo 12–13 px y `#64748b` para texto |
| 13 | Landing: sin `canonical`, sin datos estructurados, `og:image` es el ícono (cuadrado) | Imagen 1200×630 y JSON-LD |
| 14 | Un solo `worker.js` de 996 KB y `admin.html` de 217 KB en una pieza | Dividir el panel en módulos cargados bajo demanda (mapa, nómina, ajustes) |
| 15 | Sin migraciones de base de datos | Carpeta `migrations/` numerada y script que las aplica |
| 16 | Interfaz solo en español; textos del cliente final en en/es | Diccionario de textos (i18n) si se vende a otros mercados |

## Funciones que faltan o conviene
1. **Nómina con horas aprobadas** del cierre semanal (hoy no las usa).
2. **Cobro de suscripción** a las empresas (Stripe Billing) y plan de prueba.
3. **Recordatorios de pago** y de cotización sin respuesta.
4. **Exportar y borrar** todos los datos de una empresa.
5. **Respaldo automático** de la base.
6. **Rutas del día**: orden sugerido de visitas con el mapa.
7. **Registro de actividad** (quién cambió qué) y permisos más finos que owner/worker.
8. **Panel de salud**: errores recientes, correos y SMS fallidos.
9. **Cotización por plantillas** de servicio y fotos antes/después en la factura.
10. **Reseñas**: enlace automático a Google al cobrar.

## Orden recomendado
1. Esta semana: #1, #2, #5, #7 (rápidos y quitan riesgo).
2. Antes de vender: #4, #6, nómina con horas aprobadas, suscripción, exportar/borrar, respaldo.
3. Después: #8, #10–#14, rutas del día, reseñas.
