// Arma la aplicación Express: conecta las rutas de cada funcionalidad de Ciber Sudoku 2077.
// Recibe sus dependencias (el pool de la base de datos) en lugar de crearlas: así las
// pruebas de integración pueden pasar la base de pruebas.
import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import { ZodError } from 'zod';
import { createGameRepository } from '../games/game.repository.ts';
import { createGameRouter } from '../games/game.routes.ts';
import { createPuzzleRepository } from '../puzzles/puzzle.repository.ts';
import { createPuzzleRouter } from '../puzzles/puzzle.routes.ts';
import type { Pool } from '../shared/db.ts';
import { createLogger, logger as defaultLogger, type Logger } from '../shared/logger.ts';
import type { OperationLog } from '../shared/operation-log.ts';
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

function resolveWriteAction(method: string): string | undefined {
  switch (method) {
    case 'POST':
      return 'create';
    case 'PUT':
    case 'PATCH':
      return 'update';
    case 'DELETE':
      return 'delete';
    default:
      return undefined;
  }
}

function parseApiTarget(requestPath: string): { entity: string; id?: number } | undefined {
  if (!requestPath.startsWith('/api/')) {
    return undefined;
  }
  const segments = requestPath.slice('/api/'.length).split('/').filter(Boolean);
  const entity = segments[0];
  if (!entity) {
    return undefined;
  }
  const rawId = segments[1];
  if (rawId !== undefined && /^[1-9]\d*$/.test(rawId)) {
    const parsedId = Number(rawId);
    if (Number.isSafeInteger(parsedId)) {
      return { entity, id: parsedId };
    }
  }
  return { entity };
}

function createOperationLogMiddleware(
  operationLog: OperationLog,
  appLogger: Logger,
): RequestHandler {
  return (req, res, next) => {
    const action = resolveWriteAction(req.method);
    const target = action ? parseApiTarget(req.path) : undefined;

    if (action && target) {
      res.on('finish', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          return;
        }
        const entry =
          target.id !== undefined
            ? { action, entity: target.entity, id: target.id }
            : { action, entity: target.entity };
        try {
          operationLog.write(entry).catch((error: unknown) => {
            appLogger.error('Error al escribir en el log de operaciones', error);
          });
        } catch (error: unknown) {
          appLogger.error('Error al escribir en el log de operaciones', error);
        }
      });
    }

    next();
  };
}

export type CreateAppOptions = {
  pool: Pool;
  debug?: boolean;
  logger?: Logger;
  operationLog?: OperationLog;
};

export function createApp({ pool, debug, logger, operationLog }: CreateAppOptions) {
  const appLogger =
    logger ?? (debug !== undefined ? createLogger({ debug }) : defaultLogger);
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use((req, _res, next) => {
    appLogger.debug(`${req.method} ${req.url}`);
    next();
  });

  if (operationLog) {
    app.use(createOperationLogMiddleware(operationLog, appLogger));
  }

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
