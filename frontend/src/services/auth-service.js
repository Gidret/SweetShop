import { apiRequest } from './api-client.js';
import { AUTH_LOGIN_URL, AUTH_REGISTER_URL } from '../config/constants.js';

export const AUTH_CHANGED_EVENT = 'sweetshop:auth-changed';
const AUTH_SYNC_STORAGE_KEY = 'sweetshop_auth_sync';

let currentUser = null;

function purgeLegacyLocalStorageAuth() {
    // Remove legacy insecure localStorage JWT/user keys if present.
    localStorage.removeItem('token');
    localStorage.removeItem('user');
}

function notifyAuthChanged(broadcast = true) {
    window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT, { detail: { user: currentUser } }));
    if (broadcast) {
        try {
            localStorage.setItem(AUTH_SYNC_STORAGE_KEY, String(Date.now()));
        } catch {
            // Ignore storage quota errors
        }
    }
}

export function getCurrentUser() {
    return currentUser;
}

export function updateStoredUser(user) {
    currentUser = user || null;
    notifyAuthChanged(true);
}

export function isAuthenticated() {
    return currentUser !== null;
}

export function hasSellerAccess(user = currentUser) {
    return Boolean(user && (user.role === 'seller' || user.role === 'admin'));
}

export function isAdminUser(user = currentUser) {
    return Boolean(user && user.role === 'admin');
}

export function redirectToLogin() {
    window.location.href = AUTH_LOGIN_URL;
}

export function redirectGuestToRegister() {
    window.location.href = AUTH_REGISTER_URL;
}

/**
 * Hydrates authoritative user state from the HttpOnly-cookie session endpoint.
 */
export async function initAuthSession() {
    purgeLegacyLocalStorageAuth();
    try {
        const data = await apiRequest('/api/auth/session');
        currentUser = data && data.authenticated ? data.user : null;
    } catch {
        currentUser = null;
    }
    notifyAuthChanged(false);
    return currentUser;
}

export async function login(credentials) {
    purgeLegacyLocalStorageAuth();
    const data = await apiRequest('/api/login', {
        method: 'POST',
        body: credentials
    });
    currentUser = data?.user || null;
    notifyAuthChanged(true);
    return currentUser;
}

export async function register(payload) {
    purgeLegacyLocalStorageAuth();
    const data = await apiRequest('/api/register', {
        method: 'POST',
        body: payload
    });
    currentUser = data?.user || null;
    notifyAuthChanged(true);
    return currentUser;
}

export async function logout() {
    purgeLegacyLocalStorageAuth();
    try {
        await apiRequest('/api/logout', { method: 'POST' });
    } catch {
        // Clear client session state even if network request fails
    }
    currentUser = null;
    notifyAuthChanged(true);
}

window.addEventListener('storage', (e) => {
    if (e.key === AUTH_SYNC_STORAGE_KEY) {
        initAuthSession();
    }
});
