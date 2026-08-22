import type { Product, BucketBalance, AccumulatedBalance, BalanceTopupRequest, Quantity, Usage } from '@/types';
import { getList, getOne, postOne, api } from './client';

export const subscribersApi = {
  listProducts(options: { offset?: number; limit?: number; etag?: string; filter?: string; fields?: string } = {}) {
    return getList<Product>('/productInventoryManagement/v2/product', options);
  },

  getProduct(id: string) {
    return getOne<Product>(`/productInventoryManagement/v2/product/${encodeURIComponent(id)}`);
  },

  async createProduct(body: Partial<Product>): Promise<Product> {
    return postOne<Product, Partial<Product>>('/productInventoryManagement/v2/product', body);
  },

  async updateProduct(id: string, body: Partial<Product>) {
    return api.patch<Product>(`/productInventoryManagement/v2/product/${encodeURIComponent(id)}`, body);
  },

  async deleteProduct(id: string) {
    return api.delete(`/productInventoryManagement/v2/product/${encodeURIComponent(id)}`);
  },

  async getAccumulatedBalance(productId: string): Promise<AccumulatedBalance> {
    return getOne<AccumulatedBalance>(
      `/balanceManagement/v1/product/${encodeURIComponent(productId)}/accumulatedBalance`,
    );
  },

  async listBuckets(options: { offset?: number; limit?: number } = {}) {
    return getList<BucketBalance>('/balanceManagement/v1/bucket', options);
  },

  async getBucket(bucketId: string) {
    return getOne<BucketBalance>(`/balanceManagement/v1/bucket/${encodeURIComponent(bucketId)}`);
  },

  async deleteBucket(bucketId: string) {
    return api.delete(`/balanceManagement/v1/bucket/${encodeURIComponent(bucketId)}`);
  },

  async topupBalance(productId: string, amount: Quantity) {
    return api.post(`/balanceManagement/v1/product/${encodeURIComponent(productId)}/balanceTopup`, {
      remainedAmount: amount,
    } as BalanceTopupRequest);
  },

  usage(id: string, opts?: { offset?: number; limit?: number }) {
    return getList<Usage>('/usageManagement/v1/usage', { ...opts, params: { relatedParty: id } });
  },
};
