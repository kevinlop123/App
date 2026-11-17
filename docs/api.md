# Rutas

## Públicas
| Ruta | Uso |
|---|---|
| `/`, `/login`, `/forgot`, `/reset`, `/terms`, `/privacy` | Páginas |
| `/admin` | App (requiere sesión) |
| `POST /auth/login, signup, logout, logout-all, forgot, reset` | Sesión |
| `GET /auth/oauth/{google,microsoft}` y `/callback` | Inicio de sesión social |
| `/q/<token>` y `/respond` | Cotización pública, firmar o rechazar |
| `/i/<token>`, `/pdf` | Factura pública y PDF |
| `/request/<token>` | Formulario de solicitud de servicio |
| `POST /stripe/webhook` | Pagos |
| `/push/latest`, `/m/manifest.webmanifest`, `/m/icon.png`, `/admin/sw.js` | PWA |

## API de administración (`/api/admin/<recurso>[/<id>[/<acción>]]`)
Requiere cookie de sesión. Todo se filtra por la empresa de la sesión.

| Recurso | Notas |
|---|---|
| `bootstrap` | Carga inicial (datos, cierres propios o todos) |
| `cfg` | Configuración; claves: trade, quote_valid_days, default_lang, tax_pct, fee_pct, dep_pct, auto_assign, auto_enroute, auto_arrive, auto_email, auto_sms, close_on, close_dow, geo_radius |
| `clients`, `workers`, `services`, `materials`, `payments` | CRUD |
| `jobs` | CRUD + `balance`, `invoice`, `log`, `photos`, `track`, `workers` |
| `quotes`, `invoices` | CRUD y envío |
| `closes/<id>/approve` | Solo el trabajador; las horas deben coincidir (409 si no) |
| `closes/<id>/dispute` | Trabajador; nota obligatoria, horas opcionales |
| `closes/<id>/resolve` | Jefe; horas y nota |
| `payroll`, `worker_pay` | Nómina |
| `company`, `users`, `password`, `tour` | Cuenta |
| `export`, `import`, `csv`, `xlsx` | Datos |
| `push`, `vapid`, `notifications` | Avisos |
| `ai`, `stripe` | Asistente y pagos |

Errores: JSON `{error}` con códigos 400 validación, 401 sin sesión, 403 sin permiso, 404, 409 conflicto, 429 límite.
