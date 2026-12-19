# Informe: demos de automatización

Rama `automatizaciones`. Trabajo hecho de forma autónoma el 19/12/2026, sin poder preguntar.

## Estado de las demos

| # | Demo | Estado |
| --- | --- | --- |
| 1 | Recepcionista telefónica (`/es/automatizaciones/recepcionista-instaladores/`) | **Terminada** en modo demo (guion con reglas). Modo con LLM y webhook de Twilio: código preparado, **no verificado** con APIs reales. |
| 2 | Seguimiento de presupuestos | **Terminada** (solo navegador; no necesita clave). |
| 3 | Citas por WhatsApp | **Terminada** como simulador. No está conectada a WhatsApp. |
| 4 | Facturas a una hoja | **Terminada** con 3 facturas de ejemplo. Facturas propias: sin clave, fila vacía para rellenar a mano; con clave, código preparado **no verificado**. |
| 5 | Reseñas automáticas | **Terminada** (solo navegador). |

También: página índice `/{es,en}/automatizaciones/`, enlace en el menú, banda en la home, fila en «Todos los proyectos» y entradas en el sitemap. Español e inglés (el portfolio es bilingüe).

## Qué he ejecutado y verificado

| Comando / prueba | Resultado |
| --- | --- |
| `npm run typecheck` (TypeScript estricto, incluye `integrations/`) | Sin errores |
| `npm test` (Vitest) | **48/48** tests pasan: 15 recepcionista, 25 demos 2-5 + fechas, 8 integraciones |
| `npm run build` (export estático) | Correcto; genera las 12 páginas nuevas (índice + 5 demos × 2 idiomas) |
| Playwright con Chrome sobre `out/` servido en local, a **390 px** (móvil) y **1366 px** (escritorio), sin claves | **68/68** comprobaciones pasan, **0 errores de consola** |
| `npm run lint` | **No existe**: el proyecto no tenía ESLint y no lo he añadido |

Lo que comprueba Playwright en cada tamaño: la página índice lista las 5 demos; ninguna página (es y en) tiene scroll horizontal; demo 1 completa una llamada escrita (ejemplo de tubería reventada → nombre → teléfono → zona → «sí»), genera el resumen «URGENTE» para el dueño, la indicación de cerrar la llave de paso y un JSON válido; demo 2 muestra 4 presupuestos, «aceptado» anula los envíos y el máximo de intentos se respeta; demo 3 reserva un hueco, lo pinta en la agenda, cancela, y el contador avisa al pasar de 1.000; demo 4 extrae 2 facturas sin avisos, descarga el CSV (contenido comprobado), marca un total erróneo y acepta subir una factura de ejemplo; demo 5 programa un recordatorio único y, ante una queja, avisa al dueño y quita el recordatorio; la home enlaza a las automatizaciones.

Las pruebas de `integrations/` usan `fetch` simulado y una firma de Twilio calculada en el test: comprueban la lógica de los handlers (llamada completa por el webhook con estado firmado, rechazo de firmas y estados manipulados, validación de la salida del LLM), **no** las APIs reales.

### No verificado

- **Dictado por voz** (Web Speech API) y **lectura en voz alta**: el código está, pero no se puede probar en un Chrome sin cabeza ni micrófono. Pruébalo en Chrome de escritorio o Android; Safari en iOS lo soporta a medias y Firefox no tiene dictado (el botón del micrófono se oculta).
- **Modo con clave** (Anthropic/OpenAI) y **extracción con visión**: sin clave no lo he podido llamar. El formato de las peticiones a Anthropic (tool use forzado) y OpenAI (`json_schema`) está escrito según su documentación, pero sin ejecutar.
- **Webhook de Twilio** con un número real, y el SMS al dueño.
- **Redirección `/automatizaciones/` → `/es/automatizaciones/`** en `vercel.json`: solo funciona en Vercel; no la he podido probar en local.
- **Preview de Vercel**: no tengo acceso a la cuenta; debería generarse sola al abrir el PR si la integración de GitHub está activa.
- Safari, Firefox y lectores de pantalla reales: no probados. Sí he revisado a mano foco visible, etiquetas, contraste y `prefers-reduced-motion`.

