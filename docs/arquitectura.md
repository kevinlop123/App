# Arquitectura

```mermaid
flowchart LR
    U[Navegador / PWA] -->|HTTPS| W[Cloudflare Worker operix-app]
    C[Cliente final] -->|/q /i /request| W
    W --> D[(D1 operix-db)]
    W --> AI[Workers AI]
    W -.-> R[Resend: correo]
    W -.-> T[Twilio: SMS]
    W -.-> S[Stripe]
    W -.-> O[Google / Microsoft login]
    U -.-> M[OpenStreetMap + Nominatim]
```

## Flujo de un trabajo
```mermaid
flowchart TD
    A([Cliente pide servicio]) --> B[Crear cliente y trabajo: estimado]
    B --> C[Armar cotización]
    C --> D[Enviar enlace al cliente]
    D --> E{¿Responde?}
    E -- Rechaza --> X([Cerrado con motivo])
    E -- Sin respuesta --> D
    E -- Firma --> F[Trabajo agendado]
    F --> G[Asignar equipo]
    G --> H[Aviso automático al cliente]
    H --> I[Trabajador: en camino]
    I --> J{¿En el sitio?}
    J -- No --> K[Jefe ve alerta]
    J -- Sí --> L[Llegó]
    K --> L
    L --> M[Salida / terminado]
    M --> N[Factura y cobro]
    N --> O{¿Pagado completo?}
    O -- No --> N
    O -- Sí --> P([Cobrado])
```

## Estados del trabajo
```mermaid
stateDiagram-v2
    [*] --> estimado
    estimado --> cotizado
    cotizado --> agendado
    agendado --> proceso
    proceso --> terminado
    terminado --> cobrado
    cobrado --> [*]
```

## Cierre semanal
```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> approved: trabajador aprueba
    pending --> disputed: trabajador comenta o corrige
    disputed --> resolved: jefe decide horas
    approved --> [*]
    resolved --> [*]
```

## Mapa de la app
```mermaid
flowchart TD
    APP[OPERIX] --> PUB[Público]
    APP --> ADM[Administración]
    APP --> WRK[Vista trabajador]
    PUB --> P1[Landing, login, registro, recuperar]
    PUB --> P2[Cotización /q]
    PUB --> P3[Factura /i y PDF]
    PUB --> P4[Solicitud /request]
    ADM --> A1[Inicio y calendario]
    ADM --> A2[Clientes + mapa]
    ADM --> A3[Trabajos]
    ADM --> A4[Cotizaciones y facturas]
    ADM --> A5[Equipo, nómina, cierres]
    ADM --> A6[Mapa del jefe]
    ADM --> A7[Ajustes, importar, exportar]
    WRK --> W1[Mis trabajos]
    WRK --> W2[En camino, llegué, salí]
    WRK --> W3[Mis cierres]
```

## Jerarquía de datos
```mermaid
flowchart TD
    CO[companies] --> US[users]
    CO --> CL[clients]
    CO --> WK[workers]
    CO --> SV[services]
    CL --> JB[jobs]
    JB --> JW[job_workers]
    JB --> QT[quotes] --> QI[quote_items]
    JB --> IN[invoices]
    JB --> PY[payments]
    JB --> MT[materials] --> MR[mat_receipts]
    JB --> JP[job_photos]
    JB --> JE[job_events]
    WK --> WP[worker_pay]
    WK --> WC[week_closes]
```

## Decisiones clave
- **Un solo Worker**: simple de desplegar; `build.py` incrusta HTML y service worker.
- **D1 sin migraciones**: los cambios de esquema se aplican a mano antes de subir código (ver operacion.md).
- **Geocodificación en el navegador**: evita claves y costo; los puntos aproximados nunca se guardan como confirmados.
- **Avisos apagados por defecto**: requieren dominio de correo y registro de SMS.
