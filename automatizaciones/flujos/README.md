# Flujos de ejemplo para n8n

Dos flujos de demostración que hacen en n8n lo mismo que las demos 6 y 7 del portfolio, con nodos estándar
(Webhook, Schedule Trigger, Edit Fields/Set, IF, Google Sheets, Send Email y Respond to Webhook).
**No llevan credenciales ni datos reales**: hay que conectar tus cuentas y cambiar los textos marcados.

| Archivo | Qué hace |
| --- | --- |
| `leads-a-crm.n8n.json` | Un formulario o web envía el contacto a un webhook → se normaliza (correo en minúsculas, teléfono con +34, interés y urgencia) → se guarda en la hoja «Contactos» **sin duplicados** (si el correo ya existe, se actualiza la fila) → respuesta automática al cliente si dejó correo y aviso al dueño. Cada mañana de lunes a viernes revisa la hoja y avisa de los contactos abiertos que llevan 3 días o más sin moverse. |
| `cobro-facturas.n8n.json` | Cada mañana de lunes a viernes lee la hoja «Facturas», calcula los días respecto al vencimiento y envía el recordatorio que toque (3 días antes, el día del vencimiento, a los 7 y a los 15 días). Los lunes recupera los avisos que caían en fin de semana. Las facturas con la columna `pagada` rellena no reciben nada. |

## Cómo importarlo

1. En n8n: menú de un flujo nuevo → **Import from File** (o pega el JSON en el lienzo).
2. Abre cada nodo de **Google Sheets**, elige tu credencial y cambia `PEGA_AQUI_EL_ID_DE_TU_HOJA` por la URL de tu hoja.
3. Abre los nodos **Send Email**, elige tu credencial SMTP y cambia `avisos@tu-dominio.example` y `tu-correo@tu-dominio.example`.
4. Revisa los textos de los correos y actívalo.

### Columnas que esperan las hojas

- **Contactos:** `email`, `telefono`, `nombre`, `canal`, `interes`, `urgente`, `etapa`, `mensaje`, `creado`, `actualizado`.
- **Facturas:** `numero`, `cliente`, `email`, `importe`, `vence` (AAAA-MM-DD), `pagada` (vacía si no está pagada).

### Probar el webhook de contactos

```bash
curl -X POST https://TU-N8N/webhook/nuevo-contacto \
  -H 'content-type: application/json' \
  -d '{"nombre":"Ana Demo","email":"ana.demo@example.com","telefono":"600000000","mensaje":"Quería un presupuesto","canal":"web"}'
```

## Qué se ha comprobado

Importados con la CLI de n8n 2.50 y ejecutados en local los nodos de lógica (normalización, cálculo del paso, IF y
redacción) con datos de prueba. **No** se han probado los nodos de Google Sheets ni de correo, porque necesitan
credenciales reales. Detalle en `docs/automatizaciones-informe.md`.
