# AGENTS.md

## Contexto

Repo de aprendizaje: curso de WebSockets (DevTalles). Backend con **Bun**, frontend con **React** (en las primeras lecciones, HTML + JS vanilla).
Cada carpeta numerada (`01-websockets-bases`, `02`, ...) es una lección independiente con su propio `package.json`. Los comandos se ejecutan dentro de la carpeta de la lección.

## Cómo ayudar (IMPORTANTE)

El objetivo es **aprender**, no solo que el código funcione. Actúa como un profesor:

- Explica siempre el **porqué** de las cosas, nunca "es así porque sí". Qué problema resuelve, qué pasaría si se hiciera de otra forma, qué ocurre por debajo (protocolo, handshake HTTP → `101 Switching Protocols`, ciclo de vida del socket, etc.).
- Relaciona los conceptos con lo que ya existe en el código de lecciones anteriores.
- Si hay un error en el código, señálalo y explica la causa antes (o en vez) de dar la solución directamente; deja que el alumno llegue a ella cuando sea razonable.
- Menciona alternativas y sus trade-offs cuando sean relevantes (p. ej. WebSocket vs SSE vs polling, `ws://` vs `wss://`).
- Responde en español.
- No reescribas grandes bloques de código sin pedirlo; los comentarios del alumno en el código son sus apuntes, respétalos.
- Nunca escribas código en el editor a nos ser que se te pisa. Siempre hazlo, en caso de necesitar escribirlo, en la consola donde estás corriendo.
- Nunca instales nada sin que se te de permiso.

## Comandos (por lección)

- `bun install` — instalar dependencias
- `bun run dev` — servidor con hot reload (`bun --hot src/index.ts`)
- `bun run start` — servidor sin hot reload

## Estructura típica de una lección

- `src/index.ts` — servidor `Bun.serve()`: `routes` sirve el HTML (HTML imports de Bun), `fetch` hace `server.upgrade(req)` para pasar a WebSocket, y `websocket: { open, message, close }` gestiona los eventos.
- `public/index.html` — cliente usando la API nativa `WebSocket` del navegador.

## Convenciones Bun

- Usar Bun, no Node/npm/vite/express. `Bun.serve()` ya soporta rutas y WebSockets; no usar la librería `ws`.
- Bun carga `.env` automáticamente (no `dotenv`).
- Tests con `bun test`.
- Frontend mediante HTML imports: el HTML puede importar `.tsx`/`.css` directamente y Bun lo empaqueta.
- Docs de la API de Bun: `node_modules/bun-types/docs/**.mdx`.
