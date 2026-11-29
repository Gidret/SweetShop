import {
    AUTH_CHANGED_EVENT,
    getCurrentUser,
    isAuthenticated,
    redirectGuestToRegister
} from './auth-service.js';
import { sanitizeUrl } from '../utils/sanitize.js';

const CHANGE_EVENT = 'sweetshop:favorites-changed';

function getUserStorageKey(user = getCurrentUser()) {
    if (!user) {
        return null;
    }
    const identity = user.id ?? user.email ?? user.login;
    return `favorites_${identity}`;
}

function normalizeProduct(product) {
    return {
        id: Number(product.id),
        category: product.category || 'cakes',
        title: product.title || 'Авторский десерт',
        description: product.description || '',
        price: Number(product.price) || 0,
        old_price: Number(product.old_price) || 0,
        weight_grams: Number(product.weight_grams) || 0,
        image_url: sanitizeUrl(product.image_url, ''),
        model_3d_url: sanitizeUrl(product.model_3d_url, ''),
        isDemo: Boolean(product.isDemo)
    };
}

export function getFavorites() {
    const key = getUserStorageKey();
    if (!key) {
        return [];
    }
    try {
        const raw = localStorage.getItem(key);
        if (!raw) {
            return [];
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            return [];
        }
        return parsed.filter((item) => item && item.id !== undefined && item.id !== null);
    } catch {
        return [];
    }
}

function saveFavorites(items) {
    const key = getUserStorageKey();
    if (!key) {
        return;
    }
    localStorage.setItem(key, JSON.stringify(items));
    emitFavoritesChanged(items);
}

export function emitFavoritesChanged(items = getFavorites()) {
    syncFavoriteNavBadges();
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { items } }));
}

export function getFavoritesCount() {
    if (!isAuthenticated()) {
        return 0;
    }
    return getFavorites().length;
}

export function isFavorite(productId) {
    if (!isAuthenticated()) {
        return false;
    }
    const id = Number(productId);
    return getFavorites().some((item) => Number(item.id) === id);
}

export function toggleFavorite(product) {
    if (!isAuthenticated()) {
        redirectGuestToRegister();
        return false;
    }

    const items = getFavorites();
    const id = Number(product.id);
    const index = items.findIndex((item) => Number(item.id) === id);
    let added = false;

    if (index >= 0) {
        items.splice(index, 1);
    } else {
        items.unshift(normalizeProduct(product));
        added = true;
    }

    saveFavorites(items);
    return added;
}

export function removeFavorite(productId) {
    if (!isAuthenticated()) {
        return [];
    }
    const id = Number(productId);
    const next = getFavorites().filter((item) => Number(item.id) !== id);
    saveFavorites(next);
    return next;
}

export function clearFavorites() {
    if (!isAuthenticated()) {
        return;
    }
    saveFavorites([]);
}

export function resetFavoritesUI() {
    syncFavoriteNavBadges();
    document.querySelectorAll('.fav-heart-btn[data-fav-id]').forEach((btn) => {
        applyFavoriteButtonState(btn, false);
    });
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { items: [] } }));
}

export function syncFavoriteNavBadges() {
    const count = getFavoritesCount();
    document.querySelectorAll('[data-favorites-count]').forEach((el) => {
        el.textContent = String(count);
    });
    document.querySelectorAll('.nav-favorites-link').forEach((link) => {
        link.classList.toggle('has-items', count > 0);
    });
}

export function applyFavoriteButtonState(button, active) {
    const authed = isAuthenticated();
    const isActive = Boolean(active) && authed;
    button.classList.toggle('is-favorited', isActive);
    button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    button.setAttribute(
        'title',
        authed
            ? isActive
                ? 'Убрать из избранного'
                : 'Добавить в избранное'
            : 'Зарегистрируйтесь, чтобы сохранять в избранное'
    );
    button.setAttribute(
        'aria-label',
        authed
            ? isActive
                ? 'Убрать из избранного'
                : 'Добавить в избранное'
            : 'Войдите или зарегистрируйтесь для добавления в избранное'
    );

    const iconEl = button.querySelector('.fav-icon-glyph');
    if (iconEl) {
        iconEl.textContent = isActive ? '♥' : '♡';
    } else {
        button.textContent = isActive ? '♥' : '♡';
    }
}

export function createFavoriteButton(product, onChange) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'button-icon-circular fav-heart-btn';
    btn.dataset.favId = String(product.id);

    const glyph = document.createElement('span');
    glyph.className = 'fav-icon-glyph';
    glyph.setAttribute('aria-hidden', 'true');
    glyph.textContent = '♡';
    btn.appendChild(glyph);

    applyFavoriteButtonState(btn, isFavorite(product.id));

    btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!isAuthenticated()) {
            redirectGuestToRegister();
            return;
        }

        const active = toggleFavorite(product);
        applyFavoriteButtonState(btn, active);
        if (typeof onChange === 'function') {
            onChange(active, product);
        }
    });

    return btn;
}

export function initFavoritesSync(onExternalUpdate) {
    syncFavoriteNavBadges();

    document.querySelectorAll('a[href="/favorites.html"], a[href="./favorites.html"]').forEach((link) => {
        link.addEventListener('click', (e) => {
            if (!isAuthenticated()) {
                e.preventDefault();
                redirectGuestToRegister();
            }
        });
    });

    const notify = () => {
        syncFavoriteNavBadges();
        if (typeof onExternalUpdate === 'function') {
            onExternalUpdate(getFavorites());
        }
    };

    window.addEventListener(AUTH_CHANGED_EVENT, notify);
    window.addEventListener(CHANGE_EVENT, notify);
    window.addEventListener('storage', (e) => {
        const userKey = getUserStorageKey();
        if (userKey && e.key === userKey) {
            notify();
        }
    });
}
