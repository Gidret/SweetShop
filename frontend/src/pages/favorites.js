import { syncHeaderAuth } from '../components/header-auth.js';
import { initMobileNav } from '../components/mobile-nav.js';
import { CATEGORY_LABELS } from '../config/constants.js';
import {
    initAuthSession,
    isAuthenticated,
    redirectGuestToRegister,
    redirectToLogin
} from '../services/auth-service.js';
import { addToCart } from '../services/cart-service.js';
import {
    clearFavorites,
    getFavorites,
    initFavoritesSync,
    removeFavorite
} from '../services/favorites-service.js';
import { formatPrice } from '../utils/format.js';
import { escapeHtml, sanitizeUrl } from '../utils/sanitize.js';

let activeCategory = 'all';
let searchQuery = '';

const searchInput = document.getElementById('favorites-search');
const tabsContainer = document.getElementById('favorites-category-tabs');
const gridEl = document.getElementById('favorites-grid');
const emptyEl = document.getElementById('favorites-empty');
const toolbarEl = document.getElementById('favorites-toolbar');
const summaryEl = document.getElementById('favorites-summary');
const clearBtn = document.getElementById('clear-favorites-btn');
const resetFiltersBtn = document.getElementById('reset-filters-btn');
const emptyHomeLink = document.getElementById('empty-home-link');
const emptyTitle = document.getElementById('empty-state-title');
const emptyDesc = document.getElementById('empty-state-desc');

