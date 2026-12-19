# Gabriel Gil — portfolio

White-label developer for agencies. Next.js (App Router, static export), GSAP + ScrollTrigger + SplitText, Lenis (desktop only), self-hosted Archivo + Newsreader.

- `/` language chooser (remembers the choice), `/en/` and `/es/` homes, `/{lang}/work/{slug}/` for the 11 projects.
- `/es/automatizaciones/{slug}/` and `/en/automations/{slug-en}/`: 8 automation demos for small businesses (see below). The English slugs live in `SLUG_EN` (`src/lib/automatizaciones/contenido.ts`); `vercel.json` redirects the old `/en/automatizaciones/…` URLs.
- Content lives in `src/lib/content.ts` (projects, terms, timeline, every UI string in both languages).
- Screenshots in `public/work/*-1600.webp` and `*-800.webp`.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest: demo logic + integrations (mocked fetch)
npm run typecheck
npm run build      # static site in out/
```

Deploy on Vercel: import the repo, framework "Next.js", no settings to change.

## Automatizaciones (demos)

Ocho demos de automatización para pymes, agrupadas en la página índice en «Que no se te escape ningún cliente» (1, 6, 3), «Menos papeles» (4, 7, 8) y «Clientes que vuelven» (2, 5), más una sección para gestorías. Todas funcionan **en el navegador, sin claves y sin servidor**: el sitio es un export estático. Nada de lo que escribe el visitante se envía ni se guarda.

| Demo | Ruta (es · en) | Qué hace | Lógica (con tests) |
| --- | --- | --- | --- |
| 1. Recepcionista telefónica para instaladores | `recepcionista-instaladores` · `phone-receptionist` | «Llamada» por texto o voz (Web Speech API si el navegador la tiene). Recoge nombre, teléfono, zona, problema y urgencia; genera la ficha (JSON + tarjeta), el resumen para el móvil del dueño y la prioridad. Da indicaciones de seguridad si hay gas, humo o agua saliendo. | `src/lib/automatizaciones/recepcionista.ts` |
| 2. Seguimiento de presupuestos | `seguimiento-presupuestos` · `quote-follow-up` | Panel con presupuestos ficticios; al cambiar fechas, estados o reglas se ve qué recordatorios saldrían, cuándo y con qué texto. Deja de insistir tras X intentos. | `presupuestos.ts`, `fechas.ts` |
| 3. Citas por WhatsApp | `citas-whatsapp` · `whatsapp-bookings` | Simulador de chat (sin marca de WhatsApp) con agenda ficticia: consulta huecos, reserva, cambia y cancela. Contador de mensajes de servicio frente a los 1.000 gratis al mes por número. | `citas.ts` |
| 4. Facturas a una hoja | `facturas-a-hoja` · `supplier-invoices-to-sheet` | Tres facturas ficticias (`public/automatizaciones/facturas/`) con datos ya extraídos; tabla editable con comprobaciones (base + impuesto = total) y descarga en CSV para Excel en español. | `facturas.ts` |
| 5. Reseñas automáticas | `resenas-automaticas` · `review-requests` | Marca un trabajo como terminado y ve el mensaje, cuándo sale y el recordatorio único. Si el cliente se queja, avisa al dueño y no insiste. | `resenas.ts` |
| 6. Contactos que llegan solos al CRM | `leads-a-crm` · `leads-to-crm` | Formulario o mensaje pegado (DM, correo, WhatsApp) → extracción de nombre, contacto, interés y urgencia → deduplicación por correo o teléfono (fusiona) → tablero tipo CRM (arrastrar o botones de teclado) y vista de hoja → respuesta automática y aviso al dueño → recordatorio si un contacto se queda parado X días. Exportación CSV con columnas típicas de importación de CRM. | `leads.ts` |
| 7. Cobro de facturas pendientes | `cobro-facturas` · `invoice-chasing` | Facturas ficticias; al mover el «hoy» se ve qué recordatorios salen (−3, 0, +7, +15 días; fin de semana → lunes), con tono que sube de firmeza sin amenazar. Al marcar pagada se detiene. Resumen pendiente / vencido / cobrado. | `cobros.ts` |
| 8. De Excel a un programa de facturación | `excel-a-facturacion` · `excel-to-invoicing` | Sube un XLSX o CSV (o usa los ejemplos de `public/automatizaciones/excel/`): mapeo de columnas editable, normalización de fechas, importes y NIF, validación (letra de control de NIF/NIE/CIF, numeración, totales, duplicados), informe y CSV limpios de clientes y facturas. | `migracion.ts`, `nif.ts`, `hoja.ts` |

Las demos 2, 5, 6, 7 y 8 funcionan en español y en inglés también en la parte interactiva; la 1, la 3 y la 4 son en español en las dos versiones.

### Flujos de n8n

`automatizaciones/flujos/` tiene flujos de ejemplo importables en n8n para las demos 6 y 7 (sin credenciales) y un README. `npm run build` y `npm run dev` los copian a `public/automatizaciones/flujos/` para que se puedan descargar desde la página de cada demo.

Textos de las páginas: `src/lib/automatizaciones/contenido.ts` (es/en). Componentes: `src/components/automatizaciones/`.

### Variables de entorno (opcionales)

Ver `.env.example`. Sin ninguna, todo va en modo demo.

| Variable | Dónde | Para qué |
| --- | --- | --- |
| `NEXT_PUBLIC_RECEPCIONISTA_ENDPOINT` | build del portfolio | URL del endpoint con LLM. Si falla, la demo vuelve sola al guion. |
| `NEXT_PUBLIC_FACTURAS_ENDPOINT` | build del portfolio | URL del endpoint con visión para facturas propias. |
| `LLM_API_KEY`, `LLM_PROVIDER`, `LLM_MODEL` | servidor | Clave y modelo (Anthropic por defecto, u OpenAI). **Nunca** con prefijo `NEXT_PUBLIC_`. |
| `ALLOWED_ORIGIN` | servidor | Único origen que puede llamar a los endpoints (CORS). |
| `TWILIO_*`, `OWNER_PHONE`, `PUBLIC_URL` | servidor | Webhook de voz de Twilio. Desactivado salvo `TWILIO_ENABLED=1`. |

### Activar el modo con clave

El código de servidor está en `integrations/api/` (handlers estándar `Request → Response`, sin dependencias) y **no está activo**:

- `recepcionista.ts`: LLM con salida estructurada; la respuesta se valida con el mismo esquema que el modo demo (`validarDatosAviso`) y solo se da por cerrada la llamada si pasa.
- `facturas.ts`: extracción con un modelo con visión, validada con `validarFactura`.
- `twilio-voz.ts`: webhook de voz (TwiML `<Gather input="speech">`), firma de Twilio verificada, estado firmado con HMAC en la URL (sin base de datos) y SMS al dueño al terminar.

Opción A, en este mismo proyecto de Vercel: quitar `output: "export"` de `next.config.ts` y crear tres rutas de una línea:

```ts
// src/app/api/recepcionista/route.ts
export { POST, OPTIONS } from "../../../../integrations/api/recepcionista";
// src/app/api/facturas/route.ts
export { POST, OPTIONS } from "../../../../integrations/api/facturas";
// src/app/api/twilio-voz/route.ts
export { POST } from "../../../../integrations/api/twilio-voz";
```

Después, en Vercel: `LLM_API_KEY` (y el resto de variables de servidor), `ALLOWED_ORIGIN` con el dominio, y `NEXT_PUBLIC_RECEPCIONISTA_ENDPOINT=/api/recepcionista`, `NEXT_PUBLIC_FACTURAS_ENDPOINT=/api/facturas`. Redesplegar.

Opción B: desplegarlas como proyecto aparte (cualquier plataforma con funciones que acepten `Request`/`Response`) y poner su URL en las variables `NEXT_PUBLIC_*`.

> Ojo: el plan gratuito (Hobby) de Vercel es solo para uso personal no comercial. Para dar servicio a clientes reales hace falta el plan Pro u otro alojamiento.

### Conectar la demo 1 a un número real (Twilio)

1. Comprar un número de voz español en Twilio (requiere documentación regulatoria).
2. Activar la opción A o B y definir `TWILIO_ENABLED=1`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`, `OWNER_PHONE` y `PUBLIC_URL` (la URL pública exacta del webhook).
3. En el número: Voice → «A call comes in» → Webhook → `POST {PUBLIC_URL}`.
4. Desviar el móvil del instalador a ese número cuando no conteste (desvío condicional de la operadora).

Detalle y costes estimados en `docs/automatizaciones-informe.md`.
