# Diccionario de datos

Fuente: `schema.sql`. Fechas en texto ISO. `id` son textos aleatorios. Toda tabla de negocio lleva `company_id`.


## settings
Ajustes clave/valor (config por empresa, deduplicación de avisos `an:<job>`)

| Columna | Tipo / valor por defecto |
|---|---|
| `k` | text primary key |
| `v` | text |

## companies
Empresas (cada cliente de OPERIX)

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `name` | text not null |
| `phone` | text |
| `email` | text |
| `address` | text |
| `license` | text |
| `color` | text default '#2563EB' |
| `logo` | text |
| `terms_en` | text |
| `terms_es` | text |
| `pay_info` | text |
| `pay_dow` | integer default 0 |
| `website` | text |
| `insurance` | text |
| `tagline` | text |
| `req_token` | text |
| `created_at` | text default (datetime('now')) |

## users
Usuarios; `worker_id` enlaza al trabajador

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text not null |
| `email` | text unique not null |
| `name` | text |
| `pw_hash` | text not null |
| `salt` | text not null |
| `role` | text default 'owner' |
| `worker_id` | text |
| `created_at` | text default (datetime('now')) |

## sessions
Sesiones activas

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `user_id` | text not null |
| `company_id` | text not null |
| `expires` | integer not null |

## clients
Clientes finales de cada empresa; lat/lng confirmados

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text not null |
| `name` | text not null |
| `phone` | text |
| `email` | text |
| `address` | text |
| `source` | text |
| `notes` | text |
| `lang` | text default 'en' |
| `access` | text |
| `equip` | text |
| `prev` | text |
| `lat` | real |
| `lng` | real |
| `created_at` | text default (datetime('now')) |

## workers
Trabajadores

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text not null |
| `name` | text not null |
| `phone` | text |
| `skill` | text |
| `pay_rate` | real |
| `pay_type` | text |
| `created_at` | text default (datetime('now')) |

## jobs
Trabajos

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text not null |
| `client_id` | text |
| `title` | text not null |
| `status` | text default 'estimado' |
| `date` | text |
| `time` | text |
| `time_end` | text |
| `notes` | text |
| `est_value` | real |
| `est_unit` | text |
| `end_date` | text |
| `done_at` | text |
| `close_note` | text |
| `created_at` | text default (datetime('now')) |

## job_workers
Equipo asignado a un trabajo

| Columna | Tipo / valor por defecto |
|---|---|
| `job_id` | text |
| `worker_id` | text |
| (clave) | primary key(job_id,worker_id) |

## quotes
Cotizaciones (versionadas, con token público)

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text not null |
| `job_id` | text not null |
| `version` | integer default 1 |
| `token` | text unique not null |
| `status` | text default 'draft' |
| `lang` | text default 'en' |
| `terms` | text |
| `message` | text |
| `valid_until` | text |
| `discount` | real default 0 |
| `show_photos` | integer default 0 |
| `sent_at` | text |
| `viewed_at` | text |
| `responded_at` | text |
| `signed_name` | text |
| `decline_reason` | text |
| `created_at` | text default (datetime('now')) |

## quote_items
Líneas de cotización

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `quote_id` | text not null |
| `description` | text not null |
| `qty` | real default 1 |
| `price` | real default 0 |
| `sort` | integer default 0 |
| `detail` | text |
| `optional` | integer default 0 |
| `selected` | integer default 1 |
| `disc` | real default 0 |

## materials
Materiales comprados por trabajo

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `job_id` | text not null |
| `description` | text |
| `cost` | real default 0 |
| `vendor` | text |
| `bought_at` | text |
| `created_at` | text default (datetime('now')) |

## payments
Pagos recibidos

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `job_id` | text not null |
| `amount` | real |
| `method` | text |
| `paid_at` | text |
| `created_at` | text default (datetime('now')) |

## events
Eventos de cotización (visto, firmado) con IP y navegador

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `quote_id` | text |
| `type` | text |
| `at` | text |
| `ip` | text |
| `ua` | text |

## push_subs
Suscripciones push

| Columna | Tipo / valor por defecto |
|---|---|
| `endpoint` | text primary key |
| `company_id` | text |
| `p256dh` | text |
| `auth` | text |
| `email` | text |

## notifications
Notificaciones internas

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text |
| `title` | text |
| `body` | text |
| `path` | text |
| `at` | text |
| `read` | integer default 0 |

## resets
Tokens de recuperación (hash)

| Columna | Tipo / valor por defecto |
|---|---|
| `token_hash` | text primary key |
| `user_id` | text not null |
| `expires` | integer not null |

## services
Catálogo de servicios y precios

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text not null |
| `name` | text not null |
| `price` | real default 0 |
| `created_at` | text default (datetime('now')) |

## job_photos
Fotos del trabajo

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `job_id` | text not null |
| `company_id` | text not null |
| `data` | text not null |
| `caption` | text |
| `created_at` | text default (datetime('now')) |

## worker_pay
Pagos al trabajador por trabajo

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text not null |
| `job_id` | text not null |
| `worker_id` | text not null |
| `amount` | real default 0 |
| `note` | text |
| `paid` | integer default 0 |
| `paid_at` | text |
| `method` | text |
| `created_at` | text default (datetime('now')) |

## rate
Contadores para limitar intentos

| Columna | Tipo / valor por defecto |
|---|---|
| `k` | text primary key |
| `n` | integer |
| `t` | integer |

## mat_receipts
Fotos de recibos de materiales

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `material_id` | text not null |
| `job_id` | text not null |
| `company_id` | text not null |
| `data` | text not null |
| `created_at` | text default (datetime('now')) |

## invoices
Facturas con foto fija (`snap`) de lo cobrado

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text not null |
| `job_id` | text not null |
| `quote_id` | text |
| `number` | integer not null |
| `token` | text unique not null |
| `status` | text default 'open' |
| `issued_at` | text |
| `due_at` | text |
| `notes` | text |
| `snap` | text |
| `total` | real default 0 |
| `sent_at` | text |
| `viewed_at` | text |
| `created_at` | text default (datetime('now')) |

## job_events
Bitácora del trabajo: en camino, llegó, salió, terminó, con ubicación

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text not null |
| `job_id` | text not null |
| `worker_id` | text |
| `type` | text |
| `at` | text |
| `by_name` | text |
| `detail` | text |
| `lat` | real |
| `lng` | real |
| `acc` | real |
| `dist` | integer |

## week_closes
Cierres semanales de horas

| Columna | Tipo / valor por defecto |
|---|---|
| `id` | text primary key |
| `company_id` | text not null |
| `worker_id` | text not null |
| `week_start` | text not null |
| `week_end` | text not null |
| `hours` | real default 0 |
| `rows` | text |
| `status` | text default 'pending' |
| `note` | text |
| `claim_hours` | real |
| `adj_hours` | real |
| `boss_note` | text |
| `approved_at` | text |
| `resolved_at` | text |
| `created_at` | text default (datetime('now')) |
