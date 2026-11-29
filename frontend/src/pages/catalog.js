import { syncHeaderAuth } from '../components/header-auth.js';
import { CATALOG_CATEGORIES } from '../config/constants.js';
import { initAuthSession } from '../services/auth-service.js';
import { initFavoritesSync } from '../services/favorites-service.js';
import { escapeHtml, sanitizeUrl } from '../utils/sanitize.js';

function renderCategoryTiles() {
    const grid = document.getElementById('categories-grid');
    if (!grid) {
        return;
    }

    grid.innerHTML = '';
    CATALOG_CATEGORIES.forEach((cat) => {
        const tile = document.createElement('a');
        tile.href = `/category.html?cat=${encodeURIComponent(cat.slug)}`;
        tile.className = 'category-tile';
        tile.innerHTML = `
            <span class="category-tile-title">${escapeHtml(cat.title)}</span>
            <img src="${escapeHtml(sanitizeUrl(cat.img))}" alt="${escapeHtml(cat.title)}" class="category-tile-img">
        `;
        grid.appendChild(tile);
    });
}

async function bootstrapCatalogPage() {
    await initAuthSession();
    initFavoritesSync();
    syncHeaderAuth({ redirectGuestBadgeToAuth: true });
    renderCategoryTiles();

    document.getElementById('global-search-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = document.getElementById('global-search-input')?.value.trim() || '';
        window.location.href = `/category.html?cat=all&search=${encodeURIComponent(q)}`;
    });
}

bootstrapCatalogPage();
