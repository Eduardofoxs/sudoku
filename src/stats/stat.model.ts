// Modelo de la funcionalidad "stats": métricas agregadas e historial por dificultad y modo.
// Reutiliza los tipos de `puzzles` solo a través de su `*.model.ts`, respetando la arquitectura.
import { z } from 'zod';
import type { PuzzleDifficulty, PuzzleMode } from '../puzzles/puzzle.model.ts';

/** Filtros opcionales para consultar estadísticas. */
export const StatsFilter = z.object({
  userId: z.coerce
    .number()
    .int()
    .positive('El identificador de usuario debe ser positivo')
    .optional(),
});

export type StatsFilter = z.infer<typeof StatsFilter>;

/** Resumen global o por jugador del progreso en partidas. */
export type StatsSummary = {
  totalGames: number;
  completedGames: number;
  inProgressGames: number;
  abandonedGames: number;
  averageElapsedSeconds: number;
  bestElapsedSeconds: number | null;
};

/** Desglose agregado por dificultad y modo de juego. */
export type DifficultyStat = {
  difficulty: PuzzleDifficulty;
  mode: PuzzleMode;
  totalGames: number;
  completedGames: number;
  averageElapsedSeconds: number;
};

/** Respuesta combinada de `/api/stats`. */
export type StatsReport = {
  summary: StatsSummary;
  byDifficulty: DifficultyStat[];
};
