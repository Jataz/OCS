import axios, {
  AxiosError,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { toast } from 'sonner';
import type { ProblemDetail, PaginatedResponse } from '@/types';
import { parseContentRange } from '@/utils/cn';

export interface ApiError extends Error {
  status?: number;
  problem?: ProblemDetail;
  details?: Record<string, string>;
}

function getBaseURL(): string {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  return '';
}

const AUTH_STORAGE_KEY = 'ocs.basicAuth.token.v1';

export function getAuthToken(): string | null {
  try {
    return globalThis.sessionStorage?.getItem(AUTH_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

export function setAuthToken(username: string, password: string): string {
  const token = btoa(`${username}:${password}`);
  try {
    globalThis.sessionStorage?.setItem(AUTH_STORAGE_KEY, token);
  } catch {
    // ignore (private mode, etc.)
  }
  return token;
}

export function clearAuthToken(): void {
  try {
    globalThis.sessionStorage?.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // ignore
  }
}

const axiosInstance = axios.create({
  baseURL: getBaseURL(),
  withCredentials: true,
  timeout: 30000,
  headers: {
    Accept: 'application/json, application/problem+json, */*;q=0.01',
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const next = { ...(config.headers ?? {}) } as Record<string, unknown>;

    const token = getAuthToken();
    if (token && !next.Authorization && !next.authorization) {
      next.Authorization = `Basic ${token}`;
    }

    const existingAccept = typeof (next.Accept as string | undefined);
    if (typeof next.Accept !== 'string' || !next.Accept) {
      next.Accept = 'application/json, application/problem+json, */*;q=0.01';
    }

    config.headers = next as InternalAxiosRequestConfig['headers'];
    return config;
  },
  (error) => Promise.reject(error),
);

function normalizeProblem(error: AxiosError): ApiError {
  const data = error.response?.data as ProblemDetail | string | undefined;
  let problem: ProblemDetail | undefined;
  if (typeof data === 'object' && data !== null && 'title' in data) {
    problem = data as ProblemDetail;
  }

  const apiError: ApiError = new Error(
    problem?.detail || problem?.title || error.message || 'Unknown error',
  );
  apiError.status = error.response?.status;
  apiError.problem = problem;

  if (apiError.status === 422 || apiError.status === 400) {
    const details: Record<string, string> = {};
    if (typeof data === 'object' && data !== null) {
      const d = data as unknown as Record<string, unknown>;
      if (Array.isArray(d.errors)) {
        for (const err of d.errors as Array<{ field?: string; message?: string }>) {
          if (err.field && err.message) details[err.field] = err.message;
        }
      }
    }
    if (Object.keys(details).length > 0) apiError.details = details;
  }

  return apiError;
}

axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    const apiError = normalizeProblem(error);
    if (apiError.status === 401) {
      if (!window.location.pathname.startsWith('/login')) {
        toast.error('Your session has expired.', {
          description: 'Please sign in again.',
          action: {
            label: 'Sign in',
            onClick: () => {
              const next = encodeURIComponent(window.location.pathname);
              window.location.assign(`/login?next=${next}`);
            },
          },
        });
      }
    } else if (!error.config || !(error.config as { _silent?: boolean })._silent) {
      const suppressedCodes = [404, 415, 416];
      const silent4xx = error.config?.method?.toLowerCase() === 'get' && suppressedCodes.includes(apiError.status ?? 0);
      if (!silent4xx) {
        const title = apiError.problem?.title || 'Request failed';
        const desc =
          apiError.problem?.detail ||
          (apiError.status ? `HTTP ${apiError.status}` : 'Unable to reach OCS service.');
        toast.error(title, { description: desc });
      }
    }
    return Promise.reject(apiError);
  },
);

export interface PageOptions {
  offset?: number;
  limit?: number;
  etag?: string;
  fields?: string;
  filter?: string;
  params?: Record<string, string | number | boolean | undefined>;
  /** If true, treat 404 responses as empty list instead of throwing. */
  notFoundAsEmpty?: boolean;
  /** If true, treat 415 responses as empty/unsupported (return empty list). */
  unsupportedAsEmpty?: boolean;
}

export async function getList<T>(
  url: string,
  opts: PageOptions = {},
): Promise<PaginatedResponse<T>> {
  const headers: Record<string, string> = {
    Accept: 'application/json, application/problem+json, */*;q=0.01',
  };
  const { offset = 0, limit = 50, etag, fields, filter, params } = opts;

  if (etag) {
    headers['If-Range'] = etag;
  }
  if (limit > 0) {
    headers['Range'] = `items=${offset}-${offset + limit - 1}`;
  }

  const query = new URLSearchParams();
  if (fields) query.append('fields', fields);
  if (filter) query.append('filter', filter);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') {
        query.append(k, String(v));
      }
    }
  }
  const queryStr = query.toString();
  const fullUrl = queryStr ? `${url}?${queryStr}` : url;

  try {
    const res = await axiosInstance.get<T[]>(fullUrl, { headers, validateStatus: (s) => s >= 200 && s < 400 || s === 416 });

    // SigScale OCS returns 416 (Range Not Satisfiable) in two cases:
    //   A) Collection is truly empty (no records at all)
    //   B) The endpoint does not support Range-based pagination (most TMF list
    //      endpoints, e.g. productOffering, products inventory, partyManagement).
    //      In this case the backend will return 200 + all items when NO Range
    //      header is sent at all (verified by direct curl on live collections).
    // To distinguish (A) from (B), retry the same call WITHOUT any Range /
    // If-Range header. If the retry returns a JSON array, use that as the full
    // page. Only if the retry also returns 416/empty do we return { data: [] }.
    if (res.status === 416) {
      const retryHeaders: Record<string, string> = { ...headers };
      delete retryHeaders['Range'];
      delete retryHeaders['If-Range'];
      try {
        const retry = await axiosInstance.get<T[]>(fullUrl, {
          headers: retryHeaders,
          validateStatus: (s) => s >= 200 && s < 400 || s === 416,
        });
        if (retry.status !== 416 && Array.isArray(retry.data)) {
          const total = retry.data.length;
          const start = offset < total ? offset : 0;
          const end = Math.min(start + limit - 1, Math.max(0, total - 1));
          const page = retry.data.slice(start, start + limit);
          return {
            data: page,
            total,
            start: total === 0 ? offset : start,
            end: total === 0 ? offset : end,
            etag: retry.headers.etag,
          };
        }
      } catch {
        // Fall through to empty below
      }
      return {
        data: [],
        total: 0,
        start: offset,
        end: offset,
        etag: undefined,
      };
    }

    const range = parseContentRange(res.headers['content-range'] ?? null);
    const data = Array.isArray(res.data) ? res.data : [];
    return {
      data,
      total: range.total ?? data.length,
      start: range.start ?? offset,
      end: range.end ?? offset + data.length,
      etag: res.headers.etag,
    };
  } catch (err) {
    const apiError = err as ApiError;
    const status = apiError.status ?? 0;
    const isEmptyable =
      (status === 404 && !!opts.notFoundAsEmpty) ||
      (status === 415 && !!opts.unsupportedAsEmpty);
    if (isEmptyable) {
      return {
        data: [],
        total: 0,
        start: offset,
        end: offset,
        etag: undefined,
      };
    }
    throw err;
  }
}

