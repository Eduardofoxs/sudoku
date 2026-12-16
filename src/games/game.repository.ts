// Repositorio de partidas: SQL escrito a mano y parametrizado sobre `games` y `moves`.
import type { Pool } from '../shared/db.ts';
import type {
  CreateGameInput,
  CreateMoveInput,
  CubeFace,
  Game,
  GameFilter,
  GameStatus,
  Move,
  UpdateGameInput,
} from './game.model.ts';

type GameRow = {
  id: number;
  user_id: number;
  puzzle_id: number;
  current_board: string;
  notes_json: string;
  elapsed_seconds: number;
  status: GameStatus;
  updated_at: Date;
};

type MoveRow = {
  id: number;
  game_id: number;
  row_index: number;
  col_index: number;
  cube_face: CubeFace;
  previous_value: number;
  new_value: number;
  is_note: boolean;
  created_at: Date;
};

const GAME_COLUMNS =
  'id, user_id, puzzle_id, current_board, notes_json, elapsed_seconds, status, updated_at';

const MOVE_COLUMNS =
  'id, game_id, row_index, col_index, cube_face, previous_value, new_value, is_note, created_at';

function toGame(row: GameRow): Game {
  return {
    id: row.id,
    userId: row.user_id,
    puzzleId: row.puzzle_id,
    currentBoard: row.current_board,
    notesJson: row.notes_json,
    elapsedSeconds: row.elapsed_seconds,
    status: row.status,
    updatedAt: row.updated_at.toISOString(),
  };
}

function toMove(row: MoveRow): Move {
  return {
    id: row.id,
    gameId: row.game_id,
    rowIndex: row.row_index,
    colIndex: row.col_index,
    cubeFace: row.cube_face,
    previousValue: row.previous_value,
    newValue: row.new_value,
    isNote: row.is_note,
    createdAt: row.created_at.toISOString(),
  };
}

export function createGameRepository(pool: Pool) {
  return {
    async list(filter: Partial<GameFilter> = {}): Promise<Game[]> {
      const conditions: string[] = [];
      const params: unknown[] = [];

      if (filter.userId !== undefined) {
        params.push(filter.userId);
        conditions.push(`user_id = $${params.length}`);
      }
      if (filter.puzzleId !== undefined) {
        params.push(filter.puzzleId);
        conditions.push(`puzzle_id = $${params.length}`);
      }
      if (filter.status !== undefined) {
        params.push(filter.status);
        conditions.push(`status = $${params.length}`);
      }

      params.push(filter.limit ?? 100);
      const limitParam = `$${params.length}`;
      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const { rows } = await pool.query<GameRow>(
        `SELECT ${GAME_COLUMNS} FROM games ${where} ORDER BY updated_at DESC, id DESC LIMIT ${limitParam}`,
        params,
      );
      return rows.map(toGame);
    },

    async findById(id: number): Promise<Game | null> {
      const { rows } = await pool.query<GameRow>(
        `SELECT ${GAME_COLUMNS} FROM games WHERE id = $1`,
        [id],
      );
      const row = rows[0];
      return row ? toGame(row) : null;
    },

    async create(input: CreateGameInput): Promise<Game> {
      const { rows } = await pool.query<GameRow>(
        `INSERT INTO games (user_id, puzzle_id, current_board, notes_json, elapsed_seconds, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${GAME_COLUMNS}`,
        [
          input.userId,
          input.puzzleId,
          input.currentBoard,
          input.notesJson,
          input.elapsedSeconds,
          input.status,
        ],
      );
      return toGame(rows[0]!);
    },

    async update(id: number, input: UpdateGameInput): Promise<Game | null> {
      const { rows } = await pool.query<GameRow>(
        `UPDATE games
         SET current_board = $2,
             notes_json = $3,
             elapsed_seconds = $4,
             status = $5,
             updated_at = now()
         WHERE id = $1
         RETURNING ${GAME_COLUMNS}`,
        [id, input.currentBoard, input.notesJson, input.elapsedSeconds, input.status],
      );
      const row = rows[0];
      return row ? toGame(row) : null;
    },

    async remove(id: number): Promise<boolean> {
      const result = await pool.query('DELETE FROM games WHERE id = $1', [id]);
      return (result.rowCount ?? 0) > 0;
    },

    async listMoves(gameId: number): Promise<Move[]> {
      const { rows } = await pool.query<MoveRow>(
        `SELECT ${MOVE_COLUMNS} FROM moves WHERE game_id = $1 ORDER BY created_at ASC, id ASC`,
        [gameId],
      );
      return rows.map(toMove);
    },

    async addMove(gameId: number, input: CreateMoveInput): Promise<Move> {
      const { rows } = await pool.query<MoveRow>(
        `INSERT INTO moves (game_id, row_index, col_index, cube_face, previous_value, new_value, is_note)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING ${MOVE_COLUMNS}`,
        [
          gameId,
          input.rowIndex,
          input.colIndex,
          input.cubeFace,
          input.previousValue,
          input.newValue,
          input.isNote,
        ],
      );
      return toMove(rows[0]!);
    },
  };
}

export type GameRepository = ReturnType<typeof createGameRepository>;
