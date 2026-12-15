// Vista base del catálogo de retos de Ciber Sudoku 2077 (DOM sin framework).
import { puzzleApi } from './puzzle.api.ts';
import type { Puzzle } from './puzzle.model.ts';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function startPuzzleView(): void {
  const list = byId<HTMLUListElement>('puzzles-list');
  const count = byId<HTMLSpanElement>('puzzles-count');
  const emptyState = byId<HTMLParagraphElement>('puzzles-empty');
  const errorBox = byId<HTMLParagraphElement>('puzzles-error');

  if (!list || !count || !emptyState || !errorBox) return;

  function render(puzzles: Puzzle[]): void {
    list!.replaceChildren(
      ...puzzles.map((puzzle) => {
        const item = document.createElement('li');
        item.className = 'item-row';

        const title = document.createElement('span');
        title.textContent = `Reto #${puzzle.id} · ${puzzle.difficulty} (${puzzle.mode})`;

        const meta = document.createElement('span');
        meta.className = 'muted';
        meta.textContent = `${puzzle.initialBoard.length} celdas`;

        item.append(title, meta);
        return item;
      }),
    );
    count!.textContent = `(${puzzles.length})`;
    emptyState!.hidden = puzzles.length > 0;
  }

  puzzleApi
    .list()
    .then((puzzles) => {
      errorBox.textContent = '';
      render(puzzles);
    })
    .catch(() => {
      errorBox.textContent = 'No se pudo cargar el catálogo de retos desde la API.';
    });
}
