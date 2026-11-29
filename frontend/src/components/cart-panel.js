import { isAuthenticated } from '../services/auth-service.js';
import {
    checkoutCart,
    fetchCart,
    fetchPurchases,
    removeCartItem
} from '../services/cart-service.js';
import { formatDateTimeParts, formatPrice } from '../utils/format.js';
import { escapeHtml } from '../utils/sanitize.js';

/**
 * Manages the cart drawer/panel and user's order history on the home page.
 */
export function createCartPanel() {
    const cartPanel = document.getElementById('cart-panel');
    const cartToggleBtn = document.getElementById('cart-toggle-btn');
    const checkoutBtn = document.getElementById('checkout-btn');
    const cartItemsEl = document.getElementById('cart-items');
    const cartCountEl = document.getElementById('cart-count');
    const cartTotalEl = document.getElementById('cart-total');
    const purchasesListEl = document.getElementById('purchases-list');

    async function loadPurchases() {
        if (!isAuthenticated() || !purchasesListEl) {
            return;
        }
        try {
            const purchases = await fetchPurchases();
            purchasesListEl.innerHTML = '';

            if (!Array.isArray(purchases) || purchases.length === 0) {
                purchasesListEl.innerHTML = '<p class="body-sm">У вас пока нет оформленных заказов.</p>';
                return;
            }

            purchases.forEach((p) => {
                const { dayStr, timeStr } = formatDateTimeParts(p.purchase_date);
                const row = document.createElement('div');
                row.className = 'cart-row';
                row.innerHTML = `
                    <div>
                        <strong style="font-weight: 540;">${escapeHtml(p.product_title)}</strong> (${Number(p.quantity) || 0} шт.)
                        <div class="caption" style="margin-top: 4px;">${escapeHtml(`${dayStr} ${timeStr}`.trim())}</div>
                    </div>
                    <span style="font-weight: 540;">${escapeHtml(formatPrice(p.price))}</span>
                `;
                purchasesListEl.appendChild(row);
            });
        } catch {
            purchasesListEl.innerHTML = '<p class="body-sm">Не удалось загрузить историю покупок.</p>';
        }
    }

    async function loadCart() {
        if (!isAuthenticated()) {
            if (cartCountEl) {
                cartCountEl.textContent = '0';
            }
            if (cartItemsEl) {
                cartItemsEl.innerHTML = '<p class="body-sm">Войдите, чтобы добавлять десерты в корзину.</p>';
            }
            if (cartTotalEl) {
                cartTotalEl.textContent = 'Итого: 0 ₽';
            }
            if (purchasesListEl) {
                purchasesListEl.innerHTML = '';
            }
            return;
        }

        if (!cartItemsEl) {
            return;
        }

        try {
            const items = await fetchCart();
            let totalCount = 0;
            let totalPrice = 0;
            cartItemsEl.innerHTML = '';

            if (Array.isArray(items)) {
                items.forEach((item) => {
                    const qty = Number(item.quantity) || 0;
                    const price = Number(item.product?.price) || 0;
                    const title = item.product?.title || 'Десерт';
                    totalCount += qty;
                    totalPrice += qty * price;

                    const row = document.createElement('div');
                    row.className = 'cart-row';
                    row.innerHTML = `
                        <div>
                            <strong style="font-weight: 540;">${escapeHtml(title)}</strong>
                            <span class="caption" style="margin-left: 8px;">${qty} шт. × ${escapeHtml(formatPrice(price))}</span>
                        </div>
                        <button type="button" class="btn-delete">Убрать</button>
                    `;
                    row.querySelector('button').addEventListener('click', async () => {
                        try {
                            await removeCartItem(item.id);
                            await loadCart();
                        } catch {
                            // Keep current cart state if deletion failed
                        }
                    });
                    cartItemsEl.appendChild(row);
                });
            }

            if (!Array.isArray(items) || items.length === 0) {
                cartItemsEl.innerHTML = '<p class="body-sm">Корзина пока пуста.</p>';
            }
            if (cartCountEl) {
                cartCountEl.textContent = String(totalCount);
            }
            if (cartTotalEl) {
                cartTotalEl.textContent = `Итого: ${formatPrice(totalPrice)}`;
            }
        } catch {
            if (cartItemsEl) {
                cartItemsEl.innerHTML = '<p class="body-sm">Не удалось загрузить корзину.</p>';
            }
        }
    }

    function init() {
        if (cartToggleBtn && cartPanel) {
            cartToggleBtn.addEventListener('click', () => {
                cartPanel.classList.toggle('hidden');
                if (!cartPanel.classList.contains('hidden')) {
                    cartPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            });
        }

        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', async () => {
                if (!isAuthenticated()) {
                    return;
                }
                checkoutBtn.disabled = true;
                try {
                    await checkoutCart();
                    await Promise.all([loadCart(), loadPurchases()]);
                    if (cartItemsEl) {
                        const msg = document.createElement('div');
                        msg.className = 'form-status';
                        msg.textContent = 'Заказ успешно оформлен и сохранён!';
                        cartItemsEl.prepend(msg);
                    }
                } catch (err) {
                    if (cartItemsEl) {
                        const msg = document.createElement('div');
                        msg.className = 'auth-error';
                        msg.textContent = err.message || 'Не удалось оформить заказ';
                        cartItemsEl.prepend(msg);
                    }
                } finally {
                    checkoutBtn.disabled = false;
                }
            });
        }
    }

    return {
        init,
        loadCart,
        loadPurchases
    };
}
