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

  /** Carga el catálogo desde la API y lo pinta; se reutiliza tras importar un CSV. */
  function loadPuzzles(): Promise<void> {
    return puzzleApi
      .list()
      .then((puzzles) => {
        errorBox!.textContent = '';
        render(puzzles);
      })
      .catch(() => {
        errorBox!.textContent = 'No se pudo cargar el catálogo de retos desde la API.';
      });
  }

  void loadPuzzles();
  setupCsvControls(loadPuzzles);
}

/** Conecta los botones de exportar/importar CSV del catálogo. */
function setupCsvControls(reload: () => Promise<void>): void {
  const exportBtn = byId<HTMLButtonElement>('puzzles-export-btn');
  const importBtn = byId<HTMLButtonElement>('puzzles-import-btn');
  const fileInput = byId<HTMLInputElement>('puzzles-import-file');
  const status = byId<HTMLParagraphElement>('puzzles-csv-status');
  if (!exportBtn || !importBtn || !fileInput || !status) return;

  // Exportar: pide el CSV a la API y lo descarga como "puzzles.csv".
  exportBtn.addEventListener('click', () => {
    status.textContent = 'Exportando…';
    fetch(puzzleApi.exportCsvUrl())
      .then(async (response) => {
        if (!response.ok) throw new Error(`Error ${response.status}`);
        const url = URL.createObjectURL(await response.blob());
        const link = document.createElement('a');
        link.href = url;
        link.download = 'puzzles.csv';
        link.click();
        URL.revokeObjectURL(url);
        status.textContent = 'Catálogo exportado en puzzles.csv.';
      })
      .catch(() => {
        status.textContent = 'No se pudo exportar el catálogo.';
      });
  });

  // Importar: lee el archivo elegido como texto, lo envía a la API y muestra el resumen.
  importBtn.addEventListener('click', () => {
    const file = fileInput.files?.[0];
    if (!file) {
      status.textContent = 'Selecciona primero un archivo .csv.';
      return;
    }
    status.textContent = 'Importando…';
    file
      .text()
      .then((csv) => puzzleApi.importCsv(csv))
      .then(async (result) => {
        const firstError = result.errors[0];
        status.textContent =
          `Importados: ${result.imported} · Con error: ${result.failed}` +
          (firstError ? ` (fila ${firstError.row}: ${firstError.message})` : '');
        fileInput.value = '';
        await reload();
      })
      .catch((error: unknown) => {
        status.textContent = `No se pudo importar: ${error instanceof Error ? error.message : 'error desconocido'}`;
      });
  });
}
