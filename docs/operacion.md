# Operación

## Desarrollo y despliegue
```bash
python3 build.py        # embebe admin.html, landing.html, sw.js en worker.js
git add -A && git commit && git push   # push a main despliega solo
```
`worker.js` generado debe ir en el commit.

## Secretos (Cloudflare → Worker → Variables)
| Nombre | Uso |
|---|---|
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Cobros |
| `STRIPE_PUBLISHABLE_KEY` | Pública, en `wrangler.toml` |
| `RESEND_API_KEY`, `MAIL_FROM` | Correo (dominio verificado) |
| `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_FROM` | SMS |
| `GOOGLE_CLIENT_SECRET`, `MS_CLIENT_SECRET` | Login social |
| `BILLING_ENFORCE`, `BILLING_CHECKOUT` | Interruptores del cobro de suscripciones (`1` = encendido; sin definir = apagado) |
| `STRIPE_BILLING_WEBHOOK_SECRET` | Firma del webhook de suscripciones (distinto del de cobros a clientes) |
| `STAFF_EMAILS` | Correos autorizados para el panel `/staff` |
| `ANTHROPIC_API_KEY`, `AI_MODEL`, `OPENAI_*`, `CF_AI_MODEL` | Asistente |
| `DEMO_RESET` | Solo demos |

Nunca pegar secretos en chats ni en el repo. Si uno se expone, rotarlo y actualizarlo en Cloudflare.

## Base de datos (sin migraciones)
1. Escribir el `ALTER`/`CREATE` en `schema.sql`.
2. Aplicarlo **en producción antes** de subir el código que lo usa (consola D1 o `wrangler d1 execute operix-db --remote`).
3. Subir el código.

## Pruebas
`npm install` y luego `npm test`. Corre 8 suites (e2e con 119 comprobaciones, oauth con 23, facturas simultáneas, tres de ataque entre empresas y dos de flujos) contra un servidor local con D1 simulado (`tests/local-server-t.js`, `tests/dbshim.js`) y datos de ejemplo (`tests/_seed.mjs`). No necesita internet ni claves. Antes de probar, `npm run build` regenera `worker.js`. Las pruebas de pantalla (`tests/ui.mjs`) requieren un navegador y se corren aparte.

Ejecutar siempre antes de cada push.

## Respaldo
Automático. Una tarea programada (`crons = ["0 8 * * *"]` en `wrangler.toml`, cada día a las 08:00 UTC) copia la base al bucket R2 `operix-backups` y conserva 30 días. Se ve y se descarga desde la pestaña Respaldos de `/staff`. Además, el dueño puede exportar sus datos desde la app, y `wrangler d1 export operix-db --remote` sigue sirviendo como copia manual.
