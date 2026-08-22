import type { BucketBalance, AccumulatedBalance, BalanceTopupRequest, BalanceAdjustmentRequest, Quantity } from '@/types';
import { getList, getOne, postOne, deleteOne, api } from './client';

export const balancesApi = {
  listBuckets(options: { offset?: number; limit?: number; fields?: string } = {}) {
    return getList<BucketBalance>('/balanceManagement/v1/bucket', options);
  },

  getBucket(id: string) {
    return getOne<BucketBalance>(`/balanceManagement/v1/bucket/${encodeURIComponent(id)}`);
  },

  deleteBucket(id: string) {
    return deleteOne(`/balanceManagement/v1/bucket/${encodeURIComponent(id)}`);
  },

  async createBucket(body: Partial<BucketBalance>): Promise<BucketBalance> {
    return postOne<BucketBalance, Partial<BucketBalance>>('/balanceManagement/v1/bucket', body);
  },

  async productAccumulated(productId: string): Promise<AccumulatedBalance> {
    return getOne<AccumulatedBalance>(
      `/balanceManagement/v1/product/${encodeURIComponent(productId)}/accumulatedBalance`,
    );
  },

  async serviceAccumulated(serviceId: string): Promise<AccumulatedBalance> {
    return getOne<AccumulatedBalance>(
      `/balanceManagement/v1/service/${encodeURIComponent(serviceId)}/accumulatedBalance`,
    );
  },

  async topupProduct(productId: string, body: BalanceTopupRequest) {
    return api.post(
      `/balanceManagement/v1/product/${encodeURIComponent(productId)}/balanceTopup`,
      body,
    );
  },

  async topupService(serviceId: string, body: BalanceTopupRequest) {
    return api.post(
      `/balanceManagement/v1/service/${encodeURIComponent(serviceId)}/balanceTopup`,
      body,
    );
  },

  async adjust(body: BalanceAdjustmentRequest) {
    return api.post('/balanceManagement/v1/balanceAdjustment', body);
  },

  async topup(req: { bucket?: string; amount: Quantity }) {
    return api.post(`/balanceManagement/v1/bucket/${encodeURIComponent(req.bucket!)}/balanceTopup`, {
      remainedAmount: req.amount,
    } as BalanceTopupRequest);
  },
};
