# Plan: demos de automatización

## Lo que hay en el repo

- Next.js 16 (App Router) con `output: "export"`: el sitio es **100 % estático**, sin funciones de servidor.
- TypeScript estricto, React 19, GSAP + Lenis, CSS Modules, variables CSS en `globals.css` (estética «lienzo de herramienta de diseño»: punteado, marcos blancos, azul de selección `--sel`, rojo de cota `--red`, Archivo + JetBrains Mono).
- Bilingüe: `/en/` y `/es/`; todo el texto vive en `src/lib/content.ts` como `{ en, es }`.
- No hay `AGENTS.md`, `CLAUDE.md` ni `.claude/`. No hay ESLint ni tests configurados.

## Decisiones

1. **Demos en el navegador.** Como el sitio es export estático, toda la lógica de modo demo corre en el cliente. El código de servidor (LLM con salida validada, extracción con visión, webhook de Twilio) queda en `integrations/` como funciones listas para desplegar aparte, **no activas**. El cliente solo las usa si se define `NEXT_PUBLIC_*_ENDPOINT` (una URL, no un secreto).
2. **Rutas:** `/{lang}/automatizaciones/` y `/{lang}/automatizaciones/{slug}/`, con los slugs en español en los dos idiomas. Redirección `/automatizaciones/*` → `/es/automatizaciones/*` en `vercel.json`.
3. **Idioma:** página índice y páginas de cada demo en es y en. La simulación (conversación, mensajes, facturas) va en español, porque es el mercado; en inglés se avisa.
4. **Lógica pura** en `src/lib/automatizaciones/*.ts`, con tests en Vitest (`npm test`).
5. Sin datos inventados: negocios «Fontanería Ejemplo», «Estética Ejemplo»; sin cifras de ahorro, ni logos, ni testimonios.

## Orden

1. Estructura común (rutas, datos de las demos, plantilla de página, diagrama SVG).
2. Demo 1: recepcionista (guion con reglas + voz + ficha + resumen + prioridad).
3. Demos 2, 3, 5.
4. Demo 4.
5. Menú, home y lista de proyectos.
6. Tests, typecheck, build, Playwright (390 px y escritorio) y capturas.
7. README, `.env.example`, informe y PR.
