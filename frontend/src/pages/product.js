import { bindLogoutButton, syncHeaderAuth } from '../components/header-auth.js';
import { initMobileNav } from '../components/mobile-nav.js';
import { createPeripheralProductCard } from '../components/product-card.js';
import { CATEGORY_LABELS, DEFAULT_PRODUCT_IMAGE } from '../config/constants.js';
import { buildProductDetails, FALLBACK_PRODUCTS } from '../data/fallback-products.js';
import {
    initAuthSession,
    isAuthenticated,
    redirectToLogin
} from '../services/auth-service.js';
import { addToCart } from '../services/cart-service.js';
import {
    applyFavoriteButtonState,
    createFavoriteButton,
    initFavoritesSync,
    isFavorite
} from '../services/favorites-service.js';
import { fetchProducts } from '../services/products-service.js';
import { formatPrice } from '../utils/format.js';
import { escapeHtml, sanitizeUrl } from '../utils/sanitize.js';

let gallerySlides = [];
let activeSlideIndex = 0;
let quantity = 1;

function renderGallery(slides, productTitle) {
    gallerySlides = Array.isArray(slides) && slides.length > 0 ? slides : [DEFAULT_PRODUCT_IMAGE];
    activeSlideIndex = 0;

    const imgEl = document.getElementById('gallery-main-img');
    const indicatorsEl = document.getElementById('gallery-indicators');
    if (!imgEl || !indicatorsEl) {
        return;
    }

    const updateSlide = (idx) => {
        if (gallerySlides.length === 0) {
            return;
        }
        activeSlideIndex = (idx + gallerySlides.length) % gallerySlides.length;
        imgEl.src = sanitizeUrl(gallerySlides[activeSlideIndex], DEFAULT_PRODUCT_IMAGE);
        imgEl.alt = `${productTitle} — фото ${activeSlideIndex + 1}`;
        indicatorsEl.querySelectorAll('.gallery-indicator-dot').forEach((dot, i) => {
            dot.classList.toggle('is-active', i === activeSlideIndex);
            dot.setAttribute('aria-selected', i === activeSlideIndex ? 'true' : 'false');
        });
    };

    indicatorsEl.innerHTML = '';
    gallerySlides.forEach((src, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `gallery-indicator-dot${i === 0 ? ' is-active' : ''}`;
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', `Фото ${i + 1}`);
        dot.innerHTML = `<img src="${escapeHtml(sanitizeUrl(src, DEFAULT_PRODUCT_IMAGE))}" alt="" class="gallery-thumb-img">`;
        dot.addEventListener('click', () => updateSlide(i));
        indicatorsEl.appendChild(dot);
    });

    const prevBtn = document.getElementById('gallery-prev');
    const nextBtn = document.getElementById('gallery-next');
    prevBtn?.addEventListener('click', () => updateSlide(activeSlideIndex - 1));
    nextBtn?.addEventListener('click', () => updateSlide(activeSlideIndex + 1));

    updateSlide(0);
}

function initQuantityStepper() {
    const qtyValueEl = document.getElementById('qty-value');
    document.getElementById('qty-minus')?.addEventListener('click', () => {
        if (quantity > 1) {
            quantity--;
            if (qtyValueEl) {
                qtyValueEl.textContent = String(quantity);
            }
        }
    });
    document.getElementById('qty-plus')?.addEventListener('click', () => {
        if (quantity < 20) {
            quantity++;
            if (qtyValueEl) {
                qtyValueEl.textContent = String(quantity);
            }
        }
    });
}

function initProductTabs() {
    const tabButtons = document.querySelectorAll('.product-tabs-bar .pricing-tab');
    const tabPanels = {
        description: document.getElementById('panel-description'),
        reviews: document.getElementById('panel-reviews'),
        composition: document.getElementById('panel-composition')
    };

    tabButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.tab;
            tabButtons.forEach((b) => {
                const selected = b === btn;
                b.classList.toggle('is-selected', selected);
                b.setAttribute('aria-selected', selected ? 'true' : 'false');
            });
            Object.entries(tabPanels).forEach(([key, panel]) => {
                if (!panel) {
                    return;
                }
                const active = key === target;
                panel.classList.toggle('hidden', !active);
                panel.classList.toggle('is-active', active);
            });
        });
    });
}

async function addProductToCart(product, count) {
    const feedback = document.getElementById('cart-feedback');
    if (product.isDemo) {
        if (feedback) {
            feedback.textContent = `Выбран демо-десерт (${count} шт.). Оформите заказ через индивидуальную заявку на главной странице.`;
            feedback.classList.remove('hidden');
        }
        return;
    }

    if (!isAuthenticated()) {
        redirectToLogin();
        return;
    }

    const btn = document.getElementById('add-to-cart-btn');
    if (!btn) {
        return;
    }
    btn.disabled = true;
    btn.textContent = 'Добавляем...';

    try {
        await addToCart(product.id, count);
        if (feedback) {
            feedback.textContent = `Добавлено в корзину: ${product.title} (${count} шт.)`;
            feedback.classList.remove('hidden');
        }
        btn.textContent = '✓ В корзине';
        setTimeout(() => {
            btn.textContent = 'Добавить в корзину';
            btn.disabled = false;
        }, 1400);
    } catch {
        if (feedback) {
            feedback.textContent = 'Не удалось добавить товар в корзину. Проверьте подключение к серверу.';
            feedback.classList.remove('hidden');
        }
        btn.textContent = 'Добавить в корзину';
        btn.disabled = false;
    }
}

