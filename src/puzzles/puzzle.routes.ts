// Rutas HTTP base de la funcionalidad "puzzles".
//
//   GET    /api/puzzles            200 catálogo de retos (filtros opcionales: difficulty, mode)
//   GET    /api/puzzles/export     200 catálogo en CSV (mismos filtros que el listado)
//   POST   /api/puzzles/import     201 retos importados desde { csv } · 400 si el CSV no es válido
//   GET    /api/puzzles/:id        200 detalle de un reto · 404 si no existe
//   GET    /api/puzzles/:id/tags   200 etiquetas asignadas al reto · 404 si el reto no existe
//   POST   /api/puzzles            201 reto creado · 400 si los datos no son válidos
//   DELETE /api/puzzles/:id        204 eliminado · 404 si no existe
import { Router } from 'express';
import { z } from 'zod';
import { parseCsv, serializeCsv } from '../shared/csv.ts';
import {
  PuzzleFilter,
  PuzzleImportBody,
  PuzzleInput,
  type Puzzle,
  type PuzzleImportError,
} from './puzzle.model.ts';
import type { PuzzleRepository } from './puzzle.repository.ts';

const IdParam = z.coerce.number().int().positive();

/** Columnas del CSV de exportación, en orden. */
const CSV_HEADERS = ['id', 'difficulty', 'mode', 'initialBoard', 'solution', 'createdAt'];
/** Columnas que el CSV de importación debe traer sí o sí (mode es opcional). */
const REQUIRED_COLUMNS = ['difficulty', 'initialBoard', 'solution'];

export function createPuzzleRouter(puzzles: PuzzleRepository): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const filter = PuzzleFilter.parse(req.query);
    res.json(await puzzles.list(filter));
  });

  // Las rutas /export e /import van antes de /:id para que Express no las tome como un id.
  router.get('/export', async (req, res) => {
    const list = await puzzles.list(PuzzleFilter.parse(req.query));
    const rows = list.map((puzzle) => [
      String(puzzle.id),
      puzzle.difficulty,
      puzzle.mode,
      puzzle.initialBoard,
      puzzle.solution,
      puzzle.createdAt,
    ]);
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="puzzles.csv"',
    });
    res.status(200).send(serializeCsv(CSV_HEADERS, rows));
  });

  router.post('/import', async (req, res) => {
    const body = PuzzleImportBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: 'Datos no válidos', issues: body.error.issues });
      return;
    }

    const { headers, rows } = parseCsv(body.data.csv);
    const missing = REQUIRED_COLUMNS.filter((column) => !headers.includes(column));
    if (missing.length > 0) {
      res.status(400).json({ error: `Faltan columnas requeridas en el CSV: ${missing.join(', ')}` });
      return;
    }
    if (rows.length === 0) {
      res.status(400).json({ error: 'El CSV no contiene filas de datos' });
      return;
    }

    const created: Puzzle[] = [];
    const errors: PuzzleImportError[] = [];

    for (const [index, row] of rows.entries()) {
      const rowNumber = index + 1;
      // Un `mode` vacío se interpreta como undefined para que Zod aplique el valor por defecto.
      const parsed = PuzzleInput.safeParse({
        difficulty: row.difficulty?.trim(),
        mode: row.mode?.trim() || undefined,
        initialBoard: row.initialBoard,
        solution: row.solution,
      });
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        const message = issue ? `${issue.path.join('.')}: ${issue.message}` : 'Fila no válida';
        errors.push({ row: rowNumber, message });
        continue;
      }
      try {
        created.push(await puzzles.create(parsed.data));
      } catch {
        errors.push({ row: rowNumber, message: 'No se pudo guardar el reto' });
      }
    }

    const result = { imported: created.length, failed: errors.length, errors, puzzles: created };
    if (created.length === 0) {
      const first = errors[0];
      res.status(400).json({
        error: `Ninguna fila es válida${first ? ` (fila ${first.row}: ${first.message})` : ''}`,
        ...result,
      });
      return;
    }
    res.status(201).json(result);
  });

  router.get('/:id', async (req, res) => {
    const puzzle = await puzzles.findById(IdParam.parse(req.params.id));
    if (!puzzle) {
      res.status(404).json({ error: 'Reto no encontrado' });
      return;
    }
    res.json(puzzle);
  });

  router.get('/:id/tags', async (req, res) => {
    const puzzleId = IdParam.parse(req.params.id);
    const puzzle = await puzzles.findById(puzzleId);
    if (!puzzle) {
      res.status(404).json({ error: 'Reto no encontrado' });
      return;
    }
    res.json(await puzzles.listTagsByPuzzleId(puzzleId));
  });

  router.post('/', async (req, res) => {
    const input = PuzzleInput.parse(req.body);
    res.status(201).json(await puzzles.create(input));
  });

  router.delete('/:id', async (req, res) => {
    const removed = await puzzles.remove(IdParam.parse(req.params.id));
    res.status(removed ? 204 : 404).end();
  });

  return router;
}
