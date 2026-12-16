// Pruebas unitarias de los esquemas Zod y tipos de las funcionalidades de Ciber Sudoku 2077.
import { describe, expect, it } from 'vitest';
import {
  CreateGameInput,
  CreateMoveInput,
  GameFilter,
  GameIdParam,
  UpdateGameInput,
} from '../../src/games/game.model.ts';
import { PuzzleFilter, PuzzleInput } from '../../src/puzzles/puzzle.model.ts';
import { StatsFilter } from '../../src/stats/stat.model.ts';
import { CreateUserInput } from '../../src/users/user.model.ts';

const VALID_BOARD =
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
const VALID_SOLUTION =
  '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

describe('Modelos de Ciber Sudoku 2077 (Zod)', () => {
  it('users: valida un usuario y normaliza el correo a minúsculas', () => {
    const parsed = CreateUserInput.parse({
      username: '  cyber_player  ',
      email: '  Player1@CiberSudoku.local  ',
      password: 'password123',
    });

    expect(parsed).toEqual({
      username: 'cyber_player',
      email: 'player1@cibersudoku.local',
      password: 'password123',
      role: 'player',
    });
  });

  it('users: rechaza correo inválido o contraseña corta', () => {
    expect(() =>
      CreateUserInput.parse({
        username: 'neo',
        email: 'correo-invalido',
        password: '123',
      }),
    ).toThrow();
  });

  it('puzzles: valida un tablero válido y asigna modo classic por defecto', () => {
    const parsed = PuzzleInput.parse({
      difficulty: 'medium',
      initialBoard: VALID_BOARD,
      solution: VALID_SOLUTION,
    });

    expect(parsed.mode).toBe('classic');
    expect(parsed.difficulty).toBe('medium');
    expect(PuzzleFilter.parse({ mode: 'cube' })).toEqual({ mode: 'cube' });
  });

  it('puzzles: rechaza tableros con menos de 81 celdas o caracteres inválidos', () => {
    expect(() =>
      PuzzleInput.parse({
        difficulty: 'easy',
        initialBoard: '12345',
        solution: VALID_SOLUTION,
      }),
    ).toThrow();

    expect(() =>
      PuzzleInput.parse({
        difficulty: 'easy',
        initialBoard: 'A'.repeat(81),
        solution: VALID_SOLUTION,
      }),
    ).toThrow();
  });

  it('games: valida partida y jugada con valores por defecto', () => {
    const game = CreateGameInput.parse({
      userId: 1,
      puzzleId: 2,
      currentBoard: VALID_BOARD,
    });

    expect(game).toMatchObject({
      userId: 1,
      puzzleId: 2,
      notesJson: '{}',
      elapsedSeconds: 0,
      status: 'in_progress',
    });

    const move = CreateMoveInput.parse({
      rowIndex: 0,
      colIndex: 2,
      newValue: 4,
    });

    expect(move).toEqual({
      rowIndex: 0,
      colIndex: 2,
      cubeFace: 'front',
      previousValue: 0,
      newValue: 4,
      isNote: false,
    });
  });

  it('games: rechaza tiempos negativos, notas JSON inválidas o coordenadas fuera de rango', () => {
    expect(() =>
      UpdateGameInput.parse({
        currentBoard: VALID_BOARD,
        elapsedSeconds: -5,
      }),
    ).toThrow();

    expect(() =>
      CreateGameInput.parse({
        userId: 1,
        puzzleId: 1,
        currentBoard: VALID_BOARD,
        notesJson: '{json-invalido',
      }),
    ).toThrow();

    expect(() =>
      CreateMoveInput.parse({
        rowIndex: 9,
        colIndex: 0,
        newValue: 5,
      }),
    ).toThrow();
  });

  it('games: valida identificadores y filtros de listado con valores por defecto', () => {
    expect(GameIdParam.parse('42')).toBe(42);
    expect(() => GameIdParam.parse('0')).toThrow();
    expect(() => GameIdParam.parse('-3')).toThrow();
    expect(() => GameIdParam.parse('abc')).toThrow();
    expect(() => GameIdParam.parse('999999999999')).toThrow();

    expect(GameFilter.parse({})).toEqual({ limit: 100 });
    expect(GameFilter.parse({ userId: '2', status: 'completed', limit: '15' })).toEqual({
      userId: 2,
      status: 'completed',
      limit: 15,
    });
    expect(() => GameFilter.parse({ status: 'paused' })).toThrow();
    expect(() => GameFilter.parse({ limit: '0' })).toThrow();
  });

  it('stats: convierte userId numérico en query y rechaza valores no positivos', () => {
    expect(StatsFilter.parse({})).toEqual({});
    expect(StatsFilter.parse({ userId: '7' })).toEqual({ userId: 7 });
    expect(() => StatsFilter.parse({ userId: '0' })).toThrow();
  });
});
