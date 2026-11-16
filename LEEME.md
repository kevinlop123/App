# Lee Ops – DEMO para PC (sin dominio, sin tocar el sitio principal)

1. D1 `lee-ops` ya está creada con las tablas.
2. Workers & Pages → Create → "Empiece con ¡Hola mundo!" → nombre `lee-ops` → Deploy. Edit code → pega TODO `worker.js` → Deploy.
3. Settings → Bindings → Add → D1 database → variable `DB` → `lee-ops`.
4. Settings → Domains & Routes: deja SOLO el workers.dev. NO actives "Protege con Cloudflare Access" (los links de cotización deben abrir sin login).
5. Settings → Variables and Secrets:
   - Secret `DEMO_PASSWORD` = una contraseña que elijas
   - `BUSINESS_NAME` = Lee Home Services · `BUSINESS_PHONE` = (669) 467-3882
   - (Opcional, avisos por correo) Secret `RESEND_API_KEY`, `MAIL_FROM` = `Lee Demo <onboarding@resend.dev>`, `OWNER_EMAILS` = tu correo (Resend en modo prueba solo envía a tu propio correo).
6. Abre https://lee-ops.TUSUBDOMINIO.workers.dev/admin → contraseña → listo.
