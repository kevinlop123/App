# Lista para lanzar

Estado: la app funciona completa. Lo siguiente son cuentas y trámites externos.

## 1. Correo (Resend)
- Dominio propio verificado (SPF y DKIM; DMARC recomendado; mejor un subdominio). Sin dominio, solo envía a tu propio correo.
- Cargar `RESEND_API_KEY` y `MAIL_FROM`.
- Fuente: resend.com/docs/add-a-domain

## 2. SMS (Twilio)
- Cuenta, número y registro **A2P 10DLC** (marca + campaña; pide EIN, mensajes de ejemplo y descripción del consentimiento). Sin registro hay cargos extra y bloqueos. Para poco volumen existe el plan "Low Volume Standard". Alternativa: número gratuito (toll-free).
- Cargar `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_FROM`.
- Fuente: twilio.com/docs/sms/a2p-10dlc

## 3. Google y Microsoft
- Google: rotar el secreto expuesto; con solo `openid/email/profile` cualquiera puede entrar aun en modo Pruebas (con aviso). Publicar a Producción para quitar el aviso: pide página de inicio, política de privacidad, correo de soporte y dominios autorizados. Cambiar nombre o redirecciones puede exigir revisar de nuevo.
- Microsoft: crear credenciales y cargar `MS_CLIENT_SECRET`.
- Fuente: developers.google.com/identity/protocols/oauth2/production-readiness/overview

## 4. Stripe
- Activar la cuenta (datos del negocio, banco, verificación), usar claves `pk_live`/`sk_live` y crear un webhook nuevo en vivo; los objetos de prueba no pasan. Activar 2FA y el nombre en el estado de cuenta.
- Fuente: docs.stripe.com/get-started/checklist/go-live

## 5. Legal (borradores, revisar con abogado)
- [ ] LLC en Florida, EIN, cuenta bancaria del negocio.
- [ ] Términos y Privacidad revisados por abogado (ya hay borradores en `/terms` y `/privacy`).
- [ ] Texto de consentimiento para SMS del cliente final.
- [ ] Exportar y borrar datos de una empresa a su pedido.
- [ ] Contrato simple con cada empresa cliente.

## 6. Producto antes de cobrar
- [ ] Nombre y dominio definitivos.
- [ ] Cobro de suscripción.
- [ ] Horas aprobadas en la nómina.
- [ ] Respaldo automático.
- [ ] Borrar datos de prueba (`id like 'zt%'` en la empresa Operix).

## Brechas conocidas
| Área | Brecha | Prioridad |
|---|---|---|
| Nómina | No usa horas aprobadas | Alta |
| Cobros | Sin suscripción | Alta |
| Datos | Sin respaldo automático ni borrado de cuenta | Media |
| Avisos | Sin recordatorios de pago | Media |
