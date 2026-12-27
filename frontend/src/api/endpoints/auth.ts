import { http } from "@/api/httpClient";
import type { AuthResponse, CurrentUser, LoginRequest, RegisterRequest } from '@/types/auth';

export const AuthApi = {
    login: (dto: LoginRequest) => http.post<AuthResponse>('/api/auth/login', dto),
    register: (dto: RegisterRequest) => http.post<AuthResponse>('/api/auth/register', dto),
    /** O refresh token vai sozinho, no cookie httpOnly. */
    refresh: () => http.post<AuthResponse>('/api/auth/refresh'),
    logout: () => http.post<void>('/api/auth/logout'),
    me: () => http.get<CurrentUser>('/api/auth/me'),
};