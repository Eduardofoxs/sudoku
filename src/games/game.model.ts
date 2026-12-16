// Modelo de la funcionalidad "games": partidas guardadas, estado del tablero, notas y jugadas.
import { z } from 'zod';

/** Estados posibles de una partida (coincide con el CHECK de la tabla `games`). */
export const GameStatus = z.enum(['in_progress', 'completed', 'abandoned']);
export type GameStatus = z.infer<typeof GameStatus>;

/** Caras válidas para jugadas en modo cubo (coincide con el CHECK de la tabla `moves`). */
export const CubeFace = z.enum(['front', 'back', 'left', 'right', 'top', 'bottom']);
export type CubeFace = z.infer<typeof CubeFace>;

const MAX_PG_INT = 2_147_483_647;

/** Valida identificadores positivos dentro del rango `integer` (int4) de PostgreSQL. */
export const GameIdParam = z.coerce
  .number()
  .int('El identificador debe ser un entero')
  .positive('El identificador debe ser positivo')
  .max(MAX_PG_INT, 'El identificador supera el rango permitido');

const GameBoardString = z
  .string()
  .trim()
  .min(81, 'El tablero actual debe contener al menos 81 celdas')
  .max(486, 'El tablero actual no puede superar 486 celdas')
  .regex(/^[0-9.]+$/, 'El tablero solo puede contener dígitos del 0 al 9 o puntos');

const NotesJson = z
  .string()
  .max(20_000, 'Las notas no pueden superar los 20.000 caracteres')
  .refine(
    (value) => {
      try {
        JSON.parse(value);
        return true;
      } catch {
        return false;
      }
    },
    { message: 'Las notas deben ser un JSON válido' },
  );

/** Filtros opcionales para listar partidas desde la API. */
export const GameFilter = z.object({
  userId: GameIdParam.optional(),
  puzzleId: GameIdParam.optional(),
  status: GameStatus.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

export type GameFilter = z.infer<typeof GameFilter>;

/** Datos que envía el cliente para iniciar y guardar una nueva partida. */
export const CreateGameInput = z.object({
  userId: z
    .number()
    .int()
    .positive('El identificador de usuario debe ser positivo')
    .max(MAX_PG_INT, 'El identificador de usuario supera el rango permitido'),
  puzzleId: z
    .number()
    .int()
    .positive('El identificador de reto debe ser positivo')
    .max(MAX_PG_INT, 'El identificador de reto supera el rango permitido'),
  currentBoard: GameBoardString,
  notesJson: NotesJson.default('{}'),
  elapsedSeconds: z
    .number()
    .int()
    .nonnegative('El tiempo transcurrido no puede ser negativo')
    .max(MAX_PG_INT, 'El tiempo transcurrido supera el rango permitido')
    .default(0),
  status: GameStatus.default('in_progress'),
});

export type CreateGameInput = z.infer<typeof CreateGameInput>;

/** Datos que envía el cliente para actualizar el progreso de una partida existente. */
export const UpdateGameInput = z.object({
  currentBoard: GameBoardString,
  notesJson: NotesJson.default('{}'),
  elapsedSeconds: z
    .number()
    .int()
    .nonnegative('El tiempo transcurrido no puede ser negativo')
    .max(MAX_PG_INT, 'El tiempo transcurrido supera el rango permitido')
    .default(0),
  status: GameStatus.default('in_progress'),
});

export type UpdateGameInput = z.infer<typeof UpdateGameInput>;

/** Datos de una jugada o anotación dentro de una partida. */
export const CreateMoveInput = z.object({
  rowIndex: z.number().int().min(0).max(8),
  colIndex: z.number().int().min(0).max(8),
  cubeFace: CubeFace.default('front'),
  previousValue: z.number().int().min(0).max(9).default(0),
  newValue: z.number().int().min(0).max(9),
  isNote: z.boolean().default(false),
});

export type CreateMoveInput = z.infer<typeof CreateMoveInput>;

/** Partida devuelta por la API. */
export type Game = {
  id: number;
  userId: number;
  puzzleId: number;
  currentBoard: string;
  notesJson: string;
  elapsedSeconds: number;
  status: GameStatus;
  updatedAt: string;
};

/** Jugada registrada en el historial de una partida. */
export type Move = {
  id: number;
  gameId: number;
  rowIndex: number;
  colIndex: number;
  cubeFace: CubeFace;
  previousValue: number;
  newValue: number;
  isNote: boolean;
  createdAt: string;
};
