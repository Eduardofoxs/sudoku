// Cliente HTTP del frontend para la funcionalidad "puzzles".
import { request } from '../shared/http-client.ts';
import type { Puzzle, PuzzleFilter, PuzzleInput, PuzzleTag } from './puzzle.model.ts';

export const puzzleApi = {
  list: (filter?: PuzzleFilter) => {
    const params = new URLSearchParams();
    if (filter?.difficulty) params.set('difficulty', filter.difficulty);
    if (filter?.mode) params.set('mode', filter.mode);
    const query = params.size > 0 ? `?${params.toString()}` : '';
    return request<Puzzle[]>(`/puzzles${query}`);
  },
  findById: (id: number) => request<Puzzle>(`/puzzles/${id}`),
  listTags: (id: number) => request<PuzzleTag[]>(`/puzzles/${id}/tags`),
  create: (input: PuzzleInput) =>
    request<Puzzle>('/puzzles', { method: 'POST', body: JSON.stringify(input) }),
  remove: (id: number) => request<void>(`/puzzles/${id}`, { method: 'DELETE' }),
};
