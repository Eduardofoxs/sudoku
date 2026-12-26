// Pruebas unitarias del gestor Deshacer/Rehacer con dos pilas (H3.2).
// Patrón de cada prueba: preparar → actuar → comprobar.
import { describe, expect, it } from 'vitest';
import { UndoRedoStack, type BoardMove } from '../../src/games/game.history.ts';

describe('UndoRedoStack (H3.2)', () => {
  it('inicia con ambas pilas vacías y devuelve undefined de forma segura', () => {
    const history = new UndoRedoStack<BoardMove>();

    expect(history.canUndo()).toBe(false);
    expect(history.canRedo()).toBe(false);
    expect(history.undoCount).toBe(0);
    expect(history.redoCount).toBe(0);

    // Deshacer o rehacer sin jugadas no lanza error y conserva los contadores en cero.
    expect(history.undo()).toBeUndefined();
    expect(history.redo()).toBeUndefined();
    expect(history.undoCount).toBe(0);
    expect(history.redoCount).toBe(0);
  });

  it('registra jugadas y las deshace en orden LIFO restaurando el valor anterior', () => {
    const history = new UndoRedoStack<BoardMove>();
    const cellValue = new Map<string, number>();

    const moves: BoardMove[] = [
      { row: 0, col: 2, previousValue: 0, newValue: 4 },
      { row: 0, col: 3, previousValue: 0, newValue: 6 },
      { row: 0, col: 2, previousValue: 4, newValue: 1 },
    ];

    for (const move of moves) {
      cellValue.set(`${move.row},${move.col}`, move.newValue);
      history.record(move);
    }

    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(false);
    expect(history.undoCount).toBe(3);
    expect(history.redoCount).toBe(0);

    // Primera salida LIFO: la celda (0,2) vuelve de 1 a 4.
    const firstUndone = history.undo();
    expect(firstUndone).toEqual(moves[2]);
    cellValue.set(`${firstUndone!.row},${firstUndone!.col}`, firstUndone!.previousValue);
    expect(cellValue.get('0,2')).toBe(4);
    expect(history.undoCount).toBe(2);
    expect(history.redoCount).toBe(1);

    // Segunda salida LIFO: la celda (0,3) vuelve de 6 a 0.
    const secondUndone = history.undo();
    expect(secondUndone).toEqual(moves[1]);
    cellValue.set(`${secondUndone!.row},${secondUndone!.col}`, secondUndone!.previousValue);
    expect(cellValue.get('0,3')).toBe(0);

    // Tercera salida LIFO: la celda (0,2) vuelve de 4 a 0.
    const thirdUndone = history.undo();
    expect(thirdUndone).toEqual(moves[0]);
    cellValue.set(`${thirdUndone!.row},${thirdUndone!.col}`, thirdUndone!.previousValue);
    expect(cellValue.get('0,2')).toBe(0);

    // Al vaciarse la pila de deshacer, una nueva llamada devuelve undefined.
    expect(history.canUndo()).toBe(false);
    expect(history.undo()).toBeUndefined();
    expect(history.redoCount).toBe(3);
  });

  it('rehace jugadas deshechas restaurando el valor nuevo en orden inverso al deshacer', () => {
    const history = new UndoRedoStack<BoardMove>();
    const moveA: BoardMove = { row: 1, col: 1, previousValue: 0, newValue: 7 };
    const moveB: BoardMove = { row: 1, col: 2, previousValue: 0, newValue: 2 };

    history.record(moveA);
    history.record(moveB);

    // Deshacemos ambas jugadas para poblar la pila de rehacer.
    expect(history.undo()).toEqual(moveB);
    expect(history.undo()).toEqual(moveA);
    expect(history.canRedo()).toBe(true);
    expect(history.redoCount).toBe(2);

    // Al rehacer, primero vuelve moveA y luego moveB con sus valores nuevos.
    const redoneFirst = history.redo();
    expect(redoneFirst).toEqual(moveA);
    expect(redoneFirst?.newValue).toBe(7);
    expect(history.undoCount).toBe(1);
    expect(history.redoCount).toBe(1);

    const redoneSecond = history.redo();
    expect(redoneSecond).toEqual(moveB);
    expect(redoneSecond?.newValue).toBe(2);
    expect(history.undoCount).toBe(2);
    expect(history.redoCount).toBe(0);
    expect(history.canRedo()).toBe(false);
    expect(history.redo()).toBeUndefined();
  });

  it('vacía la pila de rehacer cuando se registra una nueva jugada después de deshacer', () => {
    const history = new UndoRedoStack<BoardMove>();
    const move1: BoardMove = { row: 2, col: 0, previousValue: 0, newValue: 1 };
    const move2: BoardMove = { row: 2, col: 3, previousValue: 0, newValue: 3 };
    const branchMove: BoardMove = { row: 2, col: 3, previousValue: 0, newValue: 5 };

    history.record(move1);
    history.record(move2);
    history.undo();

    expect(history.canRedo()).toBe(true);
    expect(history.redoCount).toBe(1);

    // Registrar una jugada nueva descarta las jugadas pendientes de rehacer.
    history.record(branchMove);

    expect(history.canRedo()).toBe(false);
    expect(history.redoCount).toBe(0);
    expect(history.redo()).toBeUndefined();
    expect(history.undoCount).toBe(2);
    expect(history.undo()).toEqual(branchMove);
    expect(history.undo()).toEqual(move1);
  });

  it('clear limpia ambas pilas por completo', () => {
    const history = new UndoRedoStack<BoardMove>();
    history.record({ row: 4, col: 4, previousValue: 0, newValue: 5 });
    history.record({ row: 4, col: 5, previousValue: 0, newValue: 9 });
    history.undo();

    expect(history.undoCount).toBe(1);
    expect(history.redoCount).toBe(1);

    history.clear();

    expect(history.canUndo()).toBe(false);
    expect(history.canRedo()).toBe(false);
    expect(history.undoCount).toBe(0);
    expect(history.redoCount).toBe(0);
    expect(history.undo()).toBeUndefined();
    expect(history.redo()).toBeUndefined();
  });
});
