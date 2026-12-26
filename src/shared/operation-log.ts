// Historia H5.2 · Log de operaciones append-only con descriptores de archivo.
//
// Cada operación de escritura de la API (crear, editar, borrar) se registra como
// una línea JSON (formato NDJSON) al final del archivo de log.
import { mkdir, open } from 'node:fs/promises';
import path from 'node:path';
import { logger } from './logger.ts';

export type OperationLogEntry = {
  action: string;
  entity: string;
  id?: number;
};

export type OperationLog = {
  /** Número de descriptor de archivo asignado por el sistema operativo. */
  readonly fd: number;
  write(entry: OperationLogEntry): Promise<void>;
  close(): Promise<void>;
};

export async function openOperationLog(filePath: string): Promise<OperationLog> {
  // Aseguramos que la carpeta contenedora exista antes de solicitar el descriptor al SO.
  await mkdir(path.dirname(filePath), { recursive: true });

  // `open(filePath, 'a')` abre el archivo una sola vez en modo append-only ('a'):
  // el sistema operativo garantiza que cada escritura se añada al final sin borrar lo previo.
  // El objeto `FileHandle` envuelve el descriptor de archivo (`handle.fd`), un número entero
  // con el que el kernel identifica este archivo abierto dentro de la tabla del proceso.
  const handle = await open(filePath, 'a');
  logger.info(`Log de operaciones abierto en ${filePath} (descriptor fd=${handle.fd})`);

  let closed = false;
  let closePromise: Promise<void> | null = null;

  return {
    fd: handle.fd,

    async write(entry: OperationLogEntry): Promise<void> {
      if (closed) {
        throw new Error('No se puede escribir en el log de operaciones porque el descriptor ya fue cerrado.');
      }

      const payload = {
        timestamp: new Date().toISOString(),
        action: entry.action,
        entity: entry.entity,
        ...(entry.id !== undefined ? { id: entry.id } : {}),
      };
      const line = `${JSON.stringify(payload)}\n`;

      // Escribimos directamente sobre el descriptor abierto sin reabrir el archivo en cada operación.
      await handle.write(line, null, 'utf8');
    },

    async close(): Promise<void> {
      // Cerrar el FileHandle es obligatorio para devolver el descriptor al sistema operativo
      // y evitar fugas de recursos (el proceso tiene un límite finito de descriptores abiertos).
      // Hacerlo idempotente permite invocar `close()` más de una vez sin lanzar errores.
      if (closePromise !== null) {
        return closePromise;
      }
      closed = true;
      closePromise = handle.close();
      await closePromise;
    },
  };
}
