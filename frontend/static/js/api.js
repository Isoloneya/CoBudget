const TOKEN_KEY = 'cobudget_token';
export const session = {
    token: () => localStorage.getItem(TOKEN_KEY),
    clear: () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('cobudget_email'); },
    email: () => localStorage.getItem('cobudget_email') || 'Мій профіль',
    userId: () => {
        try {
            const part = (localStorage.getItem(TOKEN_KEY) || '').split('.')[1];
            if (!part)
                return '';
            const payload = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
            return typeof payload === 'object' && payload !== null && 'sub' in payload && typeof payload.sub === 'string' ? payload.sub : '';
        }
        catch {
            return '';
        }
    },
};
export class ApiError extends Error {
    status;
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}
function errorMessage(body) {
    if (typeof body !== 'object' || body === null)
        return 'Сталася помилка. Спробуйте ще раз.';
    if ('error' in body && typeof body.error === 'object' && body.error !== null && 'message' in body.error && typeof body.error.message === 'string')
        return body.error.message;
    if ('detail' in body) {
        if (typeof body.detail === 'string')
            return body.detail;
        if (Array.isArray(body.detail))
            return 'Перевірте дані форми: суму, дату та обов’язкові поля.';
    }
    return 'Не вдалося виконати запит. Спробуйте ще раз.';
}
async function request(path, options = {}, authenticated = true) {
    const headers = new Headers(options.headers);
    if (options.body && !(options.body instanceof URLSearchParams))
        headers.set('Content-Type', 'application/json');
    if (authenticated && session.token())
        headers.set('Authorization', `Bearer ${session.token()}`);
    let response;
    try {
        response = await fetch(path, { ...options, headers });
    }
    catch {
        throw new ApiError('Немає зв’язку із сервером. Перевірте підключення та спробуйте ще раз.', 0);
    }
    if (response.status === 401 && authenticated) {
        session.clear();
        const next = location.pathname + location.search;
        location.assign(`/login.html?next=${encodeURIComponent(next)}`);
        throw new ApiError('Сесія завершилася. Увійдіть знову.', 401);
    }
    if (response.status === 204)
        return undefined;
    const body = await response.json().catch(() => null);
    if (!response.ok)
        throw new ApiError(errorMessage(body), response.status);
    return body;
}
export const api = {
    get: (path, signal) => request(path, { signal }),
    post: (path, body) => request(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
    patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: (path) => request(path, { method: 'DELETE' }),
    register: (email, password) => request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }, false),
    login: async (email, password) => {
        const result = await request('/auth/login', { method: 'POST', body: new URLSearchParams({ username: email, password }) }, false);
        localStorage.setItem(TOKEN_KEY, result.access_token);
        localStorage.setItem('cobudget_email', email);
    },
};
