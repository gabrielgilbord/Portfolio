# Gabriel Gil — portfolio

White-label developer for agencies. Next.js (App Router, static export), GSAP + ScrollTrigger + SplitText, Lenis (desktop only), self-hosted Archivo + Newsreader.

- `/` language chooser (remembers the choice), `/en/` and `/es/` homes, `/{lang}/work/{slug}/` for the 11 projects.
- `/{lang}/automatizaciones/` and `/{lang}/automatizaciones/{slug}/`: 5 automation demos for small businesses (see below).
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

Cinco demos de automatización para pymes. Todas funcionan **en el navegador, sin claves y sin servidor**: el sitio es un export estático. Nada de lo que escribe el visitante se envía ni se guarda.

| Demo | Ruta | Qué hace | Lógica (con tests) |
| --- | --- | --- | --- |
| 1. Recepcionista telefónica para instaladores | `recepcionista-instaladores` | «Llamada» por texto o voz (Web Speech API si el navegador la tiene). Recoge nombre, teléfono, zona, problema y urgencia; genera la ficha (JSON + tarjeta), el resumen para el móvil del dueño y la prioridad. Da indicaciones de seguridad si hay gas, humo o agua saliendo. | `src/lib/automatizaciones/recepcionista.ts` |
| 2. Seguimiento de presupuestos | `seguimiento-presupuestos` | Panel con presupuestos ficticios; al cambiar fechas, estados o reglas se ve qué recordatorios saldrían, cuándo y con qué texto. Deja de insistir tras X intentos. | `presupuestos.ts`, `fechas.ts` |
| 3. Citas por WhatsApp | `citas-whatsapp` | Simulador de chat (sin marca de WhatsApp) con agenda ficticia: consulta huecos, reserva, cambia y cancela. Contador de mensajes de servicio frente a los 1.000 gratis al mes por número. | `citas.ts` |
| 4. Facturas a una hoja | `facturas-a-hoja` | Tres facturas ficticias (`public/automatizaciones/facturas/`) con datos ya extraídos; tabla editable con comprobaciones (base + impuesto = total) y descarga en CSV para Excel en español. | `facturas.ts` |
| 5. Reseñas automáticas | `resenas-automaticas` | Marca un trabajo como terminado y ve el mensaje, cuándo sale y el recordatorio único. Si el cliente se queja, avisa al dueño y no insiste. | `resenas.ts` |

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
