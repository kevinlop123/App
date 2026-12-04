# Requisitos

## Funcionales
1. **Cuentas**: registro de empresa, login (correo/contraseña, Google, Microsoft), recuperación de contraseña, roles `owner` y `worker`.
2. **Clientes**: datos, idioma (en/es), notas de acceso, ubicación confirmada en mapa.
3. **Trabajos**: estados Propuesta (estimado/cotizado/agendado), Empezado (proceso), Terminado, Cobrado. Fecha, hora, ventana de llegada, equipo asignado.
4. **Cotizaciones**: líneas, opcionales, descuento, depósito, enlace público `/q/<token>`, firma y rechazo con motivo.
5. **Facturas**: numeración por empresa, enlace público `/i/<token>`, PDF, pago con Stripe.
6. **Cobros y materiales**: pagos parciales, recibos de materiales con foto.
7. **Equipo**: trabajadores, tarifas, pago por trabajo, registro de eventos (en camino, llegó, salió, terminó) con ubicación y verificación de sitio.
8. **Cierre semanal**: automático, el jefe elige el día; el trabajador aprueba o disputa; el jefe resuelve.
9. **Avisos automáticos al cliente** (correo y SMS): equipo asignado, en camino, llegó. Apagados por defecto.
10. **Mapa del jefe**: zonas agrupadas, filtros Activos/Hoy/Todos, geocodificación automática.
11. **Notificaciones** push y en la app; importación y exportación (CSV/XLSX); asistente de IA.
12. **App instalable** (PWA) con service worker.

## No funcionales
- **Seguridad**: contraseñas con PBKDF2, sesiones con expiración, cabeceras de seguridad, tokens largos en enlaces públicos, límite de intentos (tabla `rate`), aislamiento por `company_id` en cada consulta.
- **Privacidad**: la ubicación del trabajador solo se toma al marcar; permiso `geolocation=(self)`.
- **Rendimiento**: una sola Worker, D1 con índices por empresa y trabajo.
- **Disponibilidad**: Cloudflare edge; sin servidores propios.
- **Accesibilidad**: foco visible, `prefers-reduced-motion`, objetivos táctiles grandes.
- **Sin marcas de agua** en código ni interfaz.
- **Pruebas**: e2e 119, OAuth 23, más UI y pruebas por función (ver operacion.md).

## Pendiente de producto
Activar el cobro de suscripción a las empresas (la base ya está construida), horas aprobadas en nómina, recordatorios de pago, borrar/exportar cuenta completa. El respaldo automático ya existe.
