// Arma la aplicación Express: conecta las rutas de cada funcionalidad de Ciber Sudoku 2077.
// Recibe sus dependencias (el pool de la base de datos) en lugar de crearlas: así las
// pruebas de integración pueden pasar la base de pruebas.
import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { type ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { createGameRepository } from '../games/game.repository.ts';
import { createGameRouter } from '../games/game.routes.ts';
import { createPuzzleRepository } from '../puzzles/puzzle.repository.ts';
import { createPuzzleRouter } from '../puzzles/puzzle.routes.ts';
import type { Pool } from '../shared/db.ts';
import { createLogger, logger as defaultLogger, type Logger } from '../shared/logger.ts';
import { createStatRepository } from '../stats/stat.repository.ts';
import { createStatRouter } from '../stats/stat.routes.ts';
import { createUserRepository } from '../users/user.repository.ts';
import { createUserRouter } from '../users/user.routes.ts';

const webDist = path.resolve(import.meta.dirname, '../../dist/web');

function getPgErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

function isMalformedJsonError(error: unknown): boolean {
  return (
    error instanceof SyntaxError &&
    'status' in error &&
    (error as { status?: unknown }).status === 400
  );
}

function createErrorHandler(appLogger: Logger): ErrorRequestHandler {
  return (error, _req, res, _next) => {
    if (error instanceof ZodError) {
      res.status(400).json({ error: 'Datos no válidos', issues: error.issues });
      return;
    }
    if (isMalformedJsonError(error)) {
      res.status(400).json({ error: 'JSON mal formado' });
      return;
    }
    const pgCode = getPgErrorCode(error);
    if (pgCode === '23505') {
      res.status(409).json({ error: 'El registro ya existe' });
      return;
    }
    if (pgCode === '23503') {
      res.status(400).json({ error: 'Referencia inválida a un registro relacionado' });
      return;
    }
    appLogger.error('Error no controlado', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  };
}

export type CreateAppOptions = {
  pool: Pool;
  debug?: boolean;
  logger?: Logger;
};

export function createApp({ pool, debug, logger }: CreateAppOptions) {
  const appLogger =
    logger ?? (debug !== undefined ? createLogger({ debug }) : defaultLogger);
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use((req, _res, next) => {
    appLogger.debug(`${req.method} ${req.url}`);
    next();
  });

  app.get('/api/health', async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });

  // Una línea por funcionalidad del negocio (screaming architecture).
  app.use('/api/games', createGameRouter(createGameRepository(pool)));
  app.use('/api/puzzles', createPuzzleRouter(createPuzzleRepository(pool)));
  app.use('/api/stats', createStatRouter(createStatRepository(pool)));
  app.use('/api/users', createUserRouter(createUserRepository(pool)));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
  });

  // En producción el mismo servidor entrega el frontend ya construido (npm run build).
  if (existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  app.use(createErrorHandler(appLogger));
  return app;
}
