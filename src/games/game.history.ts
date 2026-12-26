// Gestor de historial Deshacer/Rehacer (H3.2) apoyado en dos pilas enlazadas.
import { Stack } from '../shared/structures/stack.ts';

/** Representa un cambio de valor en una celda del tablero 9x9. */
export type BoardMove = {
  row: number;
  col: number;
  previousValue: number;
  newValue: number;
};

/**
 * Administra acciones reversibles usando dos pilas LIFO:
 * - `#undoStack`: almacena las acciones realizadas (la más reciente está arriba).
 * - `#redoStack`: almacena las acciones deshechas listas para volver a aplicarse.
 */
export class UndoRedoStack<T> {
  #undoStack = new Stack<T>();
  #redoStack = new Stack<T>();

  /** Registra una nueva acción y descarta la rama de rehacer. O(1). */
  record(action: T): void {
    this.#undoStack.push(action);
    // Una nueva acción invalida las jugadas previamente deshechas.
    this.#redoStack.clear();
  }

  /** Deshace la última acción, la mueve a rehacer y la devuelve (o undefined). O(1). */
  undo(): T | undefined {
    const action = this.#undoStack.pop();
    if (action === undefined) return undefined;
    this.#redoStack.push(action);
    return action;
  }

  /** Rehace la última acción deshecha, la devuelve a deshacer y la retorna. O(1). */
  redo(): T | undefined {
    const action = this.#redoStack.pop();
    if (action === undefined) return undefined;
    this.#undoStack.push(action);
    return action;
  }

  /** Indica si existe al menos una acción para deshacer. O(1). */
  canUndo(): boolean {
    return !this.#undoStack.isEmpty();
  }

  /** Indica si existe al menos una acción para rehacer. O(1). */
  canRedo(): boolean {
    return !this.#redoStack.isEmpty();
  }

  /** Cantidad de acciones disponibles en la pila de deshacer. O(1). */
  get undoCount(): number {
    return this.#undoStack.size;
  }

  /** Cantidad de acciones disponibles en la pila de rehacer. O(1). */
  get redoCount(): number {
    return this.#redoStack.size;
  }

  /** Vacía ambas pilas de historial. O(1). */
  clear(): void {
    this.#undoStack.clear();
    this.#redoStack.clear();
  }
}
