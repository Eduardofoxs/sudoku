// Pruebas de la utilidad CSV y de las rutas GET /export y POST /import de puzzles.
// Las rutas se prueban con un repositorio en memoria: no hace falta PostgreSQL.
import express, { type ErrorRequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import type { Puzzle, PuzzleFilter, PuzzleInput } from '../../src/puzzles/puzzle.model.ts';
import type { PuzzleRepository } from '../../src/puzzles/puzzle.repository.ts';
import { createPuzzleRouter } from '../../src/puzzles/puzzle.routes.ts';
import { parseCsv, serializeCsv } from '../../src/shared/csv.ts';

const BOARD = '1'.repeat(81);
const SOLUTION = '2'.repeat(81);

describe('serializeCsv', () => {
  it('escribe encabezados y filas separados por CRLF', () => {
    expect(serializeCsv(['a', 'b'], [['1', '2'], ['3', '4']])).toBe('a,b\r\n1,2\r\n3,4\r\n');
  });

  it('escapa comas, comillas dobles y saltos de lÃƒÂ­nea', () => {
    const csv = serializeCsv(['text'], [['hola, mundo'], ['dijo "sÃƒÂ­"'], ['lÃƒÂ­nea 1\nlÃƒÂ­nea 2']]);
    expect(csv).toBe('text\r\n"hola, mundo"\r\n"dijo ""sÃƒÂ­"""\r\n"lÃƒÂ­nea 1\nlÃƒÂ­nea 2"\r\n');
  });
});

describe('parseCsv', () => {
  it('lee encabezados y filas como objetos', () => {
    expect(parseCsv('a,b\n1,2\n3,4')).toEqual({
      headers: ['a', 'b'],
      rows: [
        { a: '1', b: '2' },
        { a: '3', b: '4' },
      ],
    });
  });

  it('soporta saltos \\r\\n y \\n', () => {
    expect(parseCsv('a,b\r\n1,2\r\n3,4\n5,6\r\n').rows).toHaveLength(3);
  });

  it('soporta campos entrecomillados con comas, comillas escapadas y saltos de lÃƒÂ­nea', () => {
    const { rows } = parseCsv('a,b\r\n"x, y","dijo ""hola"""\r\n"uno\ndos",z');
    expect(rows).toEqual([
      { a: 'x, y', b: 'dijo "hola"' },
      { a: 'uno\ndos', b: 'z' },
    ]);
  });

  it('ignora el BOM UTF-8 inicial', () => {
    const { headers } = parseCsv('\uFEFFa,b\n1,2');
    expect(headers).toEqual(['a', 'b']);
  });

  it('ignora las lÃƒÂ­neas vacÃƒÂ­as', () => {
    const { rows } = parseCsv('\n\na,b\n\n1,2\r\n\r\n\n3,4\n\n');
    expect(rows).toEqual([
      { a: '1', b: '2' },
      { a: '3', b: '4' },
    ]);
  });

  it('rellena con vacÃƒÂ­o las celdas que faltan y devuelve vacÃƒÂ­o si no hay contenido', () => {
    expect(parseCsv('a,b\n1').rows).toEqual([{ a: '1', b: '' }]);
    expect(parseCsv('')).toEqual({ headers: [], rows: [] });
  });

  it('hace ida y vuelta con serializeCsv', () => {
    const headers = ['x', 'y'];
    const rows = [['a,"b"', 'c\r\nd'], ['', 'e']];
    const parsed = parseCsv(serializeCsv(headers, rows));
    expect(parsed.rows.map((row) => [row.x, row.y])).toEqual(rows);
  });
});

/** Repositorio en memoria con la misma forma que el real. */
function createMemoryRepository(initial: Puzzle[] = []): PuzzleRepository {
  const store = [...initial];
  return {
    async list(filter: PuzzleFilter = {}) {
      return store.filter(
        (puzzle) =>
          (!filter.difficulty || puzzle.difficulty === filter.difficulty) &&
          (!filter.mode || puzzle.mode === filter.mode),
      );
    },
    async findById(id: number) {
      return store.find((puzzle) => puzzle.id === id) ?? null;
    },
    async create(input: PuzzleInput) {
      const puzzle: Puzzle = {
        id: store.length + 1,
        ...input,
        createdAt: '2026-01-01T00:00:00.000Z',
      };
      store.push(puzzle);
      return puzzle;
    },
    async listTagsByPuzzleId() {
      return [];
    },
    async remove(id: number) {
      const index = store.findIndex((puzzle) => puzzle.id === id);
      if (index >= 0) store.splice(index, 1);
      return index >= 0;
    },
  };
}

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Datos no vÃƒÂ¡lidos', issues: error.issues });
    return;
  }
  res.status(500).json({ error: 'Error interno' });
};

function createTestApp(repository: PuzzleRepository) {
  const app = express();
  app.use(express.json());
  app.use('/api/puzzles', createPuzzleRouter(repository));
  app.use(errorHandler);
  return app;
}

const header = 'difficulty,mode,initialBoard,solution';

