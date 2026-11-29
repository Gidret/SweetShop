import {
    AUTH_LOGIN_URL,
    ROLE_LABELS
} from '../config/constants.js';
import { getCurrentUser, logout } from '../services/auth-service.js';
import { resetFavoritesUI } from '../services/favorites-service.js';

/**
 * Synchronizes top-nav user badge, auth links, and logout button across pages.
 */
export function syncHeaderAuth({ showRoleInBadge = false, redirectGuestBadgeToAuth = true } = {}) {
    const user = getCurrentUser();
    const badge = document.getElementById('user-badge');
    const openAuthLink = document.getElementById('open-auth-link');
    const mobileAuthLink = document.getElementById('mobile-auth-link');
    const logoutBtn = document.getElementById('logout-btn');
    const cartCountEl = document.getElementById('cart-count');

    if (!user) {
        if (badge) {
            badge.textContent = openAuthLink ? 'Гость' : 'Войти';
            badge.href = redirectGuestBadgeToAuth ? AUTH_LOGIN_URL : '/profile.html';
        }
        openAuthLink?.classList.remove('hidden');
        mobileAuthLink?.classList.remove('hidden');
        logoutBtn?.classList.add('hidden');
        if (cartCountEl) {
            cartCountEl.textContent = '0';
        }
        return null;
    }

    if (badge) {
        badge.textContent = showRoleInBadge
            ? `${user.login} (${ROLE_LABELS[user.role] || user.role})`
            : user.login;
        badge.href = '/profile.html';
    }
    openAuthLink?.classList.add('hidden');
    mobileAuthLink?.classList.add('hidden');
    logoutBtn?.classList.remove('hidden');
    return user;
}

/**
 * Binds click handler on #logout-btn.
 */
export function bindLogoutButton(onAfterLogout) {
    const logoutBtn = document.getElementById('logout-btn');
    if (!logoutBtn) {
        return;
    }

    logoutBtn.addEventListener('click', async () => {
        await logout();
        resetFavoritesUI();
        if (typeof onAfterLogout === 'function') {
            await onAfterLogout();
        }
    });
}
