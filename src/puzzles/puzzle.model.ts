// Modelo de la funcionalidad "puzzles": retos de Sudoku, dificultades, modos y etiquetas.
import { z } from 'zod';

/** Niveles de dificultad permitidos (coincide con el CHECK de la tabla `puzzles`). */
export const PuzzleDifficulty = z.enum(['easy', 'medium', 'hard']);
export type PuzzleDifficulty = z.infer<typeof PuzzleDifficulty>;

/** Modos de juego soportados: tablero 9x9 clásico o cubo multicara. */
export const PuzzleMode = z.enum(['classic', 'cube']);
export type PuzzleMode = z.infer<typeof PuzzleMode>;

/** Cadena serializada del tablero (mínimo 81 celdas para 9x9; hasta 486 para las 6 caras del cubo). */
export const BoardString = z
  .string()
  .trim()
  .min(81, 'El tablero debe contener al menos 81 celdas')
  .max(486, 'El tablero no puede superar 486 celdas')
  .regex(/^[0-9.]+$/, 'El tablero solo puede contener dígitos del 0 al 9 o puntos');

/** Datos que envía el cliente para registrar un nuevo reto. */
export const PuzzleInput = z.object({
  difficulty: PuzzleDifficulty,
  mode: PuzzleMode.default('classic'),
  initialBoard: BoardString,
  solution: BoardString,
});

export type PuzzleInput = z.infer<typeof PuzzleInput>;

/** Filtros opcionales para listar retos desde la API. */
export const PuzzleFilter = z.object({
  difficulty: PuzzleDifficulty.optional(),
  mode: PuzzleMode.optional(),
});

export type PuzzleFilter = z.infer<typeof PuzzleFilter>;

/** Cuerpo de la importación CSV: el contenido del archivo como texto (límite alineado con el JSON de la API). */
export const PuzzleImportBody = z.object({
  csv: z
    .string()
    .trim()
    .min(1, 'El CSV no puede estar vacío')
    .max(90_000, 'El CSV es demasiado grande (máximo 90000 caracteres)'),
});

export type PuzzleImportBody = z.infer<typeof PuzzleImportBody>;

/** Etiqueta que agrupa o clasifica retos (relación N:M via `puzzle_tags`). */
export type PuzzleTag = {
  id: number;
  name: string;
  slug: string;
};

/** Reto devuelto por la API. */
export type Puzzle = {
  id: number;
  difficulty: PuzzleDifficulty;
  mode: PuzzleMode;
  initialBoard: string;
  solution: string;
  createdAt: string;
};

/** Error de una fila del CSV importado (`row` empieza en 1 con la primera fila de datos). */
export type PuzzleImportError = {
  row: number;
  message: string;
};

/** Resumen que devuelve la API tras importar un CSV. */
export type PuzzleImportResult = {
  imported: number;
  failed: number;
  errors: PuzzleImportError[];
  puzzles: Puzzle[];
};
