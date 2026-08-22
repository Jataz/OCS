import type {
  ProductOffering,
  ProductSpecification,
  Catalog,
  Category,
} from '@/types';
import { getList, getOne, postOne, patchOne, deleteOne, api } from './client';
import axiosInstance from './client';

type JsonPatchOp =
  | { op: 'add' | 'replace'; path: string; value: unknown }
  | { op: 'remove'; path: string };

function bodyToJsonPatch(body: Record<string, unknown>): JsonPatchOp[] {
  const ops: JsonPatchOp[] = [];
  for (const [key, value] of Object.entries(body)) {
    if (key === 'name') continue;
    const path = `/${key}`;
    if (value === undefined) {
      ops.push({ op: 'remove', path });
    } else {
      ops.push({ op: 'replace', path, value });
    }
  }
  return ops;
}

export const productsApi = {
  listOfferings(options: {
    offset?: number;
    limit?: number;
    lifecycleStatus?: string;
    fields?: string;
  } = {}) {
    return getList<ProductOffering>('/productCatalogManagement/v2/productOffering', {
      offset: options.offset,
      limit: options.limit,
      fields: options.fields,
      params: {
        lifecycleStatus: options.lifecycleStatus,
      },
    });
  },

  getOffering(id: string) {
    return getOne<ProductOffering>(`/productCatalogManagement/v2/productOffering/${encodeURIComponent(id)}`);
  },

  async createOffering(body: Partial<ProductOffering>): Promise<ProductOffering> {
    return postOne<ProductOffering, Partial<ProductOffering>>(
      '/productCatalogManagement/v2/productOffering',
      body,
    );
  },

  async updateOffering(id: string, body: Partial<ProductOffering>): Promise<ProductOffering> {
    const url = `/productCatalogManagement/v2/productOffering/${encodeURIComponent(id)}`;
    const getRes = await axiosInstance.get<ProductOffering>(url);
    const etag = getRes.headers?.etag;
    const ops = bodyToJsonPatch(body as Record<string, unknown>);
    return patchOne<ProductOffering, JsonPatchOp[]>(url, ops, etag, true);
  },

  async deleteOffering(id: string) {
    return deleteOne(`/productCatalogManagement/v2/productOffering/${encodeURIComponent(id)}`);
  },

  async listSpecifications(options: { offset?: number; limit?: number } = {}) {
    return getList<ProductSpecification>('/productCatalogManagement/v2/productSpecification', options);
  },

  async listCatalogs(options: { offset?: number; limit?: number } = {}) {
    return getList<Catalog>('/productCatalogManagement/v2/catalog', options);
  },

  async listCategories(options: { offset?: number; limit?: number } = {}) {
    return getList<Category>('/productCatalogManagement/v2/category', options);
  },

  // Tariff endpoints — if an OCS deployment has never provisioned any tariff/policy
  // tables, /ocs/v1/{rate|period|roaming|policy}Table returns 404 instead of an empty
  // list. Map that to an empty PaginatedResponse so the UI renders an empty table.

  async listRateTables() {
    return getList<{ id: string; name?: string; [k: string]: unknown }>('/ocs/v1/rateTable', { notFoundAsEmpty: true });
  },
  async listRateRows(tableName: string, options: { offset?: number; limit?: number } = {}) {
    return getList<Record<string, unknown>>(`/ocs/v1/rateTable/${encodeURIComponent(tableName)}`, { ...options, notFoundAsEmpty: true });
  },

  async listPeriodTables() {
    return getList<{ id: string; name?: string; [k: string]: unknown }>('/ocs/v1/periodTable', { notFoundAsEmpty: true });
  },
  async listPeriodRows(tableName: string, options: { offset?: number; limit?: number } = {}) {
    return getList<Record<string, unknown>>(`/ocs/v1/periodTable/${encodeURIComponent(tableName)}`, { ...options, notFoundAsEmpty: true });
  },

  async listRoamingTables() {
    return getList<{ id: string; name?: string; [k: string]: unknown }>('/ocs/v1/roamingTable', { notFoundAsEmpty: true });
  },
  async listRoamingRows(tableName: string, options: { offset?: number; limit?: number } = {}) {
    return getList<Record<string, unknown>>(`/ocs/v1/roamingTable/${encodeURIComponent(tableName)}`, { ...options, notFoundAsEmpty: true });
  },

  async listPolicyTables() {
    return getList<{ id: string; name?: string; [k: string]: unknown }>('/ocs/v1/policyTable', { notFoundAsEmpty: true });
  },

  async createRateTable(body: { name: string; [k: string]: unknown }): Promise<{ id: string; name?: string; [k: string]: unknown }> {
    return postOne('/ocs/v1/rateTable', body);
  },
  async updateRateTable(id: string, body: { name?: string; [k: string]: unknown }, etag?: string) {
    return patchOne<{ id: string; name?: string; [k: string]: unknown }>(
      `/ocs/v1/rateTable/${encodeURIComponent(id)}`,
      body,
      etag,
    );
  },
  async deleteRateTable(id: string) {
    return deleteOne(`/ocs/v1/rateTable/${encodeURIComponent(id)}`);
  },

  async createPeriodTable(body: { name: string; [k: string]: unknown }): Promise<{ id: string; name?: string; [k: string]: unknown }> {
    return postOne('/ocs/v1/periodTable', body);
  },
  async updatePeriodTable(id: string, body: { name?: string; [k: string]: unknown }, etag?: string) {
    return patchOne<{ id: string; name?: string; [k: string]: unknown }>(
      `/ocs/v1/periodTable/${encodeURIComponent(id)}`,
      body,
      etag,
    );
  },
  async deletePeriodTable(id: string) {
    return deleteOne(`/ocs/v1/periodTable/${encodeURIComponent(id)}`);
  },

  async createRoamingTable(body: { name: string; [k: string]: unknown }): Promise<{ id: string; name?: string; [k: string]: unknown }> {
    return postOne('/ocs/v1/roamingTable', body);
  },
  async updateRoamingTable(id: string, body: { name?: string; [k: string]: unknown }, etag?: string) {
    return patchOne<{ id: string; name?: string; [k: string]: unknown }>(
      `/ocs/v1/roamingTable/${encodeURIComponent(id)}`,
      body,
      etag,
    );
  },
  async deleteRoamingTable(id: string) {
    return deleteOne(`/ocs/v1/roamingTable/${encodeURIComponent(id)}`);
  },

  async getPolicyTable(id: string) {
    return getOne<{ id: string; name?: string; [k: string]: unknown }>(`/ocs/v1/policyTable/${encodeURIComponent(id)}`);
  },
  async createPolicyTable(body: Record<string, unknown>): Promise<{ id: string; name?: string; [k: string]: unknown }> {
    return postOne('/ocs/v1/policyTable', body);
  },
  async updatePolicyTable(id: string, body: Record<string, unknown>, etag?: string) {
    return patchOne<{ id: string; name?: string; [k: string]: unknown }>(
      `/ocs/v1/policyTable/${encodeURIComponent(id)}`,
      body,
      etag,
    );
  },
  async deletePolicyTable(id: string) {
    return deleteOne(`/ocs/v1/policyTable/${encodeURIComponent(id)}`);
  },
  async listPolicyRows(tableName: string, options: { offset?: number; limit?: number } = {}) {
    return getList<Record<string, unknown>>(`/ocs/v1/policyTable/${encodeURIComponent(tableName)}`, { ...options, notFoundAsEmpty: true });
  },
};
