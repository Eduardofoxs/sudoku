// Rutas HTTP base de la funcionalidad "puzzles".
//
//   GET    /api/puzzles            200 catálogo de retos (filtros opcionales: difficulty, mode)
//   GET    /api/puzzles/:id        200 detalle de un reto · 404 si no existe
//   GET    /api/puzzles/:id/tags   200 etiquetas asignadas al reto · 404 si el reto no existe
//   POST   /api/puzzles            201 reto creado · 400 si los datos no son válidos
//   DELETE /api/puzzles/:id        204 eliminado · 404 si no existe
import { Router } from 'express';
import { z } from 'zod';
import { PuzzleFilter, PuzzleInput } from './puzzle.model.ts';
import type { PuzzleRepository } from './puzzle.repository.ts';

const IdParam = z.coerce.number().int().positive();

export function createPuzzleRouter(puzzles: PuzzleRepository): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const filter = PuzzleFilter.parse(req.query);
    res.json(await puzzles.list(filter));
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
