// Vista base de estadísticas de Ciber Sudoku 2077 (DOM sin framework).
import { statApi } from './stat.api.ts';
import type { StatsSummary } from './stat.model.ts';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function startStatView(): void {
  const container = byId<HTMLDListElement>('stats-summary');
  const errorBox = byId<HTMLParagraphElement>('stats-error');

  if (!container || !errorBox) return;

  function render(summary: StatsSummary): void {
    const metrics: [string, string][] = [
      ['Partidas totales', String(summary.totalGames)],
      ['Completadas', String(summary.completedGames)],
      ['En progreso', String(summary.inProgressGames)],
      ['Tiempo promedio', `${summary.averageElapsedSeconds} s`],
    ];

    container!.replaceChildren(
      ...metrics.map(([label, value]) => {
        const card = document.createElement('div');
        card.className = 'stat-card';

        const dt = document.createElement('dt');
        dt.textContent = label;

        const dd = document.createElement('dd');
        dd.textContent = value;

        card.append(dt, dd);
        return card;
      }),
    );
  }

  statApi
    .getSummary()
    .then((summary) => {
      errorBox.textContent = '';
      render(summary);
    })
    .catch(() => {
      errorBox.textContent = 'No se pudieron cargar las estadísticas desde la API.';
    });
}
