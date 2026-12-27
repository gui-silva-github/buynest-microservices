import { http } from '@/api/httpClient';
import type { ListParams, PagedResult } from '@/types/api';
import type { CreateUserDto, User } from '@/types/users';

/** Somente administradores (o backend exige a policy AdminOnly). */
export const UsersApi = {
  list: (params: ListParams) => http.get<PagedResult<User>>('/api/users', params),
  create: (dto: CreateUserDto) => http.post<{ id: string }>('/api/users', dto),
};

export const userKeys = {
  all: ['users'] as const,
  list: (params: ListParams) => ['users', 'list', params] as const,
};
