// Cliente HTTP del frontend para la funcionalidad "users".
import { request } from '../shared/http-client.ts';
import type { CreateUserInput, User } from './user.model.ts';

export const userApi = {
  list: () => request<User[]>('/users'),
  findById: (id: number) => request<User>(`/users/${id}`),
  create: (input: CreateUserInput) =>
    request<User>('/users', { method: 'POST', body: JSON.stringify(input) }),
};
