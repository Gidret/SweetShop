import { createCartPanel } from '../components/cart-panel.js';
import { initCustomOrderForm } from '../components/custom-order-form.js';
import { initDotNavigation } from '../components/dot-navigation.js';
import { initFillingsTabs } from '../components/fillings-tabs.js';
import { bindLogoutButton, syncHeaderAuth } from '../components/header-auth.js';
import { initMobileNav, initScrollReveal } from '../components/mobile-nav.js';
import { createShowcaseProductCard } from '../components/product-card.js';
import { initSellerProductForm } from '../components/seller-product-form.js';
import {
    initHeroCake3D,
    loadProduct3DModel,
    setCakePreset
} from '../components/three/hero-cake-3d.js';
import { GLAZE_COLORS, SWATCH_HEXES } from '../config/constants.js';
import { FALLBACK_PRODUCTS } from '../data/fallback-products.js';
import {
    getCurrentUser,
    hasSellerAccess,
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
import { deleteProduct, fetchProducts } from '../services/products-service.js';

const cartPanel = createCartPanel();

function syncHomeRoleUI() {
    const user = syncHeaderAuth({ showRoleInBadge: true, redirectGuestBadgeToAuth: false });
    const sellerPanel = document.getElementById('seller-panel');
    if (sellerPanel) {
        sellerPanel.classList.toggle('hidden', !hasSellerAccess(user));
    }
}

function selectPresetButton(presetKey) {
    document.querySelectorAll('#hero-preset-bar .preset-pill').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.preset === presetKey);
    });
}

function renderProducts(products, isFallback = false) {
    const grid = document.getElementById('products-grid');
    if (!grid) {
        return;
    }
    grid.innerHTML = '';

    if (!Array.isArray(products) || products.length === 0) {
        grid.innerHTML = '<p class="body-text">На витрине пока нет десертов.</p>';
        return;
    }

    const currentUser = getCurrentUser();
    products.forEach((product, index) => {
        const canDelete = !isFallback
            && currentUser
            && (currentUser.role === 'admin' || Number(currentUser.id) === Number(product.user_id));

        const card = createShowcaseProductCard(product, {
            isFallback,
            swatchHex: SWATCH_HEXES[index % SWATCH_HEXES.length],
            glazeHex: GLAZE_COLORS[index % GLAZE_COLORS.length],
            canDelete,
            onPreview3D: (selectedCard, p, glazeHex) => {
                grid.querySelectorAll('.product-card').forEach((c) => c.classList.remove('is-selected'));
                selectedCard.classList.add('is-selected');

                const descEl = document.getElementById('selected-desc');
                if (descEl) {
                    descEl.textContent = p.description;
                }
                loadProduct3DModel(p.model_3d_url, glazeHex);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            },
            onBuy: async (p, fallbackItem) => {
                if (fallbackItem) {
                    document.getElementById('order-section')?.scrollIntoView({ behavior: 'smooth' });
                    return;
                }
                if (!isAuthenticated()) {
                    redirectToLogin();
                    return;
                }
                try {
                    await addToCart(p.id, 1);
                    await cartPanel.loadCart();
                } catch {
                    // Handled gracefully without breaking UI
                }
            },
            onDelete: async (productId) => {
                try {
                    await deleteProduct(productId);
                    await loadProducts();
                } catch {
                    // Keep showcase unchanged on failure
                }
            }
        });

        grid.appendChild(card);
    });
}

async function loadProducts() {
    try {
        const products = await fetchProducts();
        renderProducts(products, false);
    } catch {
        renderProducts(FALLBACK_PRODUCTS, true);
    }
}

async function bootstrapHomePage() {
    await initAuthSession();

    initDotNavigation();
    initMobileNav();
    initScrollReveal();
    initHeroCake3D('canvas-container');

    document.querySelectorAll('#hero-preset-bar .preset-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
            selectPresetButton(btn.dataset.preset);
            setCakePreset(btn.dataset.preset);
        });
    });

    initFillingsTabs((presetKey) => {
        setCakePreset(presetKey);
        selectPresetButton(presetKey);
    });
    initCustomOrderForm();

    initFavoritesSync(() => {
        document.querySelectorAll('.fav-heart-btn[data-fav-id]').forEach((btn) => {
            applyFavoriteButtonState(btn, isFavorite(btn.dataset.favId));
        });
    });

    cartPanel.init();
    initSellerProductForm(loadProducts);

    bindLogoutButton(async () => {
        syncHomeRoleUI();
        await Promise.all([loadProducts(), cartPanel.loadCart()]);
    });

    syncHomeRoleUI();
    await Promise.all([loadProducts(), cartPanel.loadCart(), cartPanel.loadPurchases()]);
}

bootstrapHomePage();
