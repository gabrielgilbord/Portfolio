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

---

# Fase 2

Trabajo hecho de forma autónoma el 19/12/2026, en la misma rama `automatizaciones` (PR #1).

## Qué está terminado

| # | Demo | Estado |
| --- | --- | --- |
| 6 | Contactos que llegan solos al CRM (`leads-a-crm`) | **Terminada**, en español e inglés (también la parte interactiva). Formulario o mensaje pegado → extracción → deduplicación y fusión → clasificación y etapa → tablero (arrastrar o botones/selector por teclado) y vista de hoja → respuesta automática y aviso al dueño → recordatorios por días sin moverse. Exportación CSV. Flujo de n8n descargable. |
| 7 | Cobro de facturas pendientes (`cobro-facturas`) | **Terminada**, en español e inglés. Control de «hoy», recordatorios a −3, 0, +7 y +15 días (fin de semana y festivos → siguiente día hábil), se detiene al marcar pagada, resumen pendiente/vencido/cobrado. Flujo de n8n descargable. |
| 8 | De Excel a un programa de facturación (`excel-a-facturacion`) | **Terminada**, en español e inglés. Lee XLSX y CSV en el navegador, propone el mapeo (editable), normaliza, valida y da informe y dos CSV limpios. 4 archivos de ejemplo descargables (ordenado y desordenado, en cada idioma). |
| — | Flujos de n8n (`automatizaciones/flujos/`) | **Terminados** y probados en parte (ver abajo). |
| — | Índice en tres bloques, sección «Para gestorías», tarjeta del portfolio y README | **Terminado.** |
| — | Traducción de la parte interactiva de las demos 2 y 5 | **Terminada.** |
| — | Traducción de la parte interactiva de las demos 1, 3 y 4 | **Pendiente.** En inglés siguen mostrando el aviso «The interactive demo runs in Spanish». La 1 y la 3 son motores de conversación en español; traducirlas bien es casi rehacer las reglas. |

## Qué he ejecutado y verificado

| Comando / prueba | Resultado |
| --- | --- |
| `npm run typecheck` | Sin errores |
| `npm test` (Vitest) | **83/83**: recepcionista 15, demos 2-5 + inglés 27, contactos 11, cobros 9, Excel y NIF 13, integraciones 8 |
| `npm run build` | Correcto: 16 páginas de automatizaciones (índice + 8 demos, en 2 idiomas) |
| Playwright, demos nuevas, **es y en**, **390 px y 1366 px**, modo demo | **126/126** comprobaciones, **0 errores de consola** |
| Playwright, las 5 demos anteriores (regresión) | **68/68**, 0 errores de consola |
| CLI de n8n 2.50.16 (con Node 24) | Los dos flujos se **importan** sin errores. Ejecuté en local los nodos de lógica con datos de prueba: «Normalizar contacto» (correo en minúsculas sacado del mensaje, teléfono a +34, interés «presupuesto», urgente) y «Calcular paso» + IF + «Redactar recordatorio» (5 facturas: salen las de −3, 0 y +7 días; no salen la de +4 ni la pagada). |

Qué comprueba Playwright en las demos nuevas, en cada idioma y tamaño: el índice tiene 3 bloques y la sección para gestorías con el botón de correo; en la 6, el tablero empieza con 3 contactos, los ejemplos extraen nombre, teléfono y correo, el correo se marca urgente, el duplicado se fusiona (5 tarjetas), una tarjeta se mueve **con teclado** (y arrastrando en escritorio), la vista de hoja tiene las filas, el CSV tiene 11 columnas y la cabecera esperada, aparecen recordatorios al simular días y el JSON de n8n se descarga; en la 8, el ejemplo desordenado da el informe, detecta la letra de control del NIF y el total que no cuadra, quita 2 duplicados, se puede cambiar el mapeo, se descargan los dos CSV y el XLSX ordenado sale con «24 correctas, 0 avisos, 0 errores»; no aparecen «VeriFactu», «AEAT» ni «compatible»; en la 7, el resumen, 4 recordatorios y ninguno en sábado o domingo, y al marcar pagada se detiene; en inglés, las demos 2 y 5 muestran textos y mensajes en inglés. Ninguna página tiene scroll horizontal.

### No verificado

- **Nodos de Google Sheets y de correo de los flujos de n8n**: necesitan credenciales reales. Tampoco he probado el webhook de contactos de punta a punta ni la importación desde la interfaz web de n8n (solo con la CLI).
- **XLSX reales variados**: el lector cubre la primera hoja, celdas compartidas, texto en línea y fechas como número de serie. No está probado con libros con fórmulas sin valor guardado, celdas combinadas ni `.xls` antiguo (este último no se admite y la demo lo dice).
- **Importar los CSV en un programa de facturación concreto**: a propósito, no se afirma compatibilidad con ninguno.
- **Lectores de pantalla reales** y Safari/Firefox.

## Decisiones que tomé sin preguntarte

1. **Negocios de ejemplo**: «Reformas Ejemplo / Example Renovations» (demo 6) y «Estudio Ejemplo / Example Studio» (demo 7). Correos `@example.com` y teléfonos de ejemplo (en inglés, números del rango reservado para ficción en Reino Unido).
2. **NIF de los ejemplos**: válidos por algoritmo pero con patrones de prueba (`12345678Z`, `X1234567L`) o números de relleno con «Ejemplo/Demo/Prueba» en el nombre. Los archivos llevan una fila «DATOS FICTICIOS PARA UNA DEMO», que el procesador ignora (filas con menos de dos celdas).
3. **Deduplicación** por correo **o** teléfono normalizados. Al fusionar se conserva lo que ya había, se suma el mensaje, la urgencia y el interés solo suben, y un contacto «perdido» vuelve a «nuevo». Un contacto sin correo ni teléfono se guarda pero se avisa de que no se puede comprobar si está repetido.
4. **Recordatorios de contactos**: los urgentes avisan a la mitad del plazo.
5. **CSV de la demo 6**: cabeceras en inglés (First Name, Last Name, Email, Phone Number, Lead Status…), que son las habituales en importaciones de CRM, separado por comas. En la página se nombran HubSpot, GoHighLevel, Pipedrive, Airtable y Google Sheets solo como sitios a los que se pueden llevar los contactos, sin logos ni alianzas.
6. **Cobros**: «pendiente» = sin pagar y aún no vencida (incluye «vence hoy»); «vencido» = sin pagar y pasada la fecha. Un pago con fecha futura no cuenta todavía. No se programan recordatorios anteriores a la emisión. Después del de +15 días, la demo sugiere una llamada en vez de seguir escribiendo. Un test comprueba que los textos no contienen palabras como abogado, intereses, recargo o acciones legales (ni sus equivalentes en inglés).
7. **Excel**: fechas «dd/mm» por defecto y «mm/dd» si el segundo número pasa de 12; «1.234» se lee como mil doscientos treinta y cuatro. Los NIF inválidos se marcan como error y no se usan para buscar clientes con varios NIF, para no llenar el informe de avisos repetidos. El CSV en español usa «;» y coma decimal; en inglés, «,» y punto.
8. **Lector de XLSX propio** con `fflate` (8 KB, sin vulnerabilidades conocidas) en vez de SheetJS, cuyo paquete en npm está anticuado.
9. **Flujos de n8n**: el original vive en `automatizaciones/flujos/`; `npm run build` y `npm run dev` lo copian a `public/` para descargarlo (la copia está en `.gitignore`). Los flujos se ejecutan de lunes a viernes a las 9:00 y los lunes recuperan los avisos del fin de semana. Para validarlos tuve que usar Node 24 en local (n8n 2.x no arranca con Node 22).
10. **Sin ayudas públicas ni «subvencionable»** en ningún texto nuevo; tampoco «VeriFactu», «AEAT» ni «compatible con…».

## Capturas nuevas

En `docs/capturas/fase2/`: índice (escritorio es, móvil en), contactos al CRM (escritorio en, móvil es), Excel a facturación (escritorio es, móvil en) y cobros (escritorio en, móvil es).

## Prueba manual de las 8 demos (19/12/2026, noche)

La preview de Vercel está protegida con inicio de sesión de Vercel, así que no pude abrirla desde fuera. Probé la misma build en Chrome local, a 390 px y 1366 px, usando las demos como un visitante: mensajes escritos por mí, archivos propios y errores a propósito. Encontré y arreglé esto (cada caso tiene ahora su test):

| Demo | Qué pasaba | Arreglo |
| --- | --- | --- |
| 1 Recepcionista | Aceptaba «asdf» como nombre; y «me llamo Pedro Suárez» dicho después no lo corregía, así que la ficha salía a nombre de «Asdf». | Rechaza tecleo al azar y palabras como «prueba» o «nada»; «me llamo…» corrige el nombre en cualquier paso y repite la pregunta pendiente. |
| 3 Citas | «Cámbiala al lunes a las 10» con las 10 ocupadas no lo decía; «el lunes 28» se leía como el lunes más cercano; «¿cuánto cuesta?» repetía la lista de horas. | Avisa «a las 10:00 no me cabe» con las horas más cercanas; el número de día manda sobre el nombre; responde que los precios los confirma una persona. |
| 5 Reseñas | «No estoy nada contento» y «Bien pero llegaron tarde» se tomaban como positivas (sin avisar al dueño). | Detecta negaciones delante de palabras positivas («no… contento», «not… happy») y los retrasos. |
| 2 Presupuestos | «Tras 1 intentos». | Singular/plural correcto en los dos idiomas. |
| 6 Contactos | Un correo firmado «Un saludo, / Marta Gil / Tel. …» no sacaba el nombre; sin nombre, el aviso al dueño repetía el teléfono o el correo dos veces; un formulario sin mensaje dejaba unas comillas vacías; al mover una tarjeta con los botones se perdía el foco. | Lee la firma aunque le siga el teléfono; «Sin nombre · contacto»; sin comillas vacías; el foco sigue en la tarjeta movida. |
| 8 Excel | Una imagen subida se leía como CSV y daba un informe de «3 filas». | Detecta imágenes, PDF y `.xls` antiguos y pide un XLSX o CSV. |
| 4 Facturas | En español los avisos ponían «7.00 €». | Coma decimal. |

Comprobado a mano sin fallos: llamada completa con datos corregidos, reserva escribiendo «la segunda», cambio y cancelación de cita; presupuestos con reglas extremas (1 intento, sin días laborables, campo vacío); cobros con «hoy» en sábado, pagar y deshacer; facturas propias rellenadas a mano; un TSV propio con cabeceras en inglés («Invoice Date», «Bill To», «Grand Total»), números repetidos y NIF con letra mal en la demo 8; mensajes propios en inglés en la demo 6; mover tarjetas solo con teclado.

Después de los arreglos: `npm test` **92/92**, typecheck sin errores, build correcto y Playwright **68/68** (demos 1-5) + **126/126** (demos 6-8, es/en, 390/1366 px), 0 errores de consola.

Sigue sin verificar: el micrófono y la voz de la demo 1 (sin micrófono aquí) y la preview de Vercel en sí (pide tu sesión).

## Rutas en inglés

La versión inglesa usaba la ruta en español (`/en/automatizaciones/leads-a-crm/`). Ahora cada idioma tiene la suya:

- Español: `/es/automatizaciones/<slug>/` (sin cambios).
- Inglés: `/en/automations/<slug>/` con slugs en inglés: `phone-receptionist`, `quote-follow-up`, `whatsapp-bookings`, `supplier-invoices-to-sheet`, `review-requests`, `leads-to-crm`, `invoice-chasing` y `excel-to-invoicing`.
- Las rutas mezcladas ya no se generan. `vercel.json` redirige con 308 las antiguas `/en/automatizaciones/…` y `/es/automations/…` a su equivalente, y `/automations/…` a la versión inglesa.
- El selector de idioma, el menú, la home, la lista de proyectos, los enlaces entre demos, `canonical`, `hreflang` y el sitemap usan las rutas nuevas.

Verificado: typecheck, `npm test` **94/94**, build (18 páginas: 2 índices + 8 demos × 2), un rastreo de todos los enlaces de las 18 páginas (todas dan 200, ninguna ruta mezclada, selector de idioma, `hreflang`, `canonical` y sitemap correctos) y Playwright **68/68 + 126/126** con las rutas nuevas. **Sin verificar:** las redirecciones de `vercel.json`, que solo funcionan en Vercel.

## Recepcionista en inglés (demo 1)

La parte interactiva de la recepcionista ya funciona en inglés en `/en/automations/phone-receptionist/`: saludo, preguntas, confirmación y cierre («Example Plumbing»), avisos de seguridad (gas, humo, agua) con «112 (or your local emergency number)», ficha (Problem, Name, Phone, Area, Priority, Trade), resumen para el dueño («🔴 URGENT · New job…») y ejemplos en inglés. Entiende «my name is / I'm / it's / this is» (con «I'm locked out» no toma «locked» por un nombre), números españoles, internacionales (+44 7700 900123) y nacionales de 10-11 cifras (07700 900123), sí/no en inglés («yep», «that's right», «nope»), urgencia («not urgent», «no rush», «burst», «flooding», «no power», «smell gas»…) y presupuesto («quote», «how much», «replace»). El dictado y la voz usan el inglés del navegador. Si se activa el modo con LLM, el endpoint recibe `lang` y responde en inglés.

Verificado: `npm test` **101/101** (7 tests nuevos en inglés), typecheck, build, Playwright de la demo en inglés a 390 y 1366 px **18/18** sin errores de consola, una conversación libre en inglés escrita a mano (con corrección del nombre) y regresión **68/68 + 126/126** y rastreo de rutas sin fallos. **Sin verificar:** el micrófono y la voz en inglés (aquí no hay micrófono).

Quedan solo en español las demos 3 (citas) y 4 (facturas a hoja).

## Arreglos del 20/12/2026 (fallos encontrados en producción)

Cada fallo tiene su test en Vitest y su comprobación en el navegador (`arreglos.py`, 18/18).

| Fallo | Arreglo |
|---|---|
| Recepcionista: «Hola, me llamo Pedro Suárez» se guardaba como problema | Solo se guarda como problema un texto que describe algo (oficio, urgencia, riesgo o al menos 3 palabras con contenido). El saludo y el nombre se apuntan donde toca. |
| Recepcionista: una dirección dada al pedir el teléfono se perdía | Los datos que da el cliente fuera de orden se guardan en su campo y se salta la pregunta. |
| Recepcionista: «Sí, es urgente» se guardaba como zona | La pregunta de zona rechaza urgencias, sí/no, teléfonos, nombres y oficios. |
| Recepcionista: «se me sale el agua del calentador» sin aviso | Ahora da el aviso de seguridad y se marca urgente (también en inglés: «flooding», «burst»…). |
| Citas ofrecía huecos el 25 de diciembre | Festivos nacionales (más Jueves y Viernes Santo) cerrados en el chat y en la agenda («Cerrado · festivo»). No incluye festivos autonómicos ni locales. |
| Cobros y presupuestos programaban avisos en Navidad | Los días hábiles se saltan los mismos festivos. |
| Reseñas: «quedó regular, el grifo hace ruido» no se detectaba | Más palabras de queja, y un comentario neutro con contenido pasa al dueño para que lo lea y no se pide reseña. |
| Género («no ha quedado contento», «sigues interesado») | Textos reescritos sin género. |
| Citas y Facturas de proveedores, en español en la versión inglesa | Traducidas (chat, agenda, contador, hoja, avisos y CSV). Las facturas de ejemplo siguen siendo españolas, porque es lo que la demo procesa. |
| CRM: el ejemplo de duplicado solo funcionaba tras el de Instagram | Si el contacto original no está, se añade antes. |
| CRM: apóstrofo delante de los teléfonos en el CSV | La protección contra fórmulas ya no toca teléfonos ni importes (`+34…`, `-10,00`) y sigue protegiendo `=`, `@` y `+`/`-` seguidos de texto. |