function renderCategoryTabs(items) {
    if (!tabsContainer) {
        return;
    }

    const counts = items.reduce((acc, item) => {
        const cat = item.category || 'cakes';
        acc[cat] = (acc[cat] || 0) + 1;
        return acc;
    }, {});

    if (activeCategory !== 'all' && !counts[activeCategory]) {
        activeCategory = 'all';
    }

    const keys = ['all', ...Object.keys(CATEGORY_LABELS).filter((k) => k !== 'all' && counts[k])];
    tabsContainer.innerHTML = '';

    keys.forEach((catKey) => {
        const count = catKey === 'all' ? items.length : counts[catKey];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pricing-tab${activeCategory === catKey ? ' is-selected' : ''}`;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', activeCategory === catKey ? 'true' : 'false');
        btn.textContent = `${CATEGORY_LABELS[catKey] || catKey} (${count})`;
        btn.addEventListener('click', () => {
            activeCategory = catKey;
            renderFavoritesPage();
        });
        tabsContainer.appendChild(btn);
    });
}

async function handleOrderOrCart(item, button) {
    if (item.isDemo) {
        window.location.href = '/index.html#order-section';
        return;
    }
    if (!isAuthenticated()) {
        redirectToLogin();
        return;
    }

    try {
        await addToCart(item.id, 1);
        button.textContent = '✓ В корзине';
        setTimeout(() => {
            button.textContent = 'В корзину';
        }, 1400);
    } catch {
        window.location.href = '/index.html#order-section';
    }
}

function renderFavoritesPage() {
    if (!gridEl || !emptyEl || !toolbarEl || !summaryEl || !clearBtn || !resetFiltersBtn || !emptyHomeLink || !emptyTitle || !emptyDesc) {
        return;
    }

    const allFavorites = getFavorites();
    clearBtn.classList.toggle('hidden', allFavorites.length === 0);

    if (allFavorites.length === 0) {
        toolbarEl.classList.add('hidden');
        gridEl.innerHTML = '';
        gridEl.classList.add('hidden');
        emptyEl.classList.remove('hidden');
        emptyTitle.textContent = 'В избранном пока пусто';
        emptyDesc.textContent =
            'Отмечайте понравившиеся торты и пирожные кнопкой сердца на витрине или в категориях — они появятся здесь и сохранятся после перезагрузки.';
        resetFiltersBtn.classList.add('hidden');
        emptyHomeLink.classList.remove('hidden');
        return;
    }

    toolbarEl.classList.remove('hidden');
    renderCategoryTabs(allFavorites);

    const q = searchQuery.trim().toLowerCase();
    const filtered = allFavorites.filter((item) => {
        const cat = item.category || 'cakes';
        if (activeCategory !== 'all' && cat !== activeCategory) {
            return false;
        }
        if (q) {
            const title = (item.title || '').toLowerCase();
            const desc = (item.description || '').toLowerCase();
            return title.includes(q) || desc.includes(q);
        }
        return true;
    });

    summaryEl.textContent = `Показано: ${filtered.length} из ${allFavorites.length}`;
    gridEl.innerHTML = '';

    if (filtered.length === 0) {
        gridEl.classList.add('hidden');
        emptyEl.classList.remove('hidden');
        emptyTitle.textContent = 'По вашему запросу ничего не найдено';
        emptyDesc.textContent =
            'Попробуйте изменить строку поиска или сбросить фильтр категории, чтобы увидеть сохранённые десерты.';
        resetFiltersBtn.classList.remove('hidden');
        emptyHomeLink.classList.add('hidden');
        return;
    }

    emptyEl.classList.add('hidden');
    gridEl.classList.remove('hidden');

    filtered.forEach((item) => {
        const categoryLabel = CATEGORY_LABELS[item.category] || 'Десерты';
        const safeImg = sanitizeUrl(item.image_url, '');
        const hasDiscount = Number(item.old_price) > Number(item.price);

        const card = document.createElement('article');
        card.className = 'product-card';

        card.innerHTML = `
            <div>
                <div class="card-header">
                    <span class="caption">${escapeHtml(categoryLabel)}</span>
                    <button
                        type="button"
                        class="button-icon-circular fav-heart-btn is-favorited"
                        title="Убрать из избранного"
                        aria-label="Убрать ${escapeHtml(item.title)} из избранного"
                    >
                        <span class="fav-icon-glyph" aria-hidden="true">♥</span>
                    </button>
                </div>
                ${
                    safeImg
                        ? `<img src="${escapeHtml(safeImg)}" alt="${escapeHtml(item.title)}" class="favorite-card-thumb" style="margin: 12px 0;">`
                        : ''
                }
                <h2 class="card-title" style="margin-top: 8px;">${escapeHtml(item.title)}</h2>
                <p class="card-desc" style="margin-top: 8px;">${escapeHtml(item.description || 'Авторский десерт ручной работы')}</p>
            </div>
            <div>
                <div class="card-footer">
                    <div>
                        ${hasDiscount ? `<span class="periph-old-price" style="margin-right: 8px;">${escapeHtml(formatPrice(item.old_price))}</span>` : ''}
                        <span class="card-price">${escapeHtml(formatPrice(item.price))}</span>
                    </div>
                    <span class="card-weight">${item.weight_grams ? `${Number(item.weight_grams)} г` : 'Порционный'}</span>
                </div>
                <div class="card-actions">
                    <button type="button" class="btn-buy">В корзину</button>
                    <button type="button" class="btn-delete">Удалить</button>
                </div>
            </div>
        `;

        const removeHandler = () => {
            removeFavorite(item.id);
            renderFavoritesPage();
        };

        card.querySelector('.fav-heart-btn')?.addEventListener('click', removeHandler);
        card.querySelector('.btn-delete')?.addEventListener('click', removeHandler);

        const buyBtn = card.querySelector('.btn-buy');
        buyBtn?.addEventListener('click', () => handleOrderOrCart(item, buyBtn));

        card.addEventListener('click', (e) => {
            if (e.target.closest('button')) {
                return;
            }
            window.location.href = `/product.html?id=${encodeURIComponent(item.id)}`;
        });

        gridEl.appendChild(card);
    });
}

async function bootstrapFavoritesPage() {
    await initAuthSession();
    if (!isAuthenticated()) {
        redirectGuestToRegister();
        return;
    }

    syncHeaderAuth({ redirectGuestBadgeToAuth: true });
    initMobileNav();

    searchInput?.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderFavoritesPage();
    });

    resetFiltersBtn?.addEventListener('click', () => {
        activeCategory = 'all';
        searchQuery = '';
        if (searchInput) {
            searchInput.value = '';
        }
        renderFavoritesPage();
    });

    clearBtn?.addEventListener('click', () => {
        clearFavorites();
        activeCategory = 'all';
        searchQuery = '';
        if (searchInput) {
            searchInput.value = '';
        }
        renderFavoritesPage();
    });

    initFavoritesSync(() => {
        renderFavoritesPage();
    });

    renderFavoritesPage();
}

bootstrapFavoritesPage();
