# Glosario

| Término | Significado |
|---|---|
| Propuesta | Grupo de estados estimado/cotizado/agendado: trabajo aún no empezado |
| Empezado | Estado `proceso` |
| Cobrado | Estado final: terminado y pagado |
| Ventana de llegada | Hora de inicio (`time`) a hora fin (`time_end`) que se avisa al cliente |
| En camino / Llegó | Eventos del trabajador; guardan ubicación y distancia al cliente |
| Verificación de sitio | Distancia al domicilio ≤ `geo_radius` (300 m por defecto) |
| Cierre semanal | Resumen de horas por trabajador y semana (`week_closes`) |
| Pendiente / Aprobado / Disputado / Resuelto | Estados del cierre |
| Token | Código largo en un enlace público (cotización, factura) |
| Multi-empresa | Cada empresa ve solo sus datos (`company_id`) |
| Worker | Programa de Cloudflare que corre la app; también el rol "trabajador" (se distingue por contexto) |
| D1 | Base de datos SQLite de Cloudflare |
| PWA | App web instalable en el teléfono |
| VAPID | Claves para notificaciones push |
| Resend | Servicio de correo transaccional |
| Twilio | Servicio de SMS |
| A2P 10DLC | Registro obligatorio en EE. UU. para enviar SMS de aplicaciones desde números locales |
| EIN | Número fiscal de empresa en EE. UU. |
| SPF / DKIM / DMARC | Registros DNS que prueban que el correo es legítimo |
| Nominatim | Geocodificador gratuito de OpenStreetMap |
