// Vista de partidas y tablero interactivo 9x9 de Ciber Sudoku 2077 (DOM sin framework).
import { gameApi } from './game.api.ts';
import { UndoRedoStack, type BoardMove } from './game.history.ts';
import type { Game } from './game.model.ts';

/** Tablero clásico 9x9 válido precargado (0 representa una celda vacía editable). */
const INITIAL_BOARD: ReadonlyArray<ReadonlyArray<number>> = [
  [5, 3, 0, 0, 7, 0, 0, 0, 0],
  [6, 0, 0, 1, 9, 5, 0, 0, 0],
  [0, 9, 8, 0, 0, 0, 0, 6, 0],
  [8, 0, 0, 0, 6, 0, 0, 0, 3],
  [4, 0, 0, 8, 0, 3, 0, 0, 1],
  [7, 0, 0, 0, 2, 0, 0, 0, 6],
  [0, 6, 0, 0, 0, 0, 2, 8, 0],
  [0, 0, 0, 4, 1, 9, 0, 0, 5],
  [0, 0, 0, 0, 8, 0, 0, 7, 9],
];

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

/** Formatea un valor numérico de celda para mostrarlo en el mensaje de estado. */
function formatCellValue(value: number): string {
  return value === 0 ? 'vacío' : String(value);
}

