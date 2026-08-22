import type { Client } from '@/types';
import { getList, getOne, postOne, patchOne, deleteOne } from './client';

export const clientsApi = {
  list(options: { offset?: number; limit?: number; filter?: string } = {}) {
    return getList<Client>('/ocs/v1/client', options);
  },

  get(id: string) {
    return getOne<Client>(`/ocs/v1/client/${encodeURIComponent(id)}`);
  },

  async create(body: Partial<Client>): Promise<Client> {
    return postOne<Client, Partial<Client>>('/ocs/v1/client', body);
  },

  async update(id: string, body: Partial<Client>, etag?: string) {
    return patchOne<Client, Partial<Client>>(`/ocs/v1/client/${encodeURIComponent(id)}`, body, etag);
  },

  delete(id: string) {
    return deleteOne(`/ocs/v1/client/${encodeURIComponent(id)}`);
  },
};
