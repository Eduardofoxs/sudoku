// Cliente HTTP del frontend para la funcionalidad "stats".
import { request } from '../shared/http-client.ts';
import type { StatsReport, StatsSummary } from './stat.model.ts';

export const statApi = {
  getReport: (userId?: number) => {
    const query = userId !== undefined ? `?userId=${userId}` : '';
    return request<StatsReport>(`/stats${query}`);
  },
  getSummary: (userId?: number) => {
    const query = userId !== undefined ? `?userId=${userId}` : '';
    return request<StatsSummary>(`/stats/summary${query}`);
  },
};
