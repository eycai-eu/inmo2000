# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# CRM Inmobiliario + Meta Ads - Guía del Proyecto

CRM inmobiliario para agentes de bienes raíces que automatiza la captura de leads desde Meta Ads y gestiona el inventario de propiedades.

## Stack Tecnológico

- **Frontend / Framework:** SvelteKit (Svelte 5+), Tailwind CSS 4, clsx, tailwind-merge, tw-animate-css
- **Backend:** SvelteKit Server Endpoints (`+server.ts`) y Server Loads (`+page.server.ts`)
- **Base de Datos:** PostgreSQL con Prisma ORM
- **Integraciones:** Meta Graph API (Webhooks para Lead Ads)
- **Auth:** Sesiones HMAC-signed (bcryptjs)

## Comandos del Proyecto

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Levantar servidor de desarrollo |
| `npm run build` | Construir para producción |
| `npm run preview` | Preview de producción local |
| `npm run lint` | Ejecutar ESLint |
| `npm run format` | Formatear con Prettier |
| `npm run check` | Svelte type-check |
| `npx prisma migrate dev` | Crear y aplicar migración |
| `npx prisma studio` | Abrir DB GUI |
| `npx tsx prisma/seed.ts` | Ejecutar seed |

## Arquitectura

### Autenticación

- `src/hooks.server.ts` intercepta todas las peticiones, extrae cookie `session` y resuelve `event.locals.user`
- `src/lib/server/auth.ts` provee `signToken`, `verifyToken`, `createSession`, `parseSession`, `setCookie`, `clearCookie`
- `src/app.d.ts` define `App.Locals.user: { id, name, email, role: UserRole } \| null`
- Roles: `ADMIN` (acceso total) y `AGENT` (scope a sus propios leads/propiedades)

### Rutas y API

| Ruta | Páginas | API |
|------|---------|-----|
| `/` | Dashboard | — |
| `/auth/login` | Login page | — |
| `/auth/register` | Register page | — |
| `/auth/logout` | — | `POST /auth/logout` |
| `/pipeline` | Kanban board | `GET /pipeline`, `PATCH /pipeline` |
| `/properties` | Grid de propiedades | — |
| `/properties/new` | Form crear | `POST /properties/list` |
| `/properties/$id` | Detalle propiedad | `DELETE /properties/list?id=...` |
| `/properties/$id/edit` | Form editar | `PATCH /properties/list?id=...` |
| `/leads` | Tabla de leads | `GET /leads/list` |
| `/leads/$id` | Detalle lead | `DELETE /leads/list?id=...` |
| `/leads/$id/edit` | Form editar lead | `PATCH /leads/list?id=...` |
| `/api/webhooks/meta` | — | Webhook handler |

### Base de Datos (Prisma)

| Modelo | Campos clave |
|--------|-------------|
| `User` | id, name, email, password, role (ADMIN/AGENT) |
| `Property` | id, title, description, price, address, city, bedrooms, bathrooms, area, status (AVAILABLE/SOLD/RESERVED), photos[], userId |
| `Lead` | id, name, email, phone, source (META/WEB/REFERRAL/WALKIN), status (NEW/CONTACTED/QUALIFIED/NEGOTIATION/CLOSED), notes, externalId, propertyId, userId |
| `Conversation` | id, leadId, agentId, message, channel |
| `ActivityLog` | id, userId, action, entityType, entityId |

## Guías de Estilo y Arquitectura

- **Idioma:** Código en inglés. UI en español.
- **Tipado:** TypeScript estricto (`strict: true`, `noUncheckedIndexedAccess: true`). Evitar `any`.
- **Svelte 5 runes:** Usar `$state` para estado local, `$effect` para side effects, `$derived` para computados.
- **Estructura SvelteKit:** Lógica de datos en `+page.server.ts`, endpoints en `+server.ts`.
- **Error handling:** `try/catch` en todos los endpoints. Usar `error()` de SvelteKit para errores, `json()` para respuestas exitosas.
- **Seguridad:** Tokens y secrets en `$env/static/private`. Validar sesión en `hooks.server.ts`. Agentes scoped por `userId`.

## Variables de Entorno

| Variable | Descripción |
|----------|-------------|
| `DATABASE_URL` | Connection string PostgreSQL |
| `META_WEBHOOK_VERIFY_TOKEN` | Token de verificación del webhook |
| `META_PAGE_ACCESS_TOKEN` | Access token de Facebook Page |
| `SESSION_SECRET` | Secret para firmar tokens de sesión (HMAC-SHA256) |

## Convenciones de UI

- Tema oscuro slate (`bg-slate-950`, `bg-slate-900`, `border-slate-800`)
- Cards: `rounded-xl border border-slate-800 bg-slate-900/80`
- Status badges: `border px-2 py-0.5 text-xs font-medium {statusBg} {statusColor}`
- Inputs: `rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm`
- Botones primarios: `bg-blue-600 hover:bg-blue-500 text-white`
