import { createAdminPanel } from '../components/admin-panel.js';
import { bindLogoutButton } from '../components/header-auth.js';
import { PROFILE_ROLE_LABELS } from '../config/constants.js';
import {
    hasSellerAccess,
    initAuthSession,
    isAdminUser,
    isAuthenticated,
    redirectToLogin
} from '../services/auth-service.js';
import { fetchPurchases } from '../services/cart-service.js';
import { initFavoritesSync } from '../services/favorites-service.js';
import { deleteProduct, fetchProducts } from '../services/products-service.js';
import { fetchProfile, updateProfile } from '../services/profile-service.js';
import { formatDateTimeParts, formatPrice } from '../utils/format.js';
import { escapeHtml } from '../utils/sanitize.js';

let currentUser = null;

function showProfileStatus(form, message, isError = false) {
    let statusEl = document.getElementById('profile-form-status');
    if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.id = 'profile-form-status';
        form.appendChild(statusEl);
    }
    statusEl.textContent = message;
    statusEl.className = isError ? 'auth-error' : 'form-status';
}

async function loadMyPurchases() {
    const dateInput = document.getElementById('my-orders-date');
    const selectedDate = dateInput ? dateInput.value : '';
    const list = document.getElementById('my-purchases-list');
    if (!list) {
        return;
    }

    try {
        const purchases = await fetchPurchases(selectedDate);
        list.innerHTML = '';

        if (!Array.isArray(purchases) || purchases.length === 0) {
            list.innerHTML = '<p class="body-sm">За выбранный день заказов не найдено.</p>';
            return;
        }

        purchases.forEach((p) => {
            const { dayStr, timeStr } = formatDateTimeParts(p.purchase_date, true);
            const row = document.createElement('div');
            row.className = 'cart-row';
            row.innerHTML = `
                <div>
                    <strong style="font-weight: 540;">${escapeHtml(p.product_title)}</strong> (${Number(p.quantity) || 0} шт.)
                    <div class="caption" style="margin-top: 4px;">День заказа: ${escapeHtml(dayStr)} · ${escapeHtml(timeStr)}</div>
                </div>
                <span style="font-weight: 540;">${escapeHtml(formatPrice(p.price))}</span>
            `;
            list.appendChild(row);
        });
    } catch {
        list.innerHTML = '<p class="body-sm">Не удалось загрузить историю заказов.</p>';
    }
}

async function loadMyProducts() {
    const list = document.getElementById('my-products-list');
    if (!list || !currentUser) {
        return;
    }

    try {
        const allProducts = await fetchProducts();
        const myProducts = isAdminUser(currentUser)
            ? allProducts
            : allProducts.filter((p) => Number(p.user_id) === Number(currentUser.id));

        list.innerHTML = '';

        if (!Array.isArray(myProducts) || myProducts.length === 0) {
            list.innerHTML = '<p class="body-sm">У вас пока нет опубликованных десертов.</p>';
            return;
        }

        myProducts.forEach((p) => {
            const row = document.createElement('div');
            row.className = 'cart-row';
            row.innerHTML = `
                <div>
                    <strong>#${Number(p.id) || 0} ${escapeHtml(p.title)}</strong> — ${escapeHtml(formatPrice(p.price))} (${Number(p.weight_grams) || 0} г)
                </div>
                <button type="button" class="btn-delete">Удалить</button>
            `;
            row.querySelector('button')?.addEventListener('click', async () => {
                try {
                    await deleteProduct(p.id);
                    await loadMyProducts();
                } catch {
                    // Keep list intact if deletion fails
                }
            });
            list.appendChild(row);
        });
    } catch {
        list.innerHTML = '<p class="body-sm">Не удалось загрузить список ваших десертов.</p>';
    }
}

function bindProfileForm() {
    const form = document.getElementById('profile-form');
    if (!form) {
        return;
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            const updated = await updateProfile({
                fio: document.getElementById('prof-fio')?.value.trim() || '',
                tel: document.getElementById('prof-tel')?.value.trim() || '',
                email: document.getElementById('prof-email')?.value.trim() || ''
            });
            currentUser = updated;
            showProfileStatus(form, 'Данные профиля успешно сохранены.');
        } catch (err) {
            showProfileStatus(form, err.message || 'Не удалось обновить профиль.', true);
        }
    });
}

async function loadProfileData() {
    try {
        currentUser = await fetchProfile();
    } catch {
        redirectToLogin();
        return;
    }

    const roleBadge = document.getElementById('profile-role-badge');
    if (roleBadge) {
        roleBadge.textContent = PROFILE_ROLE_LABELS[currentUser.role] || currentUser.role;
    }

    const loginInput = document.getElementById('prof-login');
    const fioInput = document.getElementById('prof-fio');
    const telInput = document.getElementById('prof-tel');
    const emailInput = document.getElementById('prof-email');
    if (loginInput) loginInput.value = currentUser.login || '';
    if (fioInput) fioInput.value = currentUser.fio || '';
    if (telInput) telInput.value = currentUser.tel || '';
    if (emailInput) emailInput.value = currentUser.email || '';

    const tasks = [loadMyPurchases()];

    if (hasSellerAccess(currentUser)) {
        document.getElementById('seller-products-section')?.classList.remove('hidden');
        tasks.push(loadMyProducts());
    }

    if (isAdminUser(currentUser)) {
        const adminPanel = createAdminPanel(currentUser);
        tasks.push(adminPanel.init());
    }

    await Promise.all(tasks);
}

async function bootstrapProfilePage() {
    await initAuthSession();
    initFavoritesSync();

    if (!isAuthenticated()) {
        redirectToLogin();
        return;
    }

    bindLogoutButton(() => {
        window.location.href = '/index.html';
    });

    document.getElementById('my-orders-date')?.addEventListener('change', loadMyPurchases);
    document.getElementById('reset-my-date')?.addEventListener('click', () => {
        const dateInput = document.getElementById('my-orders-date');
        if (dateInput) {
            dateInput.value = '';
        }
        loadMyPurchases();
    });

    bindProfileForm();
    await loadProfileData();
}

bootstrapProfilePage();
