# Arquitectura · Screaming architecture (Ciber Sudoku 2077)

Este proyecto usa **screaming architecture** (arquitectura que grita): al abrir `src/` se entiende
**de qué trata el producto** (**Ciber Sudoku 2077**), no con qué tecnología está hecho. Cada carpeta de
primer nivel es una **funcionalidad del negocio**, y cada funcionalidad contiene todo lo suyo: modelo,
SQL parametrizado, rutas HTTP, cliente del frontend y vista.

> El término viene de Robert C. Martin: así como el plano de una casa "grita" *cocina*, *dormitorio*,
> *baño*, la estructura de un sistema debe gritar *games*, *puzzles*, *stats*, *users*, no
> *controllers*, *models*, *services*.

## Estructura real de Ciber Sudoku 2077

```
src/
├── games/                  ← Partidas guardadas, tablero actual, notas, jugadas y modo cubo
│   ├── game.model.ts       tipos TypeScript + validación Zod (partidas y jugadas)
│   ├── game.repository.ts  SQL parametrizado sobre `games` y `moves`
│   ├── game.routes.ts      endpoints HTTP bajo `/api/games`
│   ├── game.api.ts         cliente HTTP del frontend para `/api/games`
│   └── game.view.ts        vista base de partidas (DOM)
├── puzzles/                ← Catálogo de retos, dificultades, modo clásico/cubo y etiquetas
│   ├── puzzle.model.ts     tipos TypeScript + validación Zod (retos, filtros y etiquetas)
│   ├── puzzle.repository.ts SQL parametrizado sobre `puzzles`, `tags` y `puzzle_tags`
│   ├── puzzle.routes.ts    endpoints HTTP bajo `/api/puzzles`
│   ├── puzzle.api.ts       cliente HTTP del frontend para `/api/puzzles`
│   └── puzzle.view.ts      vista base del catálogo de retos (DOM)
├── stats/                  ← Historial, tiempos y estadísticas agregadas de partidas
│   ├── stat.model.ts       tipos TypeScript + filtros Zod (reutiliza tipos de `puzzles/puzzle.model.ts`)
│   ├── stat.repository.ts  consultas SQL agregadas con JOIN sobre `games` y `puzzles`
│   ├── stat.routes.ts      endpoints HTTP bajo `/api/stats`
│   ├── stat.api.ts         cliente HTTP del frontend para `/api/stats`
│   └── stat.view.ts        vista base de estadísticas (DOM)
├── users/                  ← Jugadores registrados, roles y base de autenticación
│   ├── user.model.ts       tipos TypeScript + validación Zod (nunca expone `password_hash`)
│   ├── user.repository.ts  SQL parametrizado sobre `users`
│   ├── user.routes.ts      endpoints HTTP bajo `/api/users`
│   └── user.api.ts         cliente HTTP del frontend para `/api/users`
├── shared/                 ← Lo técnico y reutilizable, sin dependencias de ninguna funcionalidad
│   ├── config.ts  db.ts  logger.ts  http-client.ts  operation-log.ts
│   ├── structures/         estructuras de datos propias (E3): pila, lista, cola, tabla hash
│   └── algorithms/         algoritmos propios (E4/E9): ordenamiento, búsqueda, backtracking y benchmark
└── app/                    ← Arranque: conecta las funcionalidades (composición raíz)
    ├── server.ts           arranca la API y maneja las señales (SIGINT, SIGTERM)
    ├── create-app.ts       monta `/api/games`, `/api/puzzles`, `/api/stats` y `/api/users`
    └── web/                index.html, main.ts (arranca las vistas), styles.css
```

Sin leer una línea de código, abrir `src/` deja claro que el producto es un sistema de Sudoku con
partidas, retos, estadísticas y usuarios. Con capas técnicas (`controllers/`, `models/`, `services/`)
podría ser cualquier aplicación.

## Mapa de funcionalidades del producto

