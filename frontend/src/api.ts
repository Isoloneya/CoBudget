const TOKEN_KEY = 'cobudget_token';
export const session = {
  token: () => localStorage.getItem(TOKEN_KEY),
  clear: () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('cobudget_email'); },
  email: () => localStorage.getItem('cobudget_email') || 'Мій профіль',
  userId: (): string => {
    try {
      const part = (localStorage.getItem(TOKEN_KEY) || '').split('.')[1];
      if (!part) return '';
      const payload: unknown = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload === 'object' && payload !== null && 'sub' in payload && typeof payload.sub === 'string' ? payload.sub : '';
    } catch { return ''; }
  },
};
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
function errorMessage(body: unknown): string {
  if (typeof body !== 'object' || body === null) return 'Сталася помилка. Спробуйте ще раз.';
  if ('error' in body && typeof body.error === 'object' && body.error !== null && 'message' in body.error && typeof body.error.message === 'string') return body.error.message;
  if ('detail' in body) {
    if (typeof body.detail === 'string') return body.detail;
    if (Array.isArray(body.detail)) return 'Перевірте дані форми: суму, дату та обов’язкові поля.';
  }
  return 'Не вдалося виконати запит. Спробуйте ще раз.';
}
async function request<T>(path: string, options: RequestInit = {}, authenticated = true): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof URLSearchParams)) headers.set('Content-Type', 'application/json');
  if (authenticated && session.token()) headers.set('Authorization', `Bearer ${session.token()}`);
  let response: Response;
  try { response = await fetch(path, { ...options, headers }); }
  catch { throw new ApiError('Немає зв’язку із сервером. Перевірте підключення та спробуйте ще раз.', 0); }
  if (response.status === 401 && authenticated) {
    session.clear();
    const next = location.pathname + location.search;
    location.assign(`/login.html?next=${encodeURIComponent(next)}`);
    throw new ApiError('Сесія завершилася. Увійдіть знову.', 401);
  }
  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(errorMessage(body), response.status);
  return body as T;
}
export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T = void>(path: string) => request<T>(path, { method: 'DELETE' }),
  register: (email: string, password: string) => request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }, false),
  login: async (email: string, password: string) => {
    const result = await request<{ access_token: string }>('/auth/login', { method: 'POST', body: new URLSearchParams({ username: email, password }) }, false);
    localStorage.setItem(TOKEN_KEY, result.access_token);
    localStorage.setItem('cobudget_email', email);
  },
};
