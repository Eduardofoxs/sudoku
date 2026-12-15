// Vista base de partidas de Ciber Sudoku 2077 (DOM sin framework).
import { gameApi } from './game.api.ts';
import type { Game } from './game.model.ts';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function startGameView(): void {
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