| Funcionalidad | Carpeta | Ruta base API | Tablas PostgreSQL |
| --- | --- | --- | --- |
| Partidas, progreso, notas y jugadas (clásico y modo cubo) | `src/games/` | `/api/games` | `games`, `moves` |
| Catálogo de retos, dificultades, modos y etiquetas N:M | `src/puzzles/` | `/api/puzzles` | `puzzles`, `tags`, `puzzle_tags` |
| Historial, tiempos y reportes agregados | `src/stats/` | `/api/stats` | Consultas agregadas sobre `games` y `puzzles` |
| Registro, perfil y roles de jugadores | `src/users/` | `/api/users` | `users` |
| Infraestructura técnica, estructuras (E3) y algoritmos (E4/E9) | `src/shared/` | — | — |
| Arranque del servidor Express y punto de entrada web | `src/app/` | `/api/health` | — |

## Reglas

| Regla | Por qué |
| --- | --- |
| Una carpeta por funcionalidad, con nombre del negocio en inglés y en plural (`games`, `puzzles`, `stats`, `users`) | La estructura cuenta qué hace el producto |
| Cada funcionalidad tiene su `*.model.ts` | Sus tipos y esquemas Zod son el contrato entre API, base de datos y pantalla |
| Prohibidas en `src/` las carpetas por capa técnica: `controllers`, `models`, `services`, `routes`, `views`, `utils`, `lib`, `server`, `web`… | Repartirían una funcionalidad en cinco lugares |
| `shared/` no importa nada de ninguna funcionalidad | Lo compartido no puede depender del negocio |
| Las funcionalidades no importan nada de `app/` | `app/` conecta las funcionalidades, no al revés |
| Una funcionalidad puede usar otra solo a través de su `*.model.ts` o su repositorio (por ejemplo `stats` usa tipos de `puzzles/puzzle.model.ts`) | Así el acoplamiento se ve y se controla |
| Las migraciones viven en `db/migrations/` | PostgreSQL necesita un único orden de migraciones |

`tests/unit/architecture.test.ts` comprueba estas reglas en cada `npm test` y en la CI. Si alguien crea
`src/controllers/`, la CI queda en rojo.

## Cómo agregar una funcionalidad nueva

1. Crea la carpeta en plural y en inglés: por ejemplo `src/tournaments/`.
2. Define `tournament.model.ts`: tipos TypeScript estrictos y esquemas Zod.
3. Crea una migración nueva en `db/migrations/00N_tournaments.sql` (nunca edites una migración existente).
4. Escribe `tournament.repository.ts`: consultas SQL escritas a mano y parametrizadas (`$1`, `$2`…).
5. Crea `tournament.routes.ts` y móntalo en `src/app/create-app.ts`: `app.use('/api/tournaments', …)`.
6. Agrega `tournament.api.ts` y `tournament.view.ts` y conéctala en `src/app/web/main.ts`.
7. Añade pruebas unitarias en `tests/unit/` y de integración en `tests/integration/`.

## Diagrama

```mermaid
flowchart LR
  U[Navegador] -->|HTTP| W[app/web<br/>main.ts]
  W --> VG[games/game.view.ts]
  W --> VP[puzzles/puzzle.view.ts]
  W --> VS[stats/stat.view.ts]

  VG -->|fetch /api/games| A[app/create-app.ts]
  VP -->|fetch /api/puzzles| A
  VS -->|fetch /api/stats| A

  A --> RG[games/game.routes.ts<br/>game.repository.ts]
  A --> RP[puzzles/puzzle.routes.ts<br/>puzzle.repository.ts]
  A --> RS[stats/stat.routes.ts<br/>stat.repository.ts]
  A --> RU[users/user.routes.ts<br/>user.repository.ts]

  RG -->|SQL parametrizado| D[(PostgreSQL)]
  RP -->|SQL parametrizado| D
  RS -->|SQL agregado / JOIN| D
  RU -->|SQL parametrizado| D

  RG -. usa .-> S[shared/<br/>db · logger · structures · algorithms]
  RP -. usa .-> S
  RS -. usa .-> S
  RU -. usa .-> S
```
