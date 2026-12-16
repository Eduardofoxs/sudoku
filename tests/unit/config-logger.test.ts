// Pruebas unitarias de configuración por entorno y modo DEBUG (historia H2.2).
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app/create-app.ts';
import { isDebugEnabled, loadConfig, resolveNodeEnv } from '../../src/shared/config.ts';
import type { Pool } from '../../src/shared/db.ts';
import { createLogger, logger } from '../../src/shared/logger.ts';

const TEST_DB_URL = 'postgres://app:app@localhost:5433/app';

function createMockPool(): Pool {
  return {
    query: vi.fn().mockResolvedValue({ rows: [{ ok: 1 }] }),
  } as unknown as Pool;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Configuración por entorno y DEBUG (H2.2)', () => {
  it('asume desarrollo por defecto cuando NODE_ENV no está definido y activa DEBUG solo si DEBUG=true', () => {
    expect(resolveNodeEnv({})).toBe('development');
    expect(resolveNodeEnv({ NODE_ENV: '   ' })).toBe('development');

    const withDebug = loadConfig({
      DATABASE_URL: TEST_DB_URL,
      DEBUG: 'true',
    });
    expect(withDebug).toEqual({
      nodeEnv: 'development',
      port: 3000,
      databaseUrl: TEST_DB_URL,
      debug: true,
      isDevelopment: true,
      isProduction: false,
    });

    const withoutDebug = loadConfig({
      DATABASE_URL: TEST_DB_URL,
      NODE_ENV: 'development',
      DEBUG: 'false',
    });
    expect(withoutDebug.debug).toBe(false);
    expect(withoutDebug.isDevelopment).toBe(true);
    expect(withoutDebug.isProduction).toBe(false);
  });

  it('desactiva DEBUG siempre en producción, incluso si DEBUG=true', () => {
    const prodConfig = loadConfig({
      DATABASE_URL: TEST_DB_URL,
      NODE_ENV: 'production',
      DEBUG: 'true',
      PORT: '8080',
    });

    expect(prodConfig).toEqual({
      nodeEnv: 'production',
      port: 8080,
      databaseUrl: TEST_DB_URL,
      debug: false,
      isDevelopment: false,
      isProduction: true,
    });

    expect(isDebugEnabled({ NODE_ENV: '  PRODUCTION  ', DEBUG: ' TRUE ' })).toBe(false);
  });

  it('mantiene DEBUG desactivado fuera de desarrollo o con valores distintos de true', () => {
    expect(isDebugEnabled({ NODE_ENV: 'test', DEBUG: 'true' })).toBe(false);
    expect(isDebugEnabled({ NODE_ENV: 'staging', DEBUG: 'true' })).toBe(false);
    expect(isDebugEnabled({ NODE_ENV: 'development' })).toBe(false);
    expect(isDebugEnabled({ NODE_ENV: 'development', DEBUG: '1' })).toBe(false);
    expect(isDebugEnabled({ NODE_ENV: 'development', DEBUG: 'yes' })).toBe(false);
    expect(isDebugEnabled({ NODE_ENV: 'development', DEBUG: 'true' })).toBe(true);
  });

  it('valida DATABASE_URL obligatoria y PORT numérico válido', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
    expect(() => loadConfig({ DATABASE_URL: '   ' })).toThrow(/DATABASE_URL/);
    expect(() => loadConfig({ DATABASE_URL: TEST_DB_URL, PORT: 'abc' })).toThrow(/PORT/);
    expect(() => loadConfig({ DATABASE_URL: TEST_DB_URL, PORT: '0' })).toThrow(/PORT/);
    expect(() => loadConfig({ DATABASE_URL: TEST_DB_URL, PORT: '70000' })).toThrow(/PORT/);
  });
});

describe('Logger por entorno (H2.2)', () => {
  it('escribe mensajes DEBUG únicamente en desarrollo con DEBUG=true', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    const devLogger = createLogger({
      env: { NODE_ENV: 'development', DEBUG: 'true' },
    });
    devLogger.debug('petición de prueba');

    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy.mock.calls[0]?.[0]).toMatch(/^\d{4}-\d{2}-\d{2}T.* DEBUG petición de prueba$/);
  });

  it('no emite mensajes DEBUG en producción ni en test aunque DEBUG=true', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    const prodLogger = createLogger({
      env: { NODE_ENV: 'production', DEBUG: 'true' },
    });
    const testLogger = createLogger({
      env: { NODE_ENV: 'test', DEBUG: 'true' },
    });

    prodLogger.debug('no debe verse en producción');
    testLogger.debug('no debe verse en test');

    expect(logSpy).not.toHaveBeenCalled();
  });

  it('el logger por defecto evalúa el entorno dinámicamente y bloquea DEBUG en producción', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('DEBUG', 'true');
    logger.debug('visible en dev');
    expect(logSpy).toHaveBeenCalledTimes(1);

    logSpy.mockClear();

    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('DEBUG', 'true');
    logger.debug('oculto en prod');
    createLogger({ debug: true }).debug('oculto incluso si debug=true en prod');
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('escribe INFO y ERROR limpiamente sin argumentos vacíos sobrantes', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const prodLogger = createLogger({
      env: { NODE_ENV: 'production', DEBUG: 'true' },
    });
    const cause = new Error('fallo simulado');

    prodLogger.info('servidor listo');
    prodLogger.error('error sin detalle');
    prodLogger.error('error con detalle', cause);

    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy.mock.calls[0]?.[0]).toMatch(/INFO {2}servidor listo$/);

    expect(errorSpy).toHaveBeenCalledTimes(2);
    expect(errorSpy.mock.calls[0]).toHaveLength(1);
    expect(errorSpy.mock.calls[0]?.[0]).toMatch(/ERROR error sin detalle$/);
    expect(errorSpy.mock.calls[1]).toHaveLength(2);
    expect(errorSpy.mock.calls[1]?.[0]).toMatch(/ERROR error con detalle$/);
    expect(errorSpy.mock.calls[1]?.[1]).toBe(cause);
  });

  it('createApp registra DEBUG por petición en desarrollo y lo silencia en producción', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const app = createApp({ pool: createMockPool() });

    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('DEBUG', 'true');
    const devRes = await request(app).get('/api/health');
    expect(devRes.status).toBe(200);
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy.mock.calls[0]?.[0]).toMatch(/DEBUG GET \/api\/health$/);

    logSpy.mockClear();

    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('DEBUG', 'true');
    const prodRes = await request(app).get('/api/health');
    expect(prodRes.status).toBe(200);
    expect(logSpy).not.toHaveBeenCalled();
  });
});
