// Cliente HTTP del frontend para la funcionalidad "games".
import { request } from '../shared/http-client.ts';
import type {
  CreateGameInput,
  CreateMoveInput,
  Game,
  GameFilter,
  Move,
  UpdateGameInput,
} from './game.model.ts';

export const gameApi = {
  list: (filter?: Partial<GameFilter>) => {
    const params = new URLSearchParams();
    if (filter?.userId !== undefined) params.set('userId', String(filter.userId));
    if (filter?.puzzleId !== undefined) params.set('puzzleId', String(filter.puzzleId));
    if (filter?.status) params.set('status', filter.status);
    if (filter?.limit !== undefined) params.set('limit', String(filter.limit));
    const query = params.size > 0 ? `?${params.toString()}` : '';
    return request<Game[]>(`/games${query}`);
  },
  findById: (id: number) => request<Game>(`/games/${id}`),
  create: (input: CreateGameInput) =>
    request<Game>('/games', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: number, input: UpdateGameInput) =>
    request<Game>(`/games/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  remove: (id: number) => request<void>(`/games/${id}`, { method: 'DELETE' }),
  listMoves: (gameId: number) => request<Move[]>(`/games/${gameId}/moves`),
  addMove: (gameId: number, input: CreateMoveInput) =>
    request<Move>(`/games/${gameId}/moves`, { method: 'POST', body: JSON.stringify(input) }),
};
