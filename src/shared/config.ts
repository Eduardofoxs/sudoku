// Configuración por entorno (Unidad 1 · historia H2.2).
// Equivale a la "compilación condicional" (#ifdef DEBUG) de C: el mismo código se
// comporta distinto según las variables de entorno, sin cambiar una línea.
// Por seguridad y limpieza, el modo DEBUG solo se activa en desarrollo.

export type Config = {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  debug: boolean;
  isDevelopment: boolean;
  isProduction: boolean;
};

export function resolveNodeEnv(env: NodeJS.ProcessEnv = process.env): string {
  const raw = env.NODE_ENV?.trim().toLowerCase();
  return raw && raw.length > 0 ? raw : 'development';
}

export function isDebugEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const nodeEnv = resolveNodeEnv(env);
  const debugFlag = env.DEBUG?.trim().toLowerCase() === 'true';
  return nodeEnv === 'development' && debugFlag;
}

function required(name: string, env: NodeJS.ProcessEnv): string {
  const value = env[name]?.trim();
  if (!value) {
    throw new Error(
      `Falta la variable de entorno ${name}. Copia .env.example a .env y revisa sus valores.`,
    );
  }
  return value;
}

function parsePort(rawPort: string | undefined): number {
  const normalized = rawPort?.trim();
  if (!normalized) {
    return 3000;
  }
  const port = Number(normalized);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      `La variable de entorno PORT debe ser un entero entre 1 y 65535 (recibido: "${rawPort}").`,
    );
  }
  return port;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const nodeEnv = resolveNodeEnv(env);
  const isDevelopment = nodeEnv === 'development';
  const isProduction = nodeEnv === 'production';

  return {
    nodeEnv,
    port: parsePort(env.PORT),
    databaseUrl: required('DATABASE_URL', env),
    debug: isDebugEnabled(env),
    isDevelopment,
    isProduction,
  };
}
