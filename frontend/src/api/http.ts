export const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
}

/** Erro HTTP com o status e a mensagem do backend (sem o prefixo "Erro 401:"). */
export class HttpError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(message: string, status: number, detail = message) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

// Chamado quando a API responde 401 (sessão expirou): o AuthProvider volta para a tela de login.
let unauthorizedHandler: (() => void) | null = null;
export function onUnauthorized(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

/**
 * Wrapper simples sobre fetch: serializa JSON, trata FormData
 * e transforma respostas de erro em exceções legíveis.
 */
export async function request<T = unknown>(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<T> {
  const isForm = body instanceof FormData;
  // X-Requested-With: o backend recusa alterações sem ele (proteção contra CSRF)
  const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
  const options: RequestInit = { method, headers, credentials: 'same-origin' };

  if (body !== undefined) {
    options.body = isForm ? body : JSON.stringify(body);
    if (!isForm) headers['Content-Type'] = 'application/json';
  }

  let res: Response;
  try {
    res = await fetch(BASE_URL + path, options);
  } catch {
    throw new Error('Não foi possível conectar ao servidor. O backend está rodando?');
  }

  if (res.status === 401 && !path.startsWith('/auth/')) {
    unauthorizedHandler?.();
    throw new HttpError('Sua sessão expirou. Entre de novo.', 401);
  }

  const text = await res.text();

  if (!res.ok) {
    let message = text;
    try {
      const json = JSON.parse(text) as { message?: string; error?: string };
      message = json.message || json.error || text;
    } catch {
      /* resposta não é JSON */
    }
    throw new HttpError(`Erro ${res.status}${message ? `: ${message}` : ''}`, res.status, message);
  }

  if (!text) return null as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as T;
  }
}
