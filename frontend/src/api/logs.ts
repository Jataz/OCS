import type { Usage, HealthCheck, LogEntry, PaginatedResponse } from '@/types';
import { api, getList } from './client';

type LogType = 'access' | 'accounting' | 'balance' | 'http';

const logEndpoints: Record<LogType, string> = {
  access: '/log/access',
  accounting: '/log/accounting',
  balance: '/log/balance',
  http: '/log/http',
};

/** Minimal empty HealthCheck returned when the real /health call fails
 *  gracefully (e.g. 415 Unsupported Media Type on some deployments).
 *  Any page rendering status panels will see no data and show empty states.
 */
const emptyHealth: HealthCheck = {
  status: 'warn',
  checks: {},
};

export const logsApi = {
  async health(): Promise<HealthCheck> {
    try {
      return await api.get<HealthCheck>('/health', {
        headers: {
          Accept: 'application/json, */*;q=0.01',
          'Content-Type': 'application/json',
        },
        // Allow 415 (and some weird 204) to still resolve with fallback data
        validateStatus: (s) => s >= 200 && s < 400,
      });
    } catch (_err) {
      // Many SigScale OCS deployments do not expose /health over the
      // REST API gateway with JSON content negotiation and return
      // 415 Unsupported Media Type (or HTML pages).  The UI will show
      // "Unavailable" cards in the dashboards instead of error toasts.
      return emptyHealth;
    }
  },

  async accessLog(
    type: LogType,
    options: { offset?: number; limit?: number } = {},
  ): Promise<PaginatedResponse<LogEntry | string>> {
    const endpoint = logEndpoints[type];
    return getList<LogEntry | string>(endpoint, { ...options, notFoundAsEmpty: true });
  },

  async listUsage(type: string, options: { offset?: number; limit?: number } = {}) {
    return getList<Usage>('/usageManagement/v1/usage', {
      ...options,
      params: { type },
    });
  },

  async listAccessLog(options: { offset?: number; limit?: number } = {}) {
    return getList<LogEntry>('/log/access', { ...options, notFoundAsEmpty: true });
  },

  async listAccountingLog(options: { offset?: number; limit?: number } = {}) {
    return getList<LogEntry>('/log/accounting', { ...options, notFoundAsEmpty: true });
  },

  async listBalanceLog(options: { offset?: number; limit?: number } = {}) {
    return getList<LogEntry>('/log/balance', { ...options, notFoundAsEmpty: true });
  },

  async listHttpLog(options: { offset?: number; limit?: number } = {}) {
    return getList<LogEntry>('/log/http', { ...options, notFoundAsEmpty: true });
  },

  async listIpdrWlan(options: { offset?: number; limit?: number } = {}) {
    return getList<LogEntry>('/log/ipdr/wlan', { ...options, notFoundAsEmpty: true });
  },

  async listIpdrVoip(options: { offset?: number; limit?: number } = {}) {
    return getList<LogEntry>('/log/ipdr/voip', { ...options, notFoundAsEmpty: true });
  },
};
