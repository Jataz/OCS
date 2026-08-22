import type { Individual, PartyRole } from '@/types';
import { getList, getOne, postOne, patchOne, deleteOne } from './client';

export const usersApi = {
  list(options: { offset?: number; limit?: number; filter?: string; fields?: string } = {}) {
    return getList<Individual>('/partyManagement/v1/individual', options);
  },

  get(id: string) {
    return getOne<Individual>(`/partyManagement/v1/individual/${encodeURIComponent(id)}`);
  },

  async create(body: Partial<Individual>): Promise<Individual> {
    return postOne<Individual, Partial<Individual>>('/partyManagement/v1/individual', body);
  },

  async update(id: string, body: Partial<Individual>, etag?: string) {
    return patchOne<Individual, Partial<Individual>>(
      `/partyManagement/v1/individual/${encodeURIComponent(id)}`,
      body,
      etag,
      true,
    );
  },

  delete(id: string) {
    return deleteOne(`/partyManagement/v1/individual/${encodeURIComponent(id)}`);
  },

  listRoles(options: { offset?: number; limit?: number } = {}) {
    return getList<PartyRole>('/partyRoleManagement/v4/partyRole', options);
  },

  getRole(id: string) {
    return getOne<PartyRole>(`/partyRoleManagement/v4/partyRole/${encodeURIComponent(id)}`);
  },

  async createRole(body: Partial<PartyRole>): Promise<PartyRole> {
    return postOne<PartyRole, Partial<PartyRole>>('/partyRoleManagement/v4/partyRole', body);
  },

  deleteRole(id: string) {
    return deleteOne(`/partyRoleManagement/v4/partyRole/${encodeURIComponent(id)}`);
  },
};
