const CSRF_COOKIE_NAME = 'csrf_token';
const CSRF_HEADER_NAME = 'X-CSRF-Token';
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export class ApiError extends Error {
    constructor(message, status = 0) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

function getCookie(name) {
    const prefix = `${name}=`;
    const parts = document.cookie ? document.cookie.split('; ') : [];
    for (const part of parts) {
        if (part.startsWith(prefix)) {
            return decodeURIComponent(part.slice(prefix.length));
        }
    }
    return '';
}

async function ensureCSRFToken() {
    let token = getCookie(CSRF_COOKIE_NAME);
    if (token) {
        return token;
    }

    const res = await fetch('/api/csrf-token', {
        method: 'GET',
        credentials: 'include'
    });
    if (res.ok) {
        const payload = await res.json().catch(() => null);
        token = getCookie(CSRF_COOKIE_NAME) || (payload && payload.csrf_token) || '';
    }
    return token;
}

export async function apiRequest(url, options = {}) {
    const { headers = {}, body, method = 'GET', ...rest } = options;
    const upperMethod = method.toUpperCase();
    const requestHeaders = { ...headers };

    if (MUTATING_METHODS.has(upperMethod)) {
        const csrfToken = await ensureCSRFToken();
        if (csrfToken) {
            requestHeaders[CSRF_HEADER_NAME] = csrfToken;
        }
    }

    let requestBody = body;
    if (body !== undefined && !(body instanceof FormData) && typeof body !== 'string') {
        requestHeaders['Content-Type'] = 'application/json';
        requestBody = JSON.stringify(body);
    }

    const response = await fetch(url, {
        ...rest,
        method: upperMethod,
        headers: requestHeaders,
        body: requestBody,
        credentials: 'include'
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json().catch(() => null) : null;

    if (!response.ok) {
        const message = (data && data.error) || `Ошибка запроса (HTTP ${response.status})`;
        throw new ApiError(message, response.status);
    }

    return data;
}
