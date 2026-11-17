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
| `SIGNUP_CODE` | Opcional: restringe registros |
| `ANTHROPIC_API_KEY`, `AI_MODEL`, `OPENAI_*`, `CF_AI_MODEL` | Asistente |
| `DEMO_RESET` | Solo demos |

Nunca pegar secretos en chats ni en el repo. Si uno se expone, rotarlo y actualizarlo en Cloudflare.

## Base de datos (sin migraciones)
1. Escribir el `ALTER`/`CREATE` en `schema.sql`.
2. Aplicarlo **en producción antes** de subir el código que lo usa (consola D1 o `wrangler d1 execute operix-db --remote`).
3. Subir el código.

## Pruebas
`tests/e2e.mjs` (110), `tests/ui.mjs` (35), `tests/oauth.mjs` (23). Corren contra un servidor local con D1 simulado; ejecutar las tres antes de cada push.

## Respaldo
Pendiente automatizar. Mientras: exportar desde la app y `wrangler d1 export operix-db --remote`.
