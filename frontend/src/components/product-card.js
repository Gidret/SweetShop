import { DEFAULT_PRODUCT_IMAGE } from '../config/constants.js';
import { createFavoriteButton } from '../services/favorites-service.js';
import { formatPrice } from '../utils/format.js';
import { escapeHtml, sanitizeHexColor, sanitizeUrl } from '../utils/sanitize.js';

/**
 * Creates a showcase product card for the home page grid.
 */
export function createShowcaseProductCard(
    product,
    { isFallback = false, swatchHex = '#efd4d4', glazeHex = 0xefd4d4, canDelete = false, onPreview3D, onBuy, onDelete }
) {
    const card = document.createElement('article');
    card.className = 'product-card';

    const badgeText = isFallback ? '3D' : `ID ${Number(product.id)}`;
    const modelLabel = product.model_3d_url ? '3D-модель .GLB' : '3D-превью';
    const safeSwatch = sanitizeHexColor(swatchHex);

    card.innerHTML = `
        <div>
            <div class="card-header">
                <h3 class="card-title">${escapeHtml(product.title)}</h3>
                <div class="card-header-actions">
                    <span class="card-id">${escapeHtml(badgeText)}</span>
                </div>
            </div>
            <div class="card-swatch-bar" style="margin: 10px 0 12px;">
                <span class="card-swatch-dot" style="background-color: ${safeSwatch};"></span>
                <span class="caption">${escapeHtml(modelLabel)}</span>
            </div>
            <p class="card-desc">${escapeHtml(product.description)}</p>
        </div>
        <div>
            <div class="card-footer">
                <span class="card-price">${escapeHtml(formatPrice(product.price))}</span>
                <span class="card-weight">${Number(product.weight_grams) || 0} г</span>
            </div>
            <div class="card-actions">
                <button type="button" class="btn-buy">В корзину</button>
                <button type="button" class="button-secondary button-sm btn-preview-3d" title="Показать на 3D-витрине">3D</button>
                ${canDelete ? '<button type="button" class="btn-delete" title="Удалить десерт">Удалить</button>' : ''}
            </div>
        </div>
    `;

    const favBtn = createFavoriteButton(product);
    card.querySelector('.card-header-actions')?.appendChild(favBtn);

    card.addEventListener('click', (e) => {
        if (e.target.closest('button')) {
            return;
        }
        window.location.href = `/product.html?id=${encodeURIComponent(product.id)}`;
    });

    card.querySelector('.btn-preview-3d')?.addEventListener('click', () => {
        if (typeof onPreview3D === 'function') {
            onPreview3D(card, product, glazeHex);
        }
    });

    card.querySelector('.btn-buy')?.addEventListener('click', () => {
        if (typeof onBuy === 'function') {
            onBuy(product, isFallback);
        }
    });

    card.querySelector('.btn-delete')?.addEventListener('click', () => {
        if (typeof onDelete === 'function') {
            onDelete(product.id);
        }
    });

    return card;
}

/**
 * Creates a peripheral product card used on Category and Product pages.
 */
export function createPeripheralProductCard(product, { categoryLabel = '', showAddButton = false, onAddToCart } = {}) {
    const safeImg = sanitizeUrl(product.image_url, DEFAULT_PRODUCT_IMAGE);
    const card = document.createElement('article');
    card.className = 'periph-card';
    card.style.cursor = 'pointer';

    const hasDiscount = Number(product.old_price) > Number(product.price);
    const priceBlock = `
        <div class="periph-price-box">
            ${hasDiscount ? `<span class="periph-old-price">${escapeHtml(formatPrice(product.old_price))}</span>` : ''}
            <span class="periph-current-price">${escapeHtml(formatPrice(product.price))}</span>
        </div>
    `;

    card.innerHTML = `
        <div class="periph-card-top">
            <img src="${escapeHtml(safeImg)}" alt="${escapeHtml(product.title)}" class="periph-card-img">
        </div>
        <div class="periph-card-body">
            ${categoryLabel ? `<span class="caption">${escapeHtml(categoryLabel)}</span>` : ''}
            <h3 class="periph-card-title">${escapeHtml(product.title)}</h3>
            ${showAddButton ? `<div class="periph-card-weight">${Number(product.weight_grams) || 0} г — ${escapeHtml(product.description)}</div>` : ''}
            <div class="periph-card-bottom">
                ${priceBlock}
                ${
                    showAddButton
                        ? '<button type="button" class="periph-add-btn">В корзину</button>'
                        : `<span class="card-weight">${Number(product.weight_grams) || 0} г</span>`
                }
            </div>
        </div>
    `;

    const favBtn = createFavoriteButton(product);
    card.querySelector('.periph-card-top')?.appendChild(favBtn);

    card.addEventListener('click', (e) => {
        if (e.target.closest('button')) {
            return;
        }
        window.location.href = `/product.html?id=${encodeURIComponent(product.id)}`;
    });

    if (showAddButton && typeof onAddToCart === 'function') {
        const buyBtn = card.querySelector('.periph-add-btn');
        buyBtn?.addEventListener('click', () => onAddToCart(product, buyBtn));
    }

    return card;
}
