import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import { z } from "zod";

import { env } from "@/config/env";
import { ApiError } from "@/lib/api/api-error";

const fieldErrorSchema = z.object({ path: z.string(), message: z.string() });

const envelopeSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), message: z.string().optional(), data: z.unknown() }),
  z.object({ ok: z.literal(false), message: z.string(), errors: z.array(fieldErrorSchema).optional() }),
]);

type TokenGetter = () => Promise<string | null>;
type UnauthorizedHandler = () => void;

let getToken: TokenGetter | null = null;
let onUnauthorized: UnauthorizedHandler | null = null;

export function configureApiAuth(options: { getToken: TokenGetter; onUnauthorized: UnauthorizedHandler }) {
  getToken = options.getToken;
  onUnauthorized = options.onUnauthorized;
}

const http = axios.create({
  baseURL: `${env.apiUrl}/v1`,
  timeout: 20_000,
  headers: { Accept: "application/json" },
});

http.interceptors.request.use(async (config) => {
  const token = await getToken?.();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function toApiError(error: unknown): ApiError {
  if (!(error instanceof AxiosError)) {
    return new ApiError("Something went wrong, please try again", 0);
  }
  if (!error.response) {
    return new ApiError("Can't reach the MoveSync server. Check your connection and try again.", 0);
  }
  const parsed = envelopeSchema.safeParse(error.response.data);
  if (parsed.success && !parsed.data.ok) {
    return new ApiError(parsed.data.message, error.response.status, parsed.data.errors);
  }
  return new ApiError("Something went wrong, please try again", error.response.status);
}

export async function apiRequest<T>(schema: z.ZodType<T>, config: AxiosRequestConfig): Promise<T> {
  if (!env.apiUrl) {
    throw new ApiError("The API address is not set. Add NEXT_PUBLIC_API_URL to admin/.env.local.", 0);
  }

  let body: unknown;
  try {
    body = (await http.request(config)).data;
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.isUnauthorized) onUnauthorized?.();
    throw apiError;
  }

  const envelope = envelopeSchema.safeParse(body);
  if (!envelope.success || !envelope.data.ok) {
    throw new ApiError("The server sent an unexpected response", 0);
  }

  const data = schema.safeParse(envelope.data.data);
  if (!data.success) {
    throw new ApiError("The server sent data in an unexpected format", 0);
  }
  return data.data;
}

export async function apiBinary(config: AxiosRequestConfig): Promise<ArrayBuffer> {
  if (!env.apiUrl) {
    throw new ApiError("The API address is not set. Add NEXT_PUBLIC_API_URL to admin/.env.local.", 0);
  }
  try {
    return (await http.request<ArrayBuffer>({ ...config, responseType: "arraybuffer", headers: { Accept: "*/*" } })).data;
  } catch (error) {
    if (error instanceof AxiosError && error.response?.data instanceof ArrayBuffer) {
      try {
        error.response.data = JSON.parse(new TextDecoder().decode(error.response.data));
      } catch {
        error.response.data = null;
      }
    }
    const apiError = toApiError(error);
    if (apiError.isUnauthorized) onUnauthorized?.();
    throw apiError;
  }
}
