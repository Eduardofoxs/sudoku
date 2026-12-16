// Rutas HTTP base de la funcionalidad "games".
//
//   GET    /api/games            200 listado de partidas (filtros opcionales: userId, puzzleId, status, limit)
//   GET    /api/games/:id        200 una partida · 400 si el id no es válido · 404 si no existe
//   POST   /api/games            201 partida creada · 400 si los datos no son válidos
//   PUT    /api/games/:id        200 partida actualizada · 400 · 404
//   DELETE /api/games/:id        204 partida eliminada · 400 · 404
//   GET    /api/games/:id/moves  200 historial de jugadas · 400 · 404 si la partida no existe
//   POST   /api/games/:id/moves  201 jugada registrada · 400 · 404
import { Router } from 'express';
import {
  CreateGameInput,
  CreateMoveInput,
  GameFilter,
  GameIdParam,
  UpdateGameInput,
} from './game.model.ts';
import type { GameRepository } from './game.repository.ts';

export function createGameRouter(games: GameRepository): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const filter = GameFilter.parse(req.query);
    res.json(await games.list(filter));
  });

  router.get('/:id', async (req, res) => {
    const game = await games.findById(GameIdParam.parse(req.params.id));
    if (!game) {
      res.status(404).json({ error: 'Partida no encontrada' });
      return;
    }
    res.json(game);
  });

  router.post('/', async (req, res) => {
    const input = CreateGameInput.parse(req.body);
    res.status(201).json(await games.create(input));
  });

  router.put('/:id', async (req, res) => {
    const game = await games.update(
      GameIdParam.parse(req.params.id),
      UpdateGameInput.parse(req.body),
    );
    if (!game) {
      res.status(404).json({ error: 'Partida no encontrada' });
      return;
    }
    res.json(game);
  });

  router.delete('/:id', async (req, res) => {
    const removed = await games.remove(GameIdParam.parse(req.params.id));
    if (!removed) {
      res.status(404).json({ error: 'Partida no encontrada' });
      return;
    }
    res.status(204).end();
  });

  router.get('/:id/moves', async (req, res) => {
    const gameId = GameIdParam.parse(req.params.id);
    const game = await games.findById(gameId);
    if (!game) {
      res.status(404).json({ error: 'Partida no encontrada' });
      return;
    }
    res.json(await games.listMoves(gameId));
  });

  router.post('/:id/moves', async (req, res) => {
    const gameId = GameIdParam.parse(req.params.id);
    const game = await games.findById(gameId);
    if (!game) {
      res.status(404).json({ error: 'Partida no encontrada' });
      return;
    }
    const move = await games.addMove(gameId, CreateMoveInput.parse(req.body));
    res.status(201).json(move);
  });

  return router;
}
