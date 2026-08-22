import type { Individual } from '@/types';
import axiosInstance, { api, getOne, setAuthToken, clearAuthToken } from './client';

export const authApi = {
  async me(): Promise<Individual | null> {
    try {
      const list = await api.get<Individual[]>('/partyManagement/v1/individual?fields=id,locale,rating,characteristic');
      if (!Array.isArray(list) || list.length === 0) return null;
      return list[0];
    } catch {
      return null;
    }
  },

  async getUser(id: string): Promise<Individual> {
    return getOne<Individual>(`/partyManagement/v1/individual/${encodeURIComponent(id)}`);
  },

  async login(username: string, password: string): Promise<Individual> {
    const token = setAuthToken(username.trim(), password);
    const res = await axiosInstance.get<Individual[]>('/partyManagement/v1/individual', {
      headers: {
        Authorization: `Basic ${token}`,
        Accept: 'application/json',
      },
    });
    const list = res.data;
    if (!Array.isArray(list) || list.length === 0) {
      clearAuthToken();
      throw new Error('Login failed');
    }
    return list[0];
  },

  logout(): void {
    clearAuthToken();
    document.cookie.split(';').forEach((c) => {
      document.cookie = c
        .replace(/^ +/, '')
        .replace(/=.*/, `=;expires=${new Date(0).toUTCString()};path=/`);
    });
    window.location.assign('/login');
  },
};
