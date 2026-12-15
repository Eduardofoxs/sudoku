// Repositorio de estadísticas: consultas SQL agregadas y parametrizadas sobre `games` y `puzzles`.
import type { Pool } from '../shared/db.ts';
import type { PuzzleDifficulty, PuzzleMode } from '../puzzles/puzzle.model.ts';
import type { DifficultyStat, StatsSummary } from './stat.model.ts';

type SummaryRow = {
  total_games: number;
  completed_games: number;
  in_progress_games: number;
  abandoned_games: number;
  average_elapsed_seconds: number;
  best_elapsed_seconds: number | null;
};

type DifficultyRow = {
  difficulty: PuzzleDifficulty;
  mode: PuzzleMode;
  total_games: number;
  completed_games: number;
  average_elapsed_seconds: number;
};

export function createStatRepository(pool: Pool) {
  return {
    async getSummary(userId?: number): Promise<StatsSummary> {
      const params: unknown[] = [];
      let where = '';
      if (userId !== undefined) {
        params.push(userId);
        where = 'WHERE user_id = $1';
      }

      const { rows } = await pool.query<SummaryRow>(
        `SELECT
           COUNT(*)::int AS total_games,
           COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_games,
           COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress_games,
           COUNT(*) FILTER (WHERE status = 'abandoned')::int AS abandoned_games,
           COALESCE(ROUND(AVG(elapsed_seconds))::int, 0) AS average_elapsed_seconds,
           MIN(elapsed_seconds) FILTER (WHERE status = 'completed') AS best_elapsed_seconds
         FROM games
         ${where}`,
        params,
      );

      const row = rows[0];
      return {
        totalGames: row?.total_games ?? 0,
        completedGames: row?.completed_games ?? 0,
        inProgressGames: row?.in_progress_games ?? 0,
        abandonedGames: row?.abandoned_games ?? 0,
        averageElapsedSeconds: row?.average_elapsed_seconds ?? 0,
        bestElapsedSeconds: row?.best_elapsed_seconds ?? null,
      };
    },

    async listByDifficulty(userId?: number): Promise<DifficultyStat[]> {
      const params: unknown[] = [];
      let where = '';
      if (userId !== undefined) {
        params.push(userId);
        where = 'WHERE g.user_id = $1';
      }

      const { rows } = await pool.query<DifficultyRow>(
        `SELECT
           p.difficulty,
           p.mode,
           COUNT(*)::int AS total_games,
           COUNT(*) FILTER (WHERE g.status = 'completed')::int AS completed_games,
           COALESCE(ROUND(AVG(g.elapsed_seconds))::int, 0) AS average_elapsed_seconds
         FROM games g
         INNER JOIN puzzles p ON p.id = g.puzzle_id
         ${where}
         GROUP BY p.difficulty, p.mode
         ORDER BY p.mode ASC, p.difficulty ASC`,
        params,
      );

      return rows.map((row) => ({
        difficulty: row.difficulty,
        mode: row.mode,
        totalGames: row.total_games,
        completedGames: row.completed_games,
        averageElapsedSeconds: row.average_elapsed_seconds,
      }));
    },
  };
}

export type StatRepository = ReturnType<typeof createStatRepository>;