/** Inicializa el tablero interactivo 9x9 conectado a dos pilas (Deshacer y Rehacer). */
function startSudokuBoard(): void {
  const boardContainer = byId<HTMLDivElement>('sudoku-board');
  const undoButton = byId<HTMLButtonElement>('undo-btn');
  const redoButton = byId<HTMLButtonElement>('redo-btn');
  const undoCountBadge = byId<HTMLSpanElement>('undo-count');
  const redoCountBadge = byId<HTMLSpanElement>('redo-count');
  const statusBox = byId<HTMLParagraphElement>('history-status');

  if (
    !boardContainer ||
    !undoButton ||
    !redoButton ||
    !undoCountBadge ||
    !redoCountBadge ||
    !statusBox
  ) {
    return;
  }

  // Copia mutable del tablero actual y matriz de referencias a cada <input> del DOM.
  const board: number[][] = INITIAL_BOARD.map((row) => [...row]);
  const cellInputs: HTMLInputElement[][] = [];
  const history = new UndoRedoStack<BoardMove>();
  let lastChangedInput: HTMLInputElement | null = null;

  /** Actualiza los botones, contadores de pilas y el mensaje de estado visible. */
  function syncHistoryUI(statusMessage?: string): void {
    undoButton!.disabled = !history.canUndo();
    redoButton!.disabled = !history.canRedo();
    undoCountBadge!.textContent = String(history.undoCount);
    redoCountBadge!.textContent = String(history.redoCount);
    if (statusMessage !== undefined) {
      statusBox!.textContent = statusMessage;
    }
  }

  /** Resalta visualmente la última celda modificada por jugada, deshacer o rehacer. */
  function markLastChanged(row: number, col: number): void {
    if (lastChangedInput) {
      lastChangedInput.classList.remove('last-changed');
    }
    const target = cellInputs[row]?.[col] ?? null;
    if (target) {
      target.classList.add('last-changed');
      lastChangedInput = target;
    }
  }

  /** Aplica un cambio en una celda editable y lo registra en la pila de deshacer. */
  function applyCellMove(row: number, col: number, newValue: number): void {
    if (INITIAL_BOARD[row]?.[col] !== 0) return;

    const currentRow = board[row];
    const input = cellInputs[row]?.[col];
    if (!currentRow || !input) return;

    const previousValue = currentRow[col] ?? 0;
    input.value = newValue === 0 ? '' : String(newValue);

    // No apila nada si el usuario ingresó el mismo valor que ya tenía la celda.
    if (previousValue === newValue) return;

    currentRow[col] = newValue;
    history.record({ row, col, previousValue, newValue });
    markLastChanged(row, col);
    syncHistoryUI(
      `Jugada: fila ${row + 1}, col ${col + 1} cambió de ${formatCellValue(previousValue)} a ${formatCellValue(newValue)}.`,
    );
  }

  /** Deshace la última jugada restaurando el valor anterior de la celda. */
  function handleUndo(): void {
    const move = history.undo();
    if (!move) {
      syncHistoryUI('No hay acciones para deshacer.');
      return;
    }

    const targetRow = board[move.row];
    const input = cellInputs[move.row]?.[move.col];
    if (targetRow && input) {
      targetRow[move.col] = move.previousValue;
      input.value = move.previousValue === 0 ? '' : String(move.previousValue);
      input.focus();
    }

    markLastChanged(move.row, move.col);
    syncHistoryUI(
      `Deshecho: fila ${move.row + 1}, col ${move.col + 1} restaurado a ${formatCellValue(move.previousValue)}.`,
    );
  }

  /** Rehace la última jugada deshecha restaurando su valor nuevo. */
  function handleRedo(): void {
    const move = history.redo();
    if (!move) {
      syncHistoryUI('No hay acciones para rehacer.');
      return;
    }

    const targetRow = board[move.row];
    const input = cellInputs[move.row]?.[move.col];
    if (targetRow && input) {
      targetRow[move.col] = move.newValue;
      input.value = move.newValue === 0 ? '' : String(move.newValue);
      input.focus();
    }

    markLastChanged(move.row, move.col);
    syncHistoryUI(
      `Rehecho: fila ${move.row + 1}, col ${move.col + 1} restaurado a ${formatCellValue(move.newValue)}.`,
    );
  }

  /** Construye las 81 celdas del tablero 9x9 y conecta sus eventos de teclado y entrada. */
  function renderBoard(): void {
    const fragment = document.createDocumentFragment();

    for (let row = 0; row < 9; row++) {
      const rowInputs: HTMLInputElement[] = [];

      for (let col = 0; col < 9; col++) {
        const initialValue = INITIAL_BOARD[row]?.[col] ?? 0;
        const isFixed = initialValue !== 0;

        const input = document.createElement('input');
        input.type = 'text';
        input.inputMode = 'numeric';
        input.maxLength = 1;
        input.autocomplete = 'off';
        input.dataset.row = String(row);
        input.dataset.col = String(col);
        input.value = isFixed ? String(initialValue) : '';
        input.readOnly = isFixed;
        input.setAttribute(
          'aria-label',
          `Fila ${row + 1}, columna ${col + 1}${isFixed ? ' (fija)' : ''}`,
        );

        input.classList.add('sudoku-cell', isFixed ? 'fixed' : 'editable');
        if (col === 2 || col === 5) input.classList.add('box-right');
        if (row === 2 || row === 5) input.classList.add('box-bottom');

        // Navegación rápida con flechas entre todas las celdas del tablero 9x9.
        input.addEventListener('keydown', (event) => {
          // Permite que los atajos globales (Ctrl/Cmd+Z y Ctrl/Cmd+Y) pasen al manejador global.
          if (event.ctrlKey || event.metaKey || event.altKey) return;

          const deltaRow = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
          const deltaCol = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
          if (deltaRow !== 0 || deltaCol !== 0) {
            event.preventDefault();
            const nextRow = (row + deltaRow + 9) % 9;
            const nextCol = (col + deltaCol + 9) % 9;
            cellInputs[nextRow]?.[nextCol]?.focus();
            return;
          }

          if (isFixed) return;

          if (/^[1-9]$/.test(event.key)) {
            event.preventDefault();
            applyCellMove(row, col, Number(event.key));
            return;
          }

          if (event.key === '0' || event.key === 'Backspace' || event.key === 'Delete') {
            event.preventDefault();
            applyCellMove(row, col, 0);
          }
        });

        if (!isFixed) {
          // Respaldo para teclados móviles o pegado directo en la celda.
          input.addEventListener('input', () => {
            const raw = input.value.trim();
            if (raw === '') {
              applyCellMove(row, col, 0);
              return;
            }
            const digitMatch = raw.match(/[0-9](?!.*[0-9])/);
            if (!digitMatch) {
              const current = board[row]?.[col] ?? 0;
              input.value = current === 0 ? '' : String(current);
              return;
            }
            applyCellMove(row, col, Number(digitMatch[0]));
          });
        }

        rowInputs.push(input);
        fragment.append(input);
      }

      cellInputs.push(rowInputs);
    }

    boardContainer!.replaceChildren(fragment);
  }

  /** Atajos de teclado globales: Ctrl/Cmd+Z deshace y Ctrl+Y / Cmd+Shift+Z rehace. */
  document.addEventListener('keydown', (event) => {
    if ((!event.ctrlKey && !event.metaKey) || event.altKey) return;

    const key = event.key.toLowerCase();
    if (key === 'z' && !event.shiftKey) {
      event.preventDefault();
      handleUndo();
    } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
      event.preventDefault();
      handleRedo();
    }
  });

  undoButton.addEventListener('click', handleUndo);
  redoButton.addEventListener('click', handleRedo);

  renderBoard();
  syncHistoryUI();
}

/** Arranca la vista de partidas recientes y el tablero interactivo de Sudoku. */
export function startGameView(): void {
  startSudokuBoard();

  const list = byId<HTMLUListElement>('games-list');
  const count = byId<HTMLSpanElement>('games-count');
  const emptyState = byId<HTMLParagraphElement>('games-empty');
  const errorBox = byId<HTMLParagraphElement>('games-error');

  if (!list || !count || !emptyState || !errorBox) return;

  function render(games: Game[]): void {
    list!.replaceChildren(
      ...games.slice(0, 10).map((game) => {
        const item = document.createElement('li');
        item.className = 'item-row';

        const label = document.createElement('span');
        label.textContent = `Partida #${game.id} · Reto #${game.puzzleId} · ${game.status}`;

        const time = document.createElement('span');
        time.className = 'muted';
        time.textContent = `${game.elapsedSeconds} s`;

        item.append(label, time);
        return item;
      }),
    );
    count!.textContent = `(${games.length})`;
    emptyState!.hidden = games.length > 0;
  }

  gameApi
    .list()
    .then((games) => {
      errorBox.textContent = '';
      render(games);
    })
    .catch(() => {
      errorBox.textContent = 'No se pudieron cargar las partidas desde la API.';
    });
}