describe('GET /api/puzzles/export', () => {
  const seed: Puzzle[] = [
    { id: 1, difficulty: 'easy', mode: 'classic', initialBoard: BOARD, solution: SOLUTION, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 2, difficulty: 'hard', mode: 'cube', initialBoard: BOARD, solution: SOLUTION, createdAt: '2026-01-02T00:00:00.000Z' },
  ];

  it('responde 200 con el CSV y las cabeceras de descarga', async () => {
    const res = await request(createTestApp(createMemoryRepository(seed))).get('/api/puzzles/export');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(res.headers['content-disposition']).toBe('attachment; filename="puzzles.csv"');
    const lines = res.text.trim().split('\r\n');
    expect(lines[0]).toBe('id,difficulty,mode,initialBoard,solution,createdAt');
    expect(lines[1]).toBe(`1,easy,classic,${BOARD},${SOLUTION},2026-01-01T00:00:00.000Z`);
    expect(lines).toHaveLength(3);
  });

  it('respeta los filtros del listado', async () => {
    const res = await request(createTestApp(createMemoryRepository(seed)))
      .get('/api/puzzles/export')
      .query({ difficulty: 'hard' });

    expect(res.status).toBe(200);
    expect(res.text.trim().split('\r\n')).toHaveLength(2);
    expect(res.text).toContain('hard,cube');
  });

  it('rechaza con 400 un filtro invÃƒÂ¡lido', async () => {
    const res = await request(createTestApp(createMemoryRepository())).get('/api/puzzles/export').query({ difficulty: 'imposible' });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/puzzles/import', () => {
  it('importa filas vÃƒÂ¡lidas y aplica mode "classic" si viene vacÃƒÂ­o', async () => {
    const csv = `${header}\r\nmedium,,${BOARD},${SOLUTION}\r\nhard,cube,${BOARD},${SOLUTION}\r\n`;
    const res = await request(createTestApp(createMemoryRepository())).post('/api/puzzles/import').send({ csv });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ imported: 2, failed: 0, errors: [] });
    expect(res.body.puzzles.map((p: Puzzle) => p.mode)).toEqual(['classic', 'cube']);
  });

  it('hace ida y vuelta: lo exportado se puede importar de nuevo', async () => {
    const source = createMemoryRepository();
    await source.create({ difficulty: 'easy', mode: 'classic', initialBoard: BOARD, solution: SOLUTION });
    await source.create({ difficulty: 'hard', mode: 'cube', initialBoard: BOARD, solution: SOLUTION });
    const exported = await request(createTestApp(source)).get('/api/puzzles/export');

    const target = createMemoryRepository();
    const res = await request(createTestApp(target)).post('/api/puzzles/import').send({ csv: exported.text });

    expect(res.status).toBe(201);
    expect(res.body.imported).toBe(2);
    const copied = await target.list();
    expect(copied.map(({ difficulty, mode, initialBoard, solution }) => ({ difficulty, mode, initialBoard, solution }))).toEqual(
      (await source.list()).map(({ difficulty, mode, initialBoard, solution }) => ({ difficulty, mode, initialBoard, solution })),
    );
  });

  it('importa las filas buenas y reporta las malas por nÃƒÂºmero de fila', async () => {
    const csv = `${header}\nmedium,classic,${BOARD},${SOLUTION}\nfacil,classic,${BOARD},${SOLUTION}\nhard,classic,123,${SOLUTION}`;
    const res = await request(createTestApp(createMemoryRepository())).post('/api/puzzles/import').send({ csv });

    expect(res.status).toBe(201);
    expect(res.body.imported).toBe(1);
    expect(res.body.failed).toBe(2);
    expect(res.body.errors.map((e: { row: number }) => e.row)).toEqual([2, 3]);
  });

  it('responde 400 si todas las filas son invÃƒÂ¡lidas', async () => {
    const csv = `${header}\nfacil,classic,${BOARD},${SOLUTION}`;
    const res = await request(createTestApp(createMemoryRepository())).post('/api/puzzles/import').send({ csv });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ imported: 0, failed: 1 });
    expect(res.body.errors[0].row).toBe(1);
  });

  it('responde 400 con CSV vacÃƒÂ­o o sin cuerpo', async () => {
    const app = createTestApp(createMemoryRepository());
    expect((await request(app).post('/api/puzzles/import').send({ csv: '   ' })).status).toBe(400);
    expect((await request(app).post('/api/puzzles/import').send({})).status).toBe(400);
  });

  it('responde 400 si no hay filas de datos o faltan columnas requeridas', async () => {
    const app = createTestApp(createMemoryRepository());
    const onlyHeader = await request(app).post('/api/puzzles/import').send({ csv: `${header}\n` });
    expect(onlyHeader.status).toBe(400);
    expect(onlyHeader.body.error).toContain('filas de datos');

    const missing = await request(app).post('/api/puzzles/import').send({ csv: `difficulty,mode\neasy,classic` });
    expect(missing.status).toBe(400);
    expect(missing.body.error).toContain('initialBoard');
    expect(missing.body.error).toContain('solution');
  });
});
