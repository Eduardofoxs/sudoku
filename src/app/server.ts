// Punto de entrada del servidor.
// Node.js ejecuta este archivo TypeScript directamente (borra los tipos al cargar),
// por eso no hace falta compilar el backend.
import { loadConfig } from '../shared/config.ts';
import { createPool } from '../shared/db.ts';
import { createLogger } from '../shared/logger.ts';
import { openOperationLog } from '../shared/operation-log.ts';
import { createApp } from './create-app.ts';

const config = loadConfig();
const appLogger = createLogger({ debug: config.debug });
const pool = createPool(config.databaseUrl);
const operationLog = await openOperationLog('data/operaciones.log');
const app = createApp({ pool, logger: appLogger, operationLog });

const server = app.listen(config.port, () => {
  appLogger.info(
    `API escuchando en http://localhost:${config.port} (entorno: ${config.nodeEnv})`,
  );
  appLogger.debug('Modo DEBUG activo en desarrollo: se registrarán las peticiones entrantes.');
});

// ── Unidad 4: manejo de señales ────────────────────────────────────────────────
// Ctrl+C en la terminal envía SIGINT. Docker y los servidores en la nube envían
// SIGTERM antes de apagar el contenedor. Si no las atendemos, el proceso muere
// a mitad de una petición y se pueden perder datos.
let closing = false;

function shutdown(signal: NodeJS.Signals): void {
  if (closing) return;
  closing = true;
  appLogger.info(`Recibida ${signal}: cerrando de forma ordenada…`);

  // Cerramos el servidor para terminar peticiones en curso, liberamos el descriptor
  // del log de operaciones (H5.2) y cerramos el pool de PostgreSQL.
  server.close(async (error) => {
    try {
      await operationLog.close();
    } catch (closeError) {
      appLogger.error('Error al cerrar el log de operaciones', closeError);
    }
    await pool.end();
    appLogger.info('Cierre limpio: conexiones, log y servidor cerrados.');
    process.exit(error ? 1 : 0);
  });

  // Si algo se queda colgado, salimos a la fuerza a los 10 segundos.
  setTimeout(() => {
    appLogger.error('El cierre tardó demasiado; forzando la salida.');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
