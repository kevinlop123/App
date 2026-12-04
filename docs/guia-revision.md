# Guía del repositorio para quien revise la app

Revisado el 2026-12-04.

## Qué es y cómo está armada

OPERIX es una app web instalable (PWA) para pequeños negocios de servicios: clientes, cotizaciones, trabajos, equipo y horas, facturas y cobros. Corre completa en un solo Cloudflare Worker, sin servidor propio. El nombre es provisional y va a cambiar.

- **Backend:** un Worker de Cloudflare en JavaScript (`worker.src.js`, unas 1,760 líneas).
- **Base de datos:** Cloudflare D1 (SQLite), 24 tablas. Cada dato pertenece a una empresa (`company_id`), así que varias empresas comparten la app sin verse entre sí.
- **Pantallas:** HTML y JavaScript sin framework: `admin.html` (la app), `landing.html` (página pública), `staff.html` (panel interno de soporte).
- **Servicios externos:** Stripe (cobros), Resend (correo), Twilio (SMS), Google y Microsoft (inicio de sesión), Workers AI (asistente) y R2 (respaldos).
- **Estado:** en pruebas con un usuario real. El cobro de suscripciones está construido pero apagado.

## Mapa del repositorio

Para leer el código, empieza por `worker.src.js` y `admin.html`. `worker.js` es un archivo generado: no se edita ni se revisa a mano.

| Archivo o carpeta | Qué contiene |
| --- | --- |
| `worker.src.js` | Código fuente del servidor: rutas, reglas de negocio, correo, cobros, IA, respaldos. **Aquí está la lógica.** |
| `admin.html` | La app que usan el dueño y el equipo (1,871 líneas de HTML, CSS y JS). |
| `landing.html` | Página pública de presentación y precios. |
| `staff.html` | Panel interno: empresas, soporte, planes y respaldos. Solo para cuentas autorizadas. |
| `sw.js` | Service worker: instalación como app y avisos push. |
| `schema.sql` | Estructura de la base de datos (24 tablas e índices). |
| `build.py` | Une el código y las páginas en `worker.js` y lo empaqueta con esbuild. |
| `worker.js` | **Generado.** Es lo que Cloudflare ejecuta; va en el repositorio porque el despliegue lo usa. |
| `wrangler.toml` | Configuración de Cloudflare: base de datos, IA, bucket de respaldos y tarea diaria. |
| `docs/` | Documentación: arquitectura con diagramas, API, diccionario de datos, glosario, requisitos, operación, lanzamiento, mejoras. |
| `tests/` | 45 archivos de prueba automática. |
| `package.json` | Dependencias de compilación: `esbuild` y `pdf-lib`. |
| `icon.png` | Ícono de la app. |
| `.gitignore` | Excluye copias de respaldo, `.env`, `.dev.vars` y `node_modules`. |

Si solo van a leer un documento, que sea [arquitectura.md](arquitectura.md): trae el diagrama de componentes, el flujo de un trabajo (desde que el cliente pide hasta que paga) y los estados de un trabajo.

## Cómo se construye y se publica

1. Se edita el código fuente (`worker.src.js`, `admin.html`, etc.).
2. `python3 build.py` incrusta las páginas en el Worker y genera `worker.js`.
3. Se sube todo a `main`, incluido `worker.js`. Cloudflare detecta el cambio y despliega solo.

- **Base de datos:** no hay sistema de migraciones. Los cambios se escriben en `schema.sql` y se aplican a mano en producción antes de subir el código que los usa.
- **Respaldo:** una tarea programada (cada día a las 08:00 UTC) copia la base a un bucket R2 y conserva 30 días.
- **Interruptores:** el cobro de suscripciones se enciende con las variables `BILLING_ENFORCE` y `BILLING_CHECKOUT`. Sin ellas, la app es gratuita y sin límites.

## Cómo probarla

- **La forma más fácil:** pedir una cuenta de demostración al dueño. La app en vivo es `operix-app.kevinlopezkevin71.workers.dev`.
- **Pruebas automáticas:** las principales son `e2e.mjs` (119 comprobaciones del servidor), `ui.mjs` (interfaz en navegador) y `oauth.mjs` (inicio de sesión social, 23). Hay también pruebas de permisos por rol, de ataques (`atk*.mjs`), de privacidad (`worker-privacy.mjs`) y de accesibilidad (`a11y-audit.mjs`).
- **Límite importante:** corren contra un servidor local con una base simulada (`tests/local-server-t.js`), pero 39 de los 45 archivos apuntan a rutas de la máquina del desarrollador (por ejemplo `/tmp/seed.mjs`). En otra computadora hay que ajustar esas rutas. Todavía no existe `npm test`.

## Qué revisar con ojo crítico

**Secretos.** Se buscaron claves de Stripe, Google y llaves privadas en los archivos y en todo el historial de git, y no hay ninguna real. Las de `tests/` son falsas (`sk_test_fake`). La única clave en `wrangler.toml` es la **publicable** de Stripe en modo de prueba, que es pública por diseño. Los secretos reales viven en las variables de Cloudflare, no en el repositorio (lista en [operacion.md](operacion.md)).

**Seguridad por diseño.** Contraseñas con sal y hash, sesiones con vencimiento, límite de intentos (tabla `rate`), aislamiento por empresa en cada consulta y permisos por rol (dueño, oficina, trabajador, inspector).

**Puntos débiles conocidos:**

- Los archivos principales son muy grandes (más de 1,700 líneas cada uno), lo que dificulta revisarlos.
- No hay migraciones de base de datos: se aplican a mano.
- Las fotos y los recibos se guardan como texto en la base (`job_photos.data`), lo que no escala a muchos clientes.
- `package.json` conserva el nombre `lee-ops` y un script de prueba vacío.
- La auditoría de [mejoras.md](mejoras.md) es del 2026-11-17 y no se ha rehecho.
