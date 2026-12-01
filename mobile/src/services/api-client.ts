import { env } from '@/config/env';
import type { FieldError } from '@/types/api-response';
import { apiEnvelopeSchema } from '@/validators/api-response-schema';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

type ApiRequestOptions = {
  method?: HttpMethod;
  body?: unknown;
  token?: string | null;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly errors: FieldError[] = []
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiRequest(path: string, { method = 'GET', body, token }: ApiRequestOptions = {}) {
  if (!env.apiOrigin) {
    throw new ApiError('The server address is not set. Add EXPO_PUBLIC_DEVELOPMENT_ORIGIN to mobile/.env.', 0);
  }

  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${env.apiOrigin}/v1${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  const envelope = apiEnvelopeSchema.safeParse(await response.json().catch(() => null));
  if (!envelope.success) {
    throw new ApiError('Something went wrong, please try again', response.status);
  }
  if (!envelope.data.ok) {
    throw new ApiError(envelope.data.message, response.status, envelope.data.errors);
  }
  return envelope.data.data;
}

export async function apiDownload(path: string, token: string | null): Promise<ArrayBuffer> {
  if (!env.apiOrigin) {
    throw new ApiError('The server address is not set. Add EXPO_PUBLIC_DEVELOPMENT_ORIGIN to mobile/.env.', 0);
  }
  let response: Response;
  try {
    response = await fetch(`${env.apiOrigin}/v1${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  if (!response.ok) {
    const envelope = apiEnvelopeSchema.safeParse(await response.json().catch(() => null));
    const message = envelope.success && !envelope.data.ok ? envelope.data.message : 'Something went wrong, please try again';
    throw new ApiError(message, response.status);
  }
  return response.arrayBuffer();
}