export async function getOne<T>(url: string, fields?: string): Promise<T> {
  const params = fields ? { fields } : undefined;
  const res = await axiosInstance.get<T>(url, { params });
  return res.data;
}

export async function postOne<T, R = T>(url: string, body: R): Promise<T> {
  const res = await axiosInstance.post<T>(url, body);
  return res.data;
}

export async function patchOne<T, R = Partial<T>>(
  url: string,
  body: R,
  etag?: string,
  jsonPatch = false,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (etag) headers['If-Match'] = etag;
  if (jsonPatch) headers['Content-Type'] = 'application/json-patch+json';
  const res = await axiosInstance.patch<T>(url, body, { headers });
  return res.data;
}

export async function deleteOne(url: string): Promise<void> {
  await axiosInstance.delete(url);
}

export function silent<T>(promise: Promise<T>): Promise<T> {
  return promise.catch((err) => {
    if (axios.isAxiosError(err)) {
      (err.config as { _silent?: boolean } | undefined) ??= {};
      ((err.config as { _silent?: boolean }) as { _silent: boolean })._silent = true;
    }
    throw err;
  });
}

export const api = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    axiosInstance.get<T>(url, config).then((r) => r.data),
  post: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    axiosInstance.post<T>(url, data, config).then((r) => r.data),
  patch: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    axiosInstance.patch<T>(url, data, config).then((r) => r.data),
  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    axiosInstance.delete<T>(url, config).then((r) => r.data),
  head: <T>(url: string, config?: AxiosRequestConfig) =>
    axiosInstance.head<T>(url, config),
};

export default axiosInstance;