## Decisiones que tomé sin poder preguntarte

1. **Sin servidor.** El portfolio es `output: "export"` (estático). No lo he cambiado: todas las demos funcionan en el navegador. El código con claves vive en `integrations/api/`, no se compila con la web y no está activo. El README explica las dos formas de activarlo.
2. **URLs con idioma.** Las rutas son `/es/automatizaciones/<slug>/` y `/en/automatizaciones/<slug>/` (con los slugs en español en los dos idiomas), como el resto del sitio. Añadí una redirección de `/automatizaciones/*` a la versión española.
3. **En inglés, la demo va en español.** La página (problema, diagrama, qué haría falta) está traducida; la simulación es en español porque el cliente objetivo está en Canarias. Lo dice un aviso.
4. **Reseñas sin «filtrar» clientes.** Lo que pedías («si el cliente responde que algo fue mal, avisa al dueño en lugar de pedir la reseña») se parece a lo que Google llama *review gating*: sus normas prohíben pedir reseñas solo a los clientes contentos o desanimar las negativas. Lo he resuelto así: el primer mensaje lleva el enlace a todo el mundo y además invita a contar si algo fue mal; si el cliente se queja, **no se le manda el recordatorio** y se avisa al dueño. La página lo explica.
5. **Seguridad en la recepcionista.** Si el cliente menciona gas, humo o agua saliendo, lo primero que hace es dar indicaciones (112, cortar la luz o la llave de paso). Me pareció imprescindible para instaladores.
6. **Negocios ficticios:** «Fontanería Ejemplo» y «Estética Ejemplo». Las facturas son de proveedores inventados con NIF de relleno (`B00000001`…) y una marca de agua «EJEMPLO FICTICIO». El enlace de reseña es `example.com`.
7. **Demo 3 para estética y academias**, sin fisioterapia ni nada clínico (regla de no tratar datos de salud).
8. **Contador de WhatsApp sin precios.** Muestra mensajes del mes frente a los 1.000 gratis por número, cuántos se pasarían del límite, y enlaza a la página de tarifas de Meta. Aclara que los recordatorios del día antes son plantillas de utilidad, que se cobran aparte.
9. **Clientes de la demo 2**: nombres de pila con inicial («Rosa M.»), para que no parezcan personas concretas.
10. **Tests con Vitest** (no había ninguno). Añadido `npm test`; no he añadido ESLint.
11. **Miniatura** `public/work/automatizaciones-800.webp`: una captura de la demo 1, para la vista previa al pasar el ratón en «Todos los proyectos».
12. **Temas excluidos:** el contenido nuevo respeta la regla 5 del encargo. No he tocado los textos que ya había en la home.

## Variables de entorno (todas opcionales)

| Variable | Qué hace |
| --- | --- |
| `NEXT_PUBLIC_RECEPCIONISTA_ENDPOINT` | URL del endpoint con LLM. Si está vacía, guion con reglas. Si el endpoint falla, la demo vuelve sola al guion. |
| `NEXT_PUBLIC_FACTURAS_ENDPOINT` | URL del endpoint con visión para facturas propias. |
| `LLM_API_KEY` | Clave del proveedor del LLM (solo servidor). |
| `LLM_PROVIDER` | `anthropic` (por defecto) u `openai`. |
| `LLM_MODEL` | Modelo. Con Anthropic, por defecto `claude-haiku-5-5`; con OpenAI, obligatorio. |
| `ALLOWED_ORIGIN` | Único origen al que se permite llamar a los endpoints (CORS). |
| `TWILIO_ENABLED` | Tiene que valer `1` para que el webhook responda; si no, devuelve 503. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | Credenciales de Twilio (el token también firma el estado de la llamada). |
| `TWILIO_FROM`, `OWNER_PHONE` | Número de Twilio y móvil del dueño para el SMS de resumen. |
| `PUBLIC_URL` | URL pública exacta del webhook (necesaria para validar la firma de Twilio). |