function renderSimilarProducts(allProducts, currentProduct) {
    const grid = document.getElementById('similar-products-grid');
    if (!grid) {
        return;
    }
    grid.innerHTML = '';

    const others = allProducts.filter((p) => Number(p.id) !== Number(currentProduct.id));
    const sameCategory = others.filter((p) => (p.category || 'cakes') === currentProduct.category);
    const differentCategory = others.filter((p) => (p.category || 'cakes') !== currentProduct.category);
    const similar = [...sameCategory, ...differentCategory].slice(0, 4);

    if (similar.length < 4) {
        const usedIds = new Set([Number(currentProduct.id), ...similar.map((p) => Number(p.id))]);
        for (const fb of FALLBACK_PRODUCTS) {
            if (!usedIds.has(Number(fb.id))) {
                similar.push(fb);
                usedIds.add(Number(fb.id));
            }
            if (similar.length === 4) {
                break;
            }
        }
    }

    similar.forEach((p) => {
        const card = createPeripheralProductCard(p, {
            categoryLabel: CATEGORY_LABELS[p.category] || 'Десерты',
            showAddButton: false
        });
        grid.appendChild(card);
    });
}

async function loadProductPage() {
    const params = new URLSearchParams(window.location.search);
    const requestedId = Number(params.get('id'));

    let allProducts = [];
    try {
        const apiProducts = await fetchProducts();
        allProducts = Array.isArray(apiProducts) && apiProducts.length > 0 ? apiProducts : FALLBACK_PRODUCTS;
    } catch {
        allProducts = FALLBACK_PRODUCTS;
    }

    let found = allProducts.find((p) => Number(p.id) === requestedId);
    if (!found) {
        found = FALLBACK_PRODUCTS.find((p) => Number(p.id) === requestedId) || allProducts[0] || FALLBACK_PRODUCTS[0];
    }

    const details = buildProductDetails(found);
    const categoryLabel = CATEGORY_LABELS[details.category] || 'Торты';

    document.title = `${details.title} — SweetShop 3D`;
    const crumbCat = document.getElementById('crumb-category');
    if (crumbCat) {
        crumbCat.textContent = categoryLabel;
        crumbCat.href = `/category.html?cat=${encodeURIComponent(details.category)}`;
    }
    const crumbTitle = document.getElementById('crumb-title');
    if (crumbTitle) {
        crumbTitle.textContent = details.title;
    }

    document.getElementById('product-category-eyebrow').textContent = categoryLabel;
    document.getElementById('product-title').textContent = details.title;
    document.getElementById('product-price').textContent = formatPrice(details.price);

    const oldPriceEl = document.getElementById('product-old-price');
    if (oldPriceEl) {
        if (Number(details.old_price) > Number(details.price)) {
            oldPriceEl.textContent = formatPrice(details.old_price);
            oldPriceEl.classList.remove('hidden');
        } else {
            oldPriceEl.classList.add('hidden');
        }
    }

    document.getElementById('product-short-desc').textContent = details.description;
    document.getElementById('spec-weight').textContent = `${Number(details.weight_grams) || 0} г`;
    document.getElementById('spec-servings').textContent = details.servings;
    document.getElementById('spec-manufacturer').textContent = details.manufacturer;
    document.getElementById('spec-sku').textContent = details.sku;

    renderGallery(details.gallery, details.title);

    const favSlot = document.getElementById('product-fav-slot');
    if (favSlot) {
        favSlot.innerHTML = '';
        favSlot.appendChild(createFavoriteButton(details));
    }

    const addCartBtn = document.getElementById('add-to-cart-btn');
    addCartBtn?.addEventListener('click', () => addProductToCart(details, quantity));

    document.getElementById('tab-full-description').textContent = details.description;
    document.getElementById('kbzhu-protein').textContent = details.nutrition.protein;
    document.getElementById('kbzhu-fat').textContent = details.nutrition.fat;
    document.getElementById('kbzhu-carbs').textContent = details.nutrition.carbs;
    document.getElementById('kbzhu-kcal').textContent = details.nutrition.kcal;

    document.getElementById('tab-reviews-btn').textContent = `Отзывы (${details.reviews.length})`;
    const reviewsList = document.getElementById('product-reviews-list');
    if (reviewsList) {
        reviewsList.innerHTML = '';
        details.reviews.forEach((rev) => {
            const card = document.createElement('article');
            card.className = 'review-card';
            card.innerHTML = `
                <p class="body-text">«${escapeHtml(rev.text)}»</p>
                <div class="review-meta">
                    <div>
                        <div class="body-sm" style="font-weight: 540;">${escapeHtml(rev.author)}</div>
                        <div class="caption">${escapeHtml(rev.date)}</div>
                    </div>
                    <span class="caption">${Number(rev.rating) || 5}.0 ★</span>
                </div>
            `;
            reviewsList.appendChild(card);
        });
    }

    const compList = document.getElementById('product-composition-list');
    if (compList) {
        compList.innerHTML = '';
        details.composition.forEach((line) => {
            const li = document.createElement('li');
            li.className = 'body-sm';
            li.textContent = line;
            compList.appendChild(li);
        });
    }

    renderSimilarProducts(allProducts, details);
}

async function bootstrapProductPage() {
    await initAuthSession();

    initMobileNav();
    initQuantityStepper();
    initProductTabs();

    initFavoritesSync(() => {
        syncHeaderAuth({ redirectGuestBadgeToAuth: true });
        document.querySelectorAll('.fav-heart-btn[data-fav-id]').forEach((btn) => {
            applyFavoriteButtonState(btn, isFavorite(btn.dataset.favId));
        });
    });

    bindLogoutButton(() => {
        syncHeaderAuth({ redirectGuestBadgeToAuth: true });
    });

    syncHeaderAuth({ redirectGuestBadgeToAuth: true });
    await loadProductPage();
}

bootstrapProductPage();
