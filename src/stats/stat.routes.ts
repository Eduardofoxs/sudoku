// Rutas HTTP base de la funcionalidad "stats".
//
//   GET /api/stats          200 reporte combinado (resumen + desglose por dificultad y modo)
//   GET /api/stats/summary  200 resumen de estadísticas (filtro opcional: ?userId=N)
import { Router } from 'express';
import { StatsFilter } from './stat.model.ts';
import type { StatRepository } from './stat.repository.ts';

export function createStatRouter(stats: StatRepository): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const { userId } = StatsFilter.parse(req.query);
    const [summary, byDifficulty] = await Promise.all([
      stats.getSummary(userId),
      stats.listByDifficulty(userId),
    ]);
    res.json({ summary, byDifficulty });
  });

  router.get('/summary', async (req, res) => {
    const { userId } = StatsFilter.parse(req.query);
    res.json(await stats.getSummary(userId));
  });

  return router;
}