## Pasar la demo 1 a un número real

### Qué haría falta

1. **Cuenta de Twilio y número español.** Para números locales de España, Twilio pide documentación regulatoria (dirección en la zona). Alternativa: otro proveedor con número canario.
2. **Activar el servidor** (opción A del README: quitar `output: "export"` y crear 3 rutas de una línea; u opción B: proyecto aparte).
3. **Configurar el número**: Voice → «A call comes in» → `POST` a `PUBLIC_URL`.
4. **Desvío condicional** en el móvil del instalador («si no contesto, desvía a…»), para que siga usando su número de siempre.
5. **Confirmar el canal del aviso.** El código manda un SMS. Twilio no siempre permite SMS desde números españoles; puede hacer falta un remitente alfanumérico o mandarlo por WhatsApp o correo. **Sin verificar.**
6. **Si se usa el LLM en la llamada**, conectarlo en el webhook (ahora usa el guion) y medir la latencia: en voz, más de un par de segundos por turno se nota.
7. **Protección de datos para clientes reales:** aviso al llamante, registro de actividades de tratamiento, contrato de encargado con Twilio y con el proveedor del LLM, y decidir dónde se guardan los avisos y cuánto tiempo.
8. **Alojamiento:** el plan Hobby de Vercel es solo para uso personal no comercial; un servicio de pago para un cliente necesita el plan Pro (20 $/mes) u otro alojamiento.

### Cuánto costaría (aproximado)

Precios de lista de Twilio para España consultados el 19/12/2026, en dólares y sin impuestos:

| Concepto | Precio | Fuente |
| --- | --- | --- |
| Número local español | 5,50 $/mes | Twilio Voice pricing (España) |
| Recibir llamadas en número local | 0,0100 $/min | ídem |
| Reconocimiento de voz `<Gather>` (proveedor por defecto) | 0,02 $ por uso (cada turno) | ídem |
| Voz sintética básica | Gratis (las voces premium cuestan desde 0,0008 $ por 100 caracteres) | ídem |
| SMS saliente a España | 0,0875 $ por mensaje | Twilio SMS pricing (España) |
| Plan Pro de Vercel (si hace falta) | 20 $/mes | Vercel pricing |

**Estimación** (mía, no de ninguna fuente): una llamada de 2 minutos con 5 turnos ≈ 2 × 0,01 + 5 × 0,02 + 0,0875 ≈ **0,21 $** con el guion. Con un LLM pequeño, los céntimos por llamada dependen del modelo y del número de turnos; **no lo he medido**. Para 100 llamadas al mes: ≈ 5,50 + 21 ≈ **27 $/mes** en Twilio, más el LLM y el alojamiento.

Fuentes:
- Twilio Voice pricing, España: https://www.twilio.com/en-us/voice/pricing/es
- Twilio SMS pricing, España: https://www.twilio.com/sms/pricing/es
- Meta, precios de WhatsApp Business Platform: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
- Twilio, cambios de precio de WhatsApp de octubre de 2026: https://support.twilio.com/hc/en-us/articles/53100462475931-Notice-Changes-to-WhatsApp-s-Pricing-October-2026
- Vercel, Fair Use Guidelines (Hobby no comercial): https://vercel.com/docs/limits/fair-use-guidelines
- Google prohíbe «selectively soliciting positive reviews» (resumen del cambio de normas): https://www.seroundtable.com/google-review-guidelines-update-34201.html

## Enlaces

- Pull request: https://github.com/gabrielgilbord/Portfolio/pull/1 (contra `main`, sin fusionar).
- Preview de Vercel: la genera Vercel al abrir el PR si la integración con GitHub está activa. No la he podido comprobar.
