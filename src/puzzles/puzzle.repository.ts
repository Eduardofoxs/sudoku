// Repositorio de retos: SQL escrito a mano y parametrizado sobre `puzzles`, `tags` y `puzzle_tags`.
import type { Pool } from '../shared/db.ts';
import type {
  Puzzle,
  PuzzleDifficulty,
  PuzzleFilter,
  PuzzleInput,
  PuzzleMode,
  PuzzleTag,
} from './puzzle.model.ts';

type PuzzleRow = {
  id: number;
  difficulty: PuzzleDifficulty;
  mode: PuzzleMode;
  initial_board: string;
  solution: string;
  created_at: Date;
};

type TagRow = {
  id: number;
  name: string;
  slug: string;
};

const COLUMNS = 'id, difficulty, mode, initial_board, solution, created_at';

function toPuzzle(row: PuzzleRow): Puzzle {
  return {
    id: row.id,
    difficulty: row.difficulty,
    mode: row.mode,
    initialBoard: row.initial_board,
    solution: row.solution,
    createdAt: row.created_at.toISOString(),
  };
}

export function createPuzzleRepository(pool: Pool) {
  return {
    async list(filter: PuzzleFilter = {}): Promise<Puzzle[]> {
      const conditions: string[] = [];
      const params: unknown[] = [];

      if (filter.difficulty) {
        params.push(filter.difficulty);
        conditions.push(`difficulty = $${params.length}`);
      }
      if (filter.mode) {
        params.push(filter.mode);
        conditions.push(`mode = $${params.length}`);
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const { rows } = await pool.query<PuzzleRow>(
        `SELECT ${COLUMNS} FROM puzzles ${where} ORDER BY created_at DESC, id DESC LIMIT 100`,
        params,
      );
      return rows.map(toPuzzle);
    },

    async findById(id: number): Promise<Puzzle | null> {
      const { rows } = await pool.query<PuzzleRow>(
        `SELECT ${COLUMNS} FROM puzzles WHERE id = $1`,
        [id],
      );
      const row = rows[0];
      return row ? toPuzzle(row) : null;
    },

    async create(input: PuzzleInput): Promise<Puzzle> {
      const { rows } = await pool.query<PuzzleRow>(
        `INSERT INTO puzzles (difficulty, mode, initial_board, solution)
         VALUES ($1, $2, $3, $4)
         RETURNING ${COLUMNS}`,
        [input.difficulty, input.mode, input.initialBoard, input.solution],
      );
      return toPuzzle(rows[0]!);
    },

    async listTagsByPuzzleId(puzzleId: number): Promise<PuzzleTag[]> {
      const { rows } = await pool.query<TagRow>(
        `SELECT t.id, t.name, t.slug
         FROM tags t
         INNER JOIN puzzle_tags pt ON pt.tag_id = t.id
         WHERE pt.puzzle_id = $1
         ORDER BY t.name ASC`,
        [puzzleId],
      );
      return rows;
    },

    async remove(id: number): Promise<boolean> {
      const result = await pool.query('DELETE FROM puzzles WHERE id = $1', [id]);
      return (result.rowCount ?? 0) > 0;
    },
  };
}

export type PuzzleRepository = ReturnType<typeof createPuzzleRepository>;
