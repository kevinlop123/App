# OPERIX — Documentación

Plataforma para pequeños negocios de servicios (handyman, limpieza, jardinería…): clientes, trabajos, cotizaciones, facturas, equipo, horas y cobros. Multi-empresa. Primer usuario: Lee Home Services.

| Documento | Para qué sirve |
|---|---|
| [guia-revision.md](guia-revision.md) | **Empezar aquí si vas a revisar la app:** mapa del repositorio, cómo se publica, cómo probarla y qué mirar con ojo crítico |
| [requisitos.md](requisitos.md) | Qué hace la app (funcional) y qué debe cumplir (no funcional) |
| [arquitectura.md](arquitectura.md) | Diagramas: flujo de un trabajo, mapa de la app, jerarquía, estados, datos |
| [diccionario-datos.md](diccionario-datos.md) | Las 24 tablas, columna por columna |
| [glosario.md](glosario.md) | Términos del negocio y técnicos |
| [api.md](api.md) | Rutas públicas y API de administración |
| [operacion.md](operacion.md) | Secretos, despliegue, base de datos, pruebas |
| [lanzamiento.md](lanzamiento.md) | Lo que falta para vender: correo, SMS, Google, Stripe, legal |
| [mejoras.md](mejoras.md) | Auditoría de código, diseño y funciones, priorizada |

Stack: Cloudflare Worker `operix-app` + D1 `operix-db`. Un solo archivo `worker.js` generado con `python3 build.py`.
