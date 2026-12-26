// Pruebas unitarias del log de operaciones append-only (historia H5.2).
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app/create-app.ts';
import type { Pool } from '../../src/shared/db.ts';
import type { Logger } from '../../src/shared/logger.ts';
import { openOperationLog, type OperationLog } from '../../src/shared/operation-log.ts';

type LoggedLine = {
  timestamp: string;
  action: string;
  entity: string;
  id?: number;
};

const tempDirs: string[] = [];
const openLogs: OperationLog[] = [];

async function createTempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'sudoku-operation-log-'));
  tempDirs.push(dir);
  return dir;
}

async function openTrackedLog(filePath: string): Promise<OperationLog> {
  const log = await openOperationLog(filePath);
  openLogs.push(log);
  return log;
}

function parseNdjson(content: string): LoggedLine[] {
  return content
    .trimEnd()
    .split('\n')
    .filter((line) => line.length > 0)
    .map((line) => JSON.parse(line) as LoggedLine);
}

afterEach(async () => {
  vi.restoreAllMocks();
  while (openLogs.length > 0) {
    const log = openLogs.pop();
    if (log) {
      await log.close();
    }
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      await rm(dir, { recursive: true, force: true });
    }
  }
});

describe('Log de operaciones append-only (H5.2)', () => {
  it('crea la carpeta padre si no existe y devuelve un descriptor numérico válido', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const tempDir = await createTempDir();
    const nestedFile = path.join(tempDir, 'subcarpeta', 'anidada', 'operaciones.log');

    const log = await openTrackedLog(nestedFile);

    expect(Number.isInteger(log.fd)).toBe(true);
    expect(log.fd).toBeGreaterThanOrEqual(0);
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining(`fd=${log.fd}`));
  });

  it('agrega múltiples entradas válidas en formato NDJSON con id opcional', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const tempDir = await createTempDir();
    const logFile = path.join(tempDir, 'operaciones.log');

    const log = await openTrackedLog(logFile);
    await log.write({ action: 'create', entity: 'games' });
    await log.write({ action: 'update', entity: 'games', id: 42 });
    await log.write({ action: 'delete', entity: 'users', id: 7 });
    await log.close();

    const raw = await readFile(logFile, 'utf8');
    expect(raw.endsWith('\n')).toBe(true);

    const lines = parseNdjson(raw);
    expect(lines).toHaveLength(3);

    expect(lines[0]).toMatchObject({ action: 'create', entity: 'games' });
    expect('id' in lines[0]!).toBe(false);
    expect(Number.isNaN(Date.parse(lines[0]!.timestamp))).toBe(false);

    expect(lines[1]).toMatchObject({ action: 'update', entity: 'games', id: 42 });
    expect(lines[2]).toMatchObject({ action: 'delete', entity: 'users', id: 7 });
  });

  it('mantiene comportamiento append-only al cerrar y volver a abrir el mismo archivo', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const tempDir = await createTempDir();
    const logFile = path.join(tempDir, 'operaciones.log');

    const firstSession = await openTrackedLog(logFile);
    await firstSession.write({ action: 'create', entity: 'puzzles', id: 1 });
    await firstSession.close();

    const secondSession = await openTrackedLog(logFile);
    await secondSession.write({ action: 'update', entity: 'puzzles', id: 1 });
    await secondSession.write({ action: 'delete', entity: 'puzzles', id: 1 });
    await secondSession.close();

    const lines = parseNdjson(await readFile(logFile, 'utf8'));
    expect(lines).toHaveLength(3);
    expect(lines.map((entry) => ({ action: entry.action, entity: entry.entity, id: entry.id }))).toEqual([
      { action: 'create', entity: 'puzzles', id: 1 },
      { action: 'update', entity: 'puzzles', id: 1 },
      { action: 'delete', entity: 'puzzles', id: 1 },
    ]);
  });

  it('cierra el descriptor de forma idempotente y rechaza escrituras posteriores', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const tempDir = await createTempDir();
    const logFile = path.join(tempDir, 'operaciones.log');

    const log = await openTrackedLog(logFile);
    await log.close();
    await expect(log.close()).resolves.toBeUndefined();

    await expect(log.write({ action: 'create', entity: 'stats' })).rejects.toThrow(/cerrado/i);
  });

  it('registra escrituras exitosas en createApp e ignora lecturas, errores y fallos del log', async () => {
    const write = vi.fn<OperationLog['write']>().mockResolvedValue(undefined);
    const mockOperationLog: OperationLog = {
      fd: 9,
      write,
      close: vi.fn<OperationLog['close']>().mockResolvedValue(undefined),
    };
    const mockLogger: Logger = {
      info: vi.fn(),
      error: vi.fn(),
      debug: vi.fn(),
    };
    const mockPool = {
      query: vi.fn().mockResolvedValue({ rows: [{ ok: 1 }], rowCount: 1 }),
    } as unknown as Pool;

    const app = createApp({ pool: mockPool, logger: mockLogger, operationLog: mockOperationLog });

    // GET exitoso no debe escribir en el log de operaciones.
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(write).not.toHaveBeenCalled();

    // POST con error 400 tampoco debe registrarse.
    const badPostRes = await request(app).post('/api/users').send({});
    expect(badPostRes.status).toBe(400);
    expect(write).not.toHaveBeenCalled();

    // DELETE exitoso sobre /api/games/15 debe registrar action='delete', entity='games', id=15.
    const deleteRes = await request(app).delete('/api/games/15');
    expect(deleteRes.status).toBe(204);
    expect(write).toHaveBeenCalledWith({ action: 'delete', entity: 'games', id: 15 });

    // Un fallo al escribir en el log se captura con logger.error sin tumbar la respuesta HTTP.
    write.mockRejectedValueOnce(new Error('disco lleno'));
    const deleteRes2 = await request(app).delete('/api/games/20');
    expect(deleteRes2.status).toBe(204);
    await new Promise((resolve) => setImmediate(resolve));
    expect(mockLogger.error).toHaveBeenCalledWith(
      'Error al escribir en el log de operaciones',
      expect.any(Error),
    );
  });
});
