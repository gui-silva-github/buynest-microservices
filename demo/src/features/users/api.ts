import { http } from '@/lib/http/client';
import type { ListParams, PagedResult } from '@/lib/http/types';
import type { CreateUserDto, User } from '@/features/users/types';

/** Somente administradores (a API confere). */
export const UsersApi = {
  list: (params: ListParams) => http.get<PagedResult<User>>('/api/users', params),
  create: (dto: CreateUserDto) => http.post<{ id: string }>('/api/users', dto),
};

export const userKeys = {
  all: ['users'] as const,
  list: (params: ListParams) => ['users', 'list', params] as const,
};
