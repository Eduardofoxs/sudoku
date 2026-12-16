// Registro mínimo (historia H2.2).
// `debug` solo escribe en desarrollo cuando DEBUG=true.
// En producción no aparece ningún mensaje de depuración, incluso si DEBUG=true.
import { isDebugEnabled, resolveNodeEnv } from './config.ts';

export type Logger = {
  info(message: string): void;
  error(message: string, error?: unknown): void;
  debug(message: string): void;
};

export type LoggerOptions = {
  debug?: boolean;
  env?: NodeJS.ProcessEnv;
};

function stamp(): string {
  return new Date().toISOString();
}

export function createLogger(options: LoggerOptions = {}): Logger {
  const canLogDebug = (): boolean => {
    if (options.env) {
      return isDebugEnabled(options.env);
    }
    if (options.debug !== undefined) {
      return options.debug && resolveNodeEnv(process.env) !== 'production';
    }
    return isDebugEnabled(process.env);
  };

  return {
    info(message: string): void {
      console.log(`${stamp()} INFO  ${message}`);
    },
    error(message: string, error?: unknown): void {
      if (error !== undefined) {
        console.error(`${stamp()} ERROR ${message}`, error);
        return;
      }
      console.error(`${stamp()} ERROR ${message}`);
    },
    debug(message: string): void {
      if (canLogDebug()) {
        console.log(`${stamp()} DEBUG ${message}`);
      }
    },
  };
}

export const logger: Logger = createLogger();
