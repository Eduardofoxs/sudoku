// Pruebas de integración: API completa de Ciber Sudoku 2077 contra PostgreSQL REAL (app_test).
// Requisito: la base debe estar corriendo →  docker compose up -d
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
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

afterAll(async () => {
  await pool.end();
});

describe('API de Ciber Sudoku 2077', () => {
  it('GET /api/health responde ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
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

  it('crea retos, inicia partidas, registra jugadas y calcula estadísticas', async () => {
    const user = await request(app).post('/api/users').send({
      username: 'cube_master',
      email: 'cube@cibersudoku.local',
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
    expect(puzzle.body).toMatchObject({ id: 1, difficulty: 'hard', mode: 'cube' });

    const game = await request(app).post('/api/games').send({
      userId: user.body.id,
      puzzleId: puzzle.body.id,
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

  it('protege contra inyección SQL usando consultas parametrizadas', async () => {
    const malicious = "x'); DROP TABLE users; --";
    const res = await request(app).post('/api/users').send({
      username: malicious,
      email: 'safe@cibersudoku.local',
      password: 'secret-password-2077',
    });

    expect(res.status).toBe(201);
    expect(res.body.username).toBe(malicious);
    expect((await request(app).get('/api/users')).body).toHaveLength(1);
  });
});
