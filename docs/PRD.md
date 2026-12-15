# PRD · Sudoku

> Documento de requisitos del producto (Product Requirements Document).
> Complétalo en el Sprint 0 (historia H0.3) y pide la aprobación del profesor en un Issue.
> Cada requisito funcional (RF) se convierte en un Issue con la plantilla "Historia de usuario".

| Campo | Valor |
| --- | --- |
| Alumno | Carlos Solórzano |
| Proyecto n.º | 30 |
| Sitio de referencia | Sudoku.com |
| Compañero revisor | Por asignar |
| URL desplegada | (se completa en el Sprint 5) |

## 1. Problema

Quienes juegan Sudoku en línea suelen enfrentarse a interfaces saturadas de anuncios, falta de persistencia de partidas o tableros estáticos sin variantes como un modo cubo. Además, muchas plataformas dependen de tableros fijos en lugar de generar y resolver retos dinámicamente. Esto afecta a jugadores y estudiantes que buscan jugar, guardar su progreso y contar con opción de modo cubo y resolución algorítmica.

## 2. Usuarios

- **Usuario principal:** Jugador o estudiante que quiere resolver tableros de Sudoku clásico o en modo cubo por dificultad, usar pistas/notas y guardar sus partidas desde computadora o teléfono.
- **Usuario secundario:** Jugador recurrente o administrador que revisa historial de partidas, tiempos, estadísticas o gestiona registros del sistema.

## 3. Objetivo y métrica de éxito

Un jugador inicia o reanuda una partida de Sudoku (clásico o en modo cubo) y registra una jugada válida en menos de 2 segundos, con generación o validación de tablero en menos de 100 ms.

## 4. Alcance del MVP

Entre 5 y 8 funcionalidades que SÍ entran este semestre.

1. Gestión de partidas de Sudoku (crear, guardar, reanudar, validar jugadas y opción de modo cubo).
2. Generación y resolución de tableros mediante backtracking.
3. Catálogo de retos y niveles de dificultad.
4. Historial, tiempos y estadísticas de partidas.
5. Gestión de usuarios, sesiones y roles.

### Funcionalidades → carpetas de `src/` (screaming architecture)

Cada funcionalidad del alcance será una carpeta en `src/`. Nómbralas en inglés y en plural.

| Funcionalidad | Carpeta |
| --- | --- |
| Partidas y tableros (con opción de modo cubo) | `src/games` |
| Retos y niveles de dificultad | `src/puzzles` |
| Historial y estadísticas | `src/stats` |
| Usuarios y autenticación | `src/users` |
| Algoritmo de backtracking y estructuras compartidas | `src/shared` |

## 5. Fuera de alcance

Lo que NO vas a construir.

- Multijugador competitivo en tiempo real.
- Aplicaciones móviles nativas separadas (se prioriza la web responsive).

## 6. Requisitos funcionales

| ID | Requisito | Prioridad (alta, media, baja) |
| --- | --- | --- |
| RF-01 | Generar y validar tableros de Sudoku por nivel de dificultad. | alta |
| RF-02 | Resolver tableros y ofrecer pistas mediante backtracking. | alta |
| RF-03 | Jugar Sudoku clásico y alternar a la opción de modo cubo guardando el progreso. | alta |
| RF-04 | Guardar y reanudar partidas respaldadas por base de datos y API propia. | alta |
| RF-05 | Registrar usuarios, iniciar sesión y consultar historial y estadísticas. | media |

## 7. Requisitos no funcionales

- Responsive, móvil primero (375 px y 1280 px).
- Lighthouse ≥ 90 en Accesibilidad y Buenas prácticas.
- 0 errores en la consola del navegador.
- Funciona con 10.000 registros sin congelarse.

### 8. Modelo de datos

El esquema relacional consta de **6 tablas** en PostgreSQL:

- **`USERS`**: jugadores registrados, credenciales/perfil y rol.
- **`PUZZLES`**: catálogo de tableros generados (dificultad, modo clásico o cubo, tablero inicial y solución).
- **`GAMES`**: partidas iniciadas o guardadas por un usuario sobre un tablero (estado actual, notas en JSON, tiempo y estado de la partida).
- **`MOVES`**: historial de jugadas y anotaciones realizadas en una partida (incluye la cara en modo cubo).
- **`TAGS`**: etiquetas o colecciones para clasificar los retos (por ejemplo: `classic`, `cube-mode`, `daily`, `speedrun`).
- **`PUZZLE_TAGS`**: tabla intermedia que resuelve la relación **muchos a muchos (N:M)** entre `PUZZLES` y `TAGS`.

```mermaid
erDiagram
  USERS ||--o{ GAMES : juega
  PUZZLES ||--o{ GAMES : origina
  GAMES ||--o{ MOVES : registra
  PUZZLES ||--o{ PUZZLE_TAGS : clasifica
  TAGS ||--o{ PUZZLE_TAGS : agrupa

  USERS {
    int id PK
    text username UK
    text email UK
    text password_hash
    text role
    timestamptz created_at
  }
  PUZZLES {
    int id PK
    text difficulty
    text mode
    text initial_board
    text solution
    timestamptz created_at
  }
  GAMES {
    int id PK
    int user_id FK
    int puzzle_id FK
    text current_board
    text notes_json
    int elapsed_seconds
    text status
    timestamptz updated_at
  }
  MOVES {
    int id PK
    int game_id FK
    int row_index
    int col_index
    text cube_face
    int previous_value
    int new_value
    boolean is_note
    timestamptz created_at
  }
  TAGS {
    int id PK
    text name UK
    text slug UK
  }
  PUZZLE_TAGS {
    int puzzle_id PK, FK
    int tag_id PK, FK
    timestamptz assigned_at
  }
```

## 9. Reto técnico distintivo

Generador y solucionador por backtracking: implementar el algoritmo con retroceso para crear tableros válidos y encontrar soluciones respetando las reglas del juego y la opción de modo cubo, apoyándose en estructuras de datos propias.

## 10. Riesgos y preguntas abiertas

Definir cómo se presenta e interactúa el modo cubo en la interfaz y cómo se persiste el estado de la partida.

Confirmar el compañero revisor asignado para completar la tabla inicial.

Cuidar el rendimiento del backtracking en tableros difíciles para evitar bloqueos en la interfaz.
