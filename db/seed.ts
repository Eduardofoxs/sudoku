// Datos de prueba (historia H10.3). Ejecuta: npm run seed
//
// Carga 10.000 partidas en `games` usando `generate_series` junto con registros base
// en `users`, `puzzles`, `tags`, `puzzle_tags` y `moves`.
// Es reproducible: limpia las tablas y siempre deja los mismos datos.
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Falta DATABASE_URL. Copia .env.example a .env.');
  process.exit(1);
}

const TOTAL_GAMES = 10_000;
const SAMPLE_BOARD = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
const SAMPLE_SOLUTION = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

const client = new pg.Client({ connectionString: url });
await client.connect();

try {
  await client.query('BEGIN');

  await client.query('TRUNCATE puzzle_tags, moves, games, puzzles, tags, users RESTART IDENTITY CASCADE');

  await client.query(
    `INSERT INTO users (username, email, password_hash, role, created_at)
     VALUES
       ('cyber_player_1', 'player1@cibersudoku.local', 'hash_demo_player_01', 'player', '2026-01-10T10:00:00Z'),
       ('cyber_player_2', 'player2@cibersudoku.local', 'hash_demo_player_02', 'player', '2026-01-11T10:00:00Z'),
       ('cube_runner', 'cube@cibersudoku.local', 'hash_demo_player_03', 'player', '2026-01-12T10:00:00Z'),
       ('sys_admin', 'admin@cibersudoku.local', 'hash_demo_admin_001', 'admin', '2026-01-01T08:00:00Z')`,
  );

  await client.query(
    `INSERT INTO puzzles (difficulty, mode, initial_board, solution, created_at)
     VALUES
       ('easy', 'classic', $1, $2, '2026-02-01T12:00:00Z'),
       ('medium', 'classic', $1, $2, '2026-02-02T12:00:00Z'),
       ('hard', 'classic', $1, $2, '2026-02-03T12:00:00Z'),
       ('medium', 'cube', $1, $2, '2026-02-04T12:00:00Z'),
       ('hard', 'cube', $1, $2, '2026-02-05T12:00:00Z')`,
    [SAMPLE_BOARD, SAMPLE_SOLUTION],
  );

  await client.query(
    `INSERT INTO tags (name, slug)
     VALUES
       ('Classic 9x9', 'classic-9x9'),
       ('Cube Mode', 'cube-mode'),
       ('Backtracking', 'backtracking'),
       ('Speedrun', 'speedrun')`,
  );

  await client.query(
    `INSERT INTO puzzle_tags (puzzle_id, tag_id, assigned_at)
     VALUES
       (1, 1, '2026-02-01T12:05:00Z'),
       (1, 3, '2026-02-01T12:05:00Z'),
       (2, 1, '2026-02-02T12:05:00Z'),
       (3, 4, '2026-02-03T12:05:00Z'),
       (4, 2, '2026-02-04T12:05:00Z'),
       (5, 2, '2026-02-05T12:05:00Z'),
       (5, 4, '2026-02-05T12:05:00Z')`,
  );

  await client.query(
    `INSERT INTO games (user_id, puzzle_id, current_board, notes_json, elapsed_seconds, status, updated_at)
     SELECT
       ((n - 1) % 3) + 1 AS user_id,
       ((n - 1) % 5) + 1 AS puzzle_id,
       $1 AS current_board,
       '{"cell_0_2":[1,4]}' AS notes_json,
       (n * 15) % 3600 AS elapsed_seconds,
       CASE
         WHEN n % 5 = 0 THEN 'completed'
         WHEN n % 17 = 0 THEN 'abandoned'
         ELSE 'in_progress'
       END AS status,
       timestamptz '2026-03-01T00:00:00Z' + (n || ' minutes')::interval AS updated_at
     FROM generate_series(1, $2::int) AS n`,
    [SAMPLE_BOARD, TOTAL_GAMES],
  );

  await client.query(
    `INSERT INTO moves (game_id, row_index, col_index, cube_face, previous_value, new_value, is_note, created_at)
     VALUES
       (1, 0, 2, 'front', 0, 4, false, '2026-03-01T00:02:00Z'),
       (1, 0, 3, 'front', 0, 6, true, '2026-03-01T00:03:00Z'),
       (4, 1, 1, 'right', 0, 7, false, '2026-03-01T00:04:00Z')`,
  );

  await client.query('COMMIT');
  console.log(`Listo: ${TOTAL_GAMES.toLocaleString('es-VE')} partidas de prueba insertadas en games.`);
} catch (error) {
  await client.query('ROLLBACK');
  console.error('No se pudieron cargar los datos:', (error as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}