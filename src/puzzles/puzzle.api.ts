// Cliente HTTP del frontend para la funcionalidad "puzzles".
import { request } from '../shared/http-client.ts';
import type {
  Puzzle,
  PuzzleFilter,
  PuzzleImportResult,
  PuzzleInput,
  PuzzleTag,
} from './puzzle.model.ts';

/** Arma el query string (?difficulty=...&mode=...) a partir del filtro, o '' si no hay filtros. */
function filterQuery(filter?: PuzzleFilter): string {
  const params = new URLSearchParams();
  if (filter?.difficulty) params.set('difficulty', filter.difficulty);
  if (filter?.mode) params.set('mode', filter.mode);
  return params.size > 0 ? `?${params.toString()}` : '';
}

export const puzzleApi = {
  list: (filter?: PuzzleFilter) => request<Puzzle[]>(`/puzzles${filterQuery(filter)}`),
  findById: (id: number) => request<Puzzle>(`/puzzles/${id}`),
  listTags: (id: number) => request<PuzzleTag[]>(`/puzzles/${id}/tags`),
  create: (input: PuzzleInput) =>
    request<Puzzle>('/puzzles', { method: 'POST', body: JSON.stringify(input) }),
  remove: (id: number) => request<void>(`/puzzles/${id}`, { method: 'DELETE' }),
  /** URL de descarga del CSV del catálogo (no hace la petición, solo la arma). */
  exportCsvUrl: (filter?: PuzzleFilter) => `/api/puzzles/export${filterQuery(filter)}`,
  /** Envía el contenido de un CSV para crear retos en lote. */
  importCsv: (csv: string) =>
    request<PuzzleImportResult>('/puzzles/import', { method: 'POST', body: JSON.stringify({ csv }) }),
};
