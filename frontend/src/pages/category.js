import { syncHeaderAuth } from '../components/header-auth.js';
import { createPeripheralProductCard } from '../components/product-card.js';
import { CATEGORY_LABELS } from '../config/constants.js';
import { FALLBACK_PRODUCTS } from '../data/fallback-products.js';
import {
    initAuthSession,
    isAuthenticated,
    redirectToLogin
} from '../services/auth-service.js';
import { addToCart } from '../services/cart-service.js';
import {
    applyFavoriteButtonState,
    initFavoritesSync,
    isFavorite
} from '../services/favorites-service.js';
import { fetchProducts } from '../services/products-service.js';

const params = new URLSearchParams(window.location.search);
let currentCat = params.get('cat') || 'cakes';
let searchQuery = params.get('search') || '';
let sortAsc = true;
let rawProducts = [];

function parseNumberOrFallback(value, fallback) {
    if (value === '' || value === null || value === undefined) {
        return fallback;
    }
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : fallback;
}

function renderFilteredProducts() {
    const onlyDiscount = Boolean(document.getElementById('filter-discount')?.checked);
    const onlyBigWeight = Boolean(document.getElementById('filter-big-weight')?.checked);
    const only3D = Boolean(document.getElementById('filter-3d')?.checked);
    const sortNewest = Boolean(document.getElementById('sort-newest')?.checked);
    const minPrice = parseNumberOrFallback(document.getElementById('min-price')?.value, 0);
    const maxPrice = parseNumberOrFallback(document.getElementById('max-price')?.value, 999999);

    const filtered = rawProducts.filter((p) => {
        const price = Number(p.price) || 0;
        if (price < minPrice || price > maxPrice) {
            return false;
        }
        if (onlyDiscount && (!p.old_price || Number(p.old_price) <= price)) {
            return false;
        }
        if (onlyBigWeight && Number(p.weight_grams) < 1000) {
            return false;
        }
        if (only3D && !p.model_3d_url) {
            return false;
        }
        return true;
    });

    if (sortNewest) {
        filtered.sort((a, b) => Number(b.id) - Number(a.id));
    } else {
        filtered.sort((a, b) => (sortAsc ? Number(a.price) - Number(b.price) : Number(b.price) - Number(a.price)));
    }

    const grid = document.getElementById('category-products-grid');
    if (!grid) {
        return;
    }
    grid.innerHTML = '';

    if (filtered.length === 0) {
        grid.innerHTML = '<p class="body-text" style="grid-column: 1/-1;">По выбранным фильтрам десертов не найдено.</p>';
        return;
    }

    filtered.forEach((p) => {
        const card = createPeripheralProductCard(
            { ...p, category: p.category || currentCat },
            {
                showAddButton: true,
                onAddToCart: async (product, buyBtn) => {
                    if (product.isDemo) {
                        window.location.href = '/index.html#order-section';
                        return;
                    }
                    if (!isAuthenticated()) {
                        redirectToLogin();
                        return;
                    }
                    try {
                        await addToCart(product.id, 1);
                        buyBtn.textContent = '✓ В корзине';
                        setTimeout(() => {
                            buyBtn.textContent = 'В корзину';
                        }, 1200);
                    } catch {
                        buyBtn.textContent = 'Ошибка';
                        setTimeout(() => {
                            buyBtn.textContent = 'В корзину';
                        }, 1200);
                    }
                }
            }
        );
        grid.appendChild(card);
    });
}

async function fetchCategoryProducts() {
    try {
        const data = await fetchProducts({
            category: currentCat,
            search: searchQuery
        });
        rawProducts = Array.isArray(data) ? data : [];
    } catch {
        const q = searchQuery.trim().toLowerCase();
        rawProducts = FALLBACK_PRODUCTS.filter((p) => {
            if (currentCat !== 'all' && p.category !== currentCat) {
                return false;
            }
            if (!q) {
                return true;
            }
            return p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
        });
    }
    renderFilteredProducts();
}

async function bootstrapCategoryPage() {
    await initAuthSession();

    initFavoritesSync(() => {
        document.querySelectorAll('.fav-heart-btn[data-fav-id]').forEach((btn) => {
            applyFavoriteButtonState(btn, isFavorite(btn.dataset.favId));
        });
    });

    syncHeaderAuth({ redirectGuestBadgeToAuth: true });

    const catSwitcher = document.getElementById('category-switcher');
    const titleEl = document.getElementById('category-title');
    const searchInput = document.getElementById('cat-search-input');

    if (catSwitcher) {
        catSwitcher.value = CATEGORY_LABELS[currentCat] ? currentCat : 'all';
        catSwitcher.addEventListener('change', (e) => {
            currentCat = e.target.value;
            const label = CATEGORY_LABELS[currentCat] || 'Все десерты';
            if (titleEl) {
                titleEl.textContent = label;
            }
            document.title = `${label} — SweetShop 3D`;
            fetchCategoryProducts();
        });
    }
    const initialLabel = CATEGORY_LABELS[currentCat] || 'Все десерты';
    if (titleEl) {
        titleEl.textContent = initialLabel;
    }
    document.title = `${initialLabel} — SweetShop 3D`;
    if (searchInput) {
        searchInput.value = searchQuery;
    }

    ['filter-discount', 'filter-big-weight', 'filter-3d', 'sort-newest', 'min-price', 'max-price'].forEach((id) => {
        document.getElementById(id)?.addEventListener('input', renderFilteredProducts);
    });

    document.getElementById('price-sort-toggle')?.addEventListener('click', () => {
        sortAsc = !sortAsc;
        const sortArrow = document.getElementById('sort-arrow');
        if (sortArrow) {
            sortArrow.textContent = sortAsc ? '▲' : '▼';
        }
        renderFilteredProducts();
    });

    document.getElementById('cat-search-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        searchQuery = searchInput?.value.trim() || '';
        fetchCategoryProducts();
    });

    await fetchCategoryProducts();
}

bootstrapCategoryPage();
