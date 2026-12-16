// Pruebas de integración: API completa de Ciber Sudoku 2077 contra PostgreSQL REAL (app_test).
// Requisito: la base debe estar corriendo →  docker compose up -d
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app/create-app.ts';
import { createPool } from '../../src/shared/db.ts';

try {
  process.loadEnvFile('.env');
} catch {
  // En CI no hay .env.
}

const SAMPLE_BOARD =
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
const SAMPLE_SOLUTION =
  '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

const pool = createPool(process.env.TEST_DATABASE_URL!);
const app = createApp({ pool });

beforeEach(async () => {
  await pool.query(
    'TRUNCATE puzzle_tags, moves, games, puzzles, tags, users RESTART IDENTITY CASCADE',
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await pool.end();
});

describe('API de Ciber Sudoku 2077', () => {
  async function createSeedUserAndPuzzle(suffix = '1') {
    const user = await request(app).post('/api/users').send({
      username: `cyber_player_${suffix}`,
      email: `player${suffix}@cibersudoku.local`,
      password: 'secret-password-2077',
    });
    expect(user.status).toBe(201);

    const puzzle = await request(app).post('/api/puzzles').send({
      difficulty: 'hard',
      mode: 'cube',
      initialBoard: SAMPLE_BOARD,
      solution: SAMPLE_SOLUTION,
    });
    expect(puzzle.status).toBe(201);

    return {
      userId: user.body.id as number,
      puzzleId: puzzle.body.id as number,
    };
  }

  it('GET /api/health responde ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('emite logs DEBUG de peticiones solo en desarrollo y nunca en producción (H2.2)', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('DEBUG', 'true');
    const devRes = await request(app).get('/api/health');
    expect(devRes.status).toBe(200);
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy.mock.calls[0]?.[0]).toMatch(/DEBUG GET \/api\/health$/);

    logSpy.mockClear();

    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('DEBUG', 'true');
    const prodRes = await request(app).get('/api/health');
    expect(prodRes.status).toBe(200);
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('crea y consulta usuarios sin exponer el hash de contraseña', async () => {
    const created = await request(app).post('/api/users').send({
      username: 'cyber_runner',
      email: 'runner@cibersudoku.local',
      password: 'secret-password-2077',
    });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      id: 1,
      username: 'cyber_runner',
      email: 'runner@cibersudoku.local',
      role: 'player',
    });
    expect(created.body).not.toHaveProperty('password');
    expect(created.body).not.toHaveProperty('passwordHash');
    expect(created.body).not.toHaveProperty('password_hash');

    const list = await request(app).get('/api/users');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });

  it('rechaza datos inválidos con 400 en /api/users y /api/puzzles', async () => {
    const badUser = await request(app).post('/api/users').send({
      username: 'ab',
      email: 'no-es-correo',
      password: '123',
    });
    expect(badUser.status).toBe(400);
    expect(badUser.body.error).toBe('Datos no válidos');

    const badPuzzle = await request(app).post('/api/puzzles').send({
      difficulty: 'easy',
      initialBoard: '123',
      solution: SAMPLE_SOLUTION,
    });
    expect(badPuzzle.status).toBe(400);
    expect(badPuzzle.body.error).toBe('Datos no válidos');
  });

  it('cubre el CRUD completo de /api/games: listar, crear, ver, editar y borrar', async () => {
    const { userId, puzzleId } = await createSeedUserAndPuzzle('crud');

    // 1. Listar inicialmente vacío
    const emptyList = await request(app).get('/api/games');
    expect(emptyList.status).toBe(200);
    expect(emptyList.body).toEqual([]);

    // 2. Crear una partida (POST /api/games)
    const created = await request(app).post('/api/games').send({
      userId,
      puzzleId,
      currentBoard: SAMPLE_BOARD,
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      id: 1,
      userId,
      puzzleId,
      currentBoard: SAMPLE_BOARD,
      notesJson: '{}',
      elapsedSeconds: 0,
      status: 'in_progress',
    });
    expect(typeof created.body.updatedAt).toBe('string');

    // 3. Listar con partida creada (GET /api/games) y con filtros opcionales
    const listed = await request(app).get('/api/games');
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].id).toBe(created.body.id);

    const filteredMatch = await request(app).get(
      `/api/games?userId=${userId}&puzzleId=${puzzleId}&status=in_progress&limit=5`,
    );
    expect(filteredMatch.status).toBe(200);
    expect(filteredMatch.body).toHaveLength(1);

    const filteredEmpty = await request(app).get('/api/games?status=completed');
    expect(filteredEmpty.status).toBe(200);
    expect(filteredEmpty.body).toEqual([]);

    // 4. Ver detalle de la partida (GET /api/games/:id)
    const fetched = await request(app).get(`/api/games/${created.body.id}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body).toEqual(created.body);

    // 5. Editar la partida (PUT /api/games/:id) y confirmar persistencia
    const updated = await request(app).put(`/api/games/${created.body.id}`).send({
      currentBoard: SAMPLE_SOLUTION,
      notesJson: '{"cell_0_2":[1,4]}',
      elapsedSeconds: 185,
      status: 'completed',
    });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      id: created.body.id,
      userId,
      puzzleId,
      currentBoard: SAMPLE_SOLUTION,
      notesJson: '{"cell_0_2":[1,4]}',
      elapsedSeconds: 185,
      status: 'completed',
    });

    const fetchedAfterUpdate = await request(app).get(`/api/games/${created.body.id}`);
    expect(fetchedAfterUpdate.status).toBe(200);
    expect(fetchedAfterUpdate.body).toMatchObject({
      currentBoard: SAMPLE_SOLUTION,
      notesJson: '{"cell_0_2":[1,4]}',
      elapsedSeconds: 185,
      status: 'completed',
    });

    // 6. Borrar la partida (DELETE /api/games/:id) y comprobar que ya no existe
    const removed = await request(app).delete(`/api/games/${created.body.id}`);
    expect(removed.status).toBe(204);

    const afterDelete = await request(app).get(`/api/games/${created.body.id}`);
    expect(afterDelete.status).toBe(404);
    expect(afterDelete.body).toEqual({ error: 'Partida no encontrada' });

    const listAfterDelete = await request(app).get('/api/games');
    expect(listAfterDelete.status).toBe(200);
    expect(listAfterDelete.body).toEqual([]);
  });

  it('rechaza entradas inválidas con 400 en /api/games (body, params, query, FK y JSON mal formado)', async () => {
    const { userId, puzzleId } = await createSeedUserAndPuzzle('bad');

    // POST con tablero corto, tiempo negativo y notas JSON inválidas
    const badCreate = await request(app).post('/api/games').send({
      userId,
      puzzleId,
      currentBoard: '123',
      notesJson: '{no-es-json',
      elapsedSeconds: -10,
      status: 'unknown_status',
    });
    expect(badCreate.status).toBe(400);
    expect(badCreate.body.error).toBe('Datos no válidos');
    expect(Array.isArray(badCreate.body.issues)).toBe(true);

    // POST con claves foráneas inexistentes (PostgreSQL 23503)
    const missingFk = await request(app).post('/api/games').send({
      userId: 9999,
      puzzleId,
      currentBoard: SAMPLE_BOARD,
    });
    expect(missingFk.status).toBe(400);
    expect(missingFk.body.error).toBe('Referencia inválida a un registro relacionado');

    // POST con JSON sintácticamente mal formado
    const malformedJson = await request(app)
      .post('/api/games')
      .set('Content-Type', 'application/json')
      .send('{"userId": 1,');
    expect(malformedJson.status).toBe(400);
    expect(malformedJson.body.error).toBe('JSON mal formado');

    // Crear partida válida para probar PUT y moves inválidos
    const created = await request(app).post('/api/games').send({
      userId,
      puzzleId,
      currentBoard: SAMPLE_BOARD,
    });
    expect(created.status).toBe(201);

    // PUT con datos inválidos
    const badUpdate = await request(app).put(`/api/games/${created.body.id}`).send({
      currentBoard: 'A'.repeat(81),
      elapsedSeconds: -1,
      status: 'invalid',
    });
    expect(badUpdate.status).toBe(400);
    expect(badUpdate.body.error).toBe('Datos no válidos');

    // Parámetro :id inválido en GET, PUT y DELETE (texto, 0, negativo y fuera de rango int4)
    expect((await request(app).get('/api/games/no-es-id')).status).toBe(400);
    expect((await request(app).get('/api/games/0')).status).toBe(400);
    expect((await request(app).get('/api/games/-5')).status).toBe(400);
    expect((await request(app).get('/api/games/999999999999')).status).toBe(400);
    expect(
      (
        await request(app).put('/api/games/abc').send({
          currentBoard: SAMPLE_BOARD,
        })
      ).status,
    ).toBe(400);
    expect((await request(app).delete('/api/games/abc')).status).toBe(400);

    // Query inválido en GET /api/games
    expect((await request(app).get('/api/games?status=invalido')).status).toBe(400);
    expect((await request(app).get('/api/games?limit=0')).status).toBe(400);

    // Jugada con fila fuera de rango 0..8
    const badMove = await request(app).post(`/api/games/${created.body.id}/moves`).send({
      rowIndex: 9,
      colIndex: 0,
      newValue: 5,
    });
    expect(badMove.status).toBe(400);
    expect(badMove.body.error).toBe('Datos no válidos');
  });

  it('devuelve 404 en /api/games cuando la partida no existe', async () => {
    const missingGet = await request(app).get('/api/games/9999');
    expect(missingGet.status).toBe(404);
    expect(missingGet.body).toEqual({ error: 'Partida no encontrada' });

    const missingPut = await request(app).put('/api/games/9999').send({
      currentBoard: SAMPLE_BOARD,
      notesJson: '{}',
      elapsedSeconds: 30,
      status: 'in_progress',
    });
    expect(missingPut.status).toBe(404);
    expect(missingPut.body).toEqual({ error: 'Partida no encontrada' });

    const missingDelete = await request(app).delete('/api/games/9999');
    expect(missingDelete.status).toBe(404);
    expect(missingDelete.body).toEqual({ error: 'Partida no encontrada' });

    const missingMovesGet = await request(app).get('/api/games/9999/moves');
    expect(missingMovesGet.status).toBe(404);
    expect(missingMovesGet.body).toEqual({ error: 'Partida no encontrada' });

    const missingMovesPost = await request(app).post('/api/games/9999/moves').send({
      rowIndex: 0,
      colIndex: 0,
      newValue: 5,
    });
    expect(missingMovesPost.status).toBe(404);
    expect(missingMovesPost.body).toEqual({ error: 'Partida no encontrada' });
  });

  it('crea retos, inicia partidas, registra y lista jugadas, y calcula estadísticas', async () => {
    const { userId, puzzleId } = await createSeedUserAndPuzzle('stats');

    const game = await request(app).post('/api/games').send({
      userId,
      puzzleId,
      currentBoard: SAMPLE_BOARD,
    });
    expect(game.status).toBe(201);
    expect(game.body).toMatchObject({ id: 1, status: 'in_progress', elapsedSeconds: 0 });

    const move = await request(app).post(`/api/games/${game.body.id}/moves`).send({
      rowIndex: 0,
      colIndex: 2,
      cubeFace: 'front',
      previousValue: 0,
      newValue: 4,
      isNote: false,
    });
    expect(move.status).toBe(201);

    const movesList = await request(app).get(`/api/games/${game.body.id}/moves`);
    expect(movesList.status).toBe(200);
    expect(movesList.body).toHaveLength(1);
    expect(movesList.body[0]).toMatchObject({
      gameId: game.body.id,
      rowIndex: 0,
      colIndex: 2,
      cubeFace: 'front',
      newValue: 4,
      isNote: false,
    });

    const updated = await request(app).put(`/api/games/${game.body.id}`).send({
      currentBoard: SAMPLE_SOLUTION,
      notesJson: '{}',
      elapsedSeconds: 240,
      status: 'completed',
    });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ status: 'completed', elapsedSeconds: 240 });

    const stats = await request(app).get('/api/stats');
    expect(stats.status).toBe(200);
    expect(stats.body.summary).toEqual({
      totalGames: 1,
      completedGames: 1,
      inProgressGames: 0,
      abandonedGames: 0,
      averageElapsedSeconds: 240,
      bestElapsedSeconds: 240,
    });
    expect(stats.body.byDifficulty).toEqual([
      {
        difficulty: 'hard',
        mode: 'cube',
        totalGames: 1,
        completedGames: 1,
        averageElapsedSeconds: 240,
      },
    ]);

    const removed = await request(app).delete(`/api/games/${game.body.id}`);
    expect(removed.status).toBe(204);
    expect((await request(app).get(`/api/games/${game.body.id}`)).status).toBe(404);
  });

  it('protege contra inyección SQL en /api/users y /api/games usando validación y consultas parametrizadas', async () => {
    // 1. Inyección SQL en POST /api/users: el texto malicioso se guarda literal vía $1
    const maliciousUser = "x'); DROP TABLE users; --";
    const userRes = await request(app).post('/api/users').send({
      username: maliciousUser,
      email: 'safe@cibersudoku.local',
      password: 'secret-password-2077',
    });
    expect(userRes.status).toBe(201);
    expect(userRes.body.username).toBe(maliciousUser);
    expect((await request(app).get('/api/users')).body).toHaveLength(1);

    // 2. Inyección SQL en POST y PUT /api/games (campo notesJson)
    const puzzleRes = await request(app).post('/api/puzzles').send({
      difficulty: 'easy',
      mode: 'classic',
      initialBoard: SAMPLE_BOARD,
      solution: SAMPLE_SOLUTION,
    });
    expect(puzzleRes.status).toBe(201);

    const maliciousNotesCreate = JSON.stringify({
      cell_0_0: "x'); DROP TABLE games; --",
    });
    const createdGame = await request(app).post('/api/games').send({
      userId: userRes.body.id,
      puzzleId: puzzleRes.body.id,
      currentBoard: SAMPLE_BOARD,
      notesJson: maliciousNotesCreate,
    });
    expect(createdGame.status).toBe(201);
    expect(createdGame.body.notesJson).toBe(maliciousNotesCreate);

    const maliciousNotesUpdate = JSON.stringify({
      cell_0_1: "1'; DELETE FROM games WHERE '1'='1",
    });
    const updatedGame = await request(app).put(`/api/games/${createdGame.body.id}`).send({
      currentBoard: SAMPLE_BOARD,
      notesJson: maliciousNotesUpdate,
      elapsedSeconds: 42,
      status: 'in_progress',
    });
    expect(updatedGame.status).toBe(200);
    expect(updatedGame.body.notesJson).toBe(maliciousNotesUpdate);

    // 3. Intentos de inyección SQL en parámetro de ruta y query rechazados con 400
    const sqliParam = await request(app).get(
      `/api/games/${encodeURIComponent('1; DROP TABLE games; --')}`,
    );
    expect(sqliParam.status).toBe(400);

    const sqliQuery = await request(app).get(
      `/api/games?status=${encodeURIComponent("in_progress' OR '1'='1")}`,
    );
    expect(sqliQuery.status).toBe(400);

    // La tabla `games` sigue intacta con el registro esperado
    const gamesAfter = await request(app).get('/api/games');
    expect(gamesAfter.status).toBe(200);
    expect(gamesAfter.body).toHaveLength(1);
    expect(gamesAfter.body[0].notesJson).toBe(maliciousNotesUpdate);
  });
});
