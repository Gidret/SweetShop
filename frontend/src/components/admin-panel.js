import {
    deleteAdminUser,
    fetchAdminPurchases,
    fetchAdminUsers,
    updateAdminUserRole
} from '../services/profile-service.js';
import { formatDateTimeParts, formatPrice } from '../utils/format.js';
import { escapeHtml } from '../utils/sanitize.js';

/**
 * Initializes the admin management panel on profile.html.
 */
export function createAdminPanel(currentUser) {
    let allAdminPurchases = [];

    function renderAdminPurchasesTable() {
        const buyerInput = document.getElementById('admin-order-buyer-filter');
        const buyerQuery = buyerInput ? buyerInput.value.trim().toLowerCase() : '';
        const tbody = document.getElementById('admin-purchases-tbody');
        if (!tbody) {
            return;
        }
        tbody.innerHTML = '';

        const filtered = allAdminPurchases.filter((p) => {
            if (!buyerQuery) {
                return true;
            }
            const login = (p.user?.login || '').toLowerCase();
            const fio = (p.user?.fio || '').toLowerCase();
            return login.includes(buyerQuery) || fio.includes(buyerQuery);
        });

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6">Заказов по выбранному фильтру нет</td></tr>';
            return;
        }

        filtered.forEach((p) => {
            const { dayStr, timeStr } = formatDateTimeParts(p.purchase_date);
            const buyerInfo = p.user && p.user.login
                ? `<strong style="font-weight: 540;">${escapeHtml(p.user.login)}</strong> — ${escapeHtml(p.user.fio)} <br><span class="caption">${escapeHtml(p.user.tel)}</span>`
                : `ID покупателя: ${Number(p.user_id) || 0}`;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>#${Number(p.id) || 0}</td>
                <td><strong style="font-weight: 540;">${escapeHtml(dayStr)}</strong> <span class="caption">${escapeHtml(timeStr)}</span></td>
                <td>${buyerInfo}</td>
                <td><strong style="font-weight: 540;">${escapeHtml(p.product_title)}</strong></td>
                <td>${Number(p.quantity) || 0} шт.</td>
                <td style="font-weight: 540;">${escapeHtml(formatPrice(p.price))}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    async function loadAdminPurchases() {
        const adminDateInput = document.getElementById('admin-orders-date');
        const selectedDate = adminDateInput ? adminDateInput.value : '';
        const tbody = document.getElementById('admin-purchases-tbody');
        try {
            const data = await fetchAdminPurchases(selectedDate);
            allAdminPurchases = Array.isArray(data) ? data : [];
            renderAdminPurchasesTable();
        } catch {
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="6">Не удалось загрузить заказы магазина.</td></tr>';
            }
        }
    }

    async function loadAdminUsers() {
        const tbody = document.getElementById('admin-users-tbody');
        if (!tbody) {
            return;
        }

        try {
            const users = await fetchAdminUsers();
            tbody.innerHTML = '';

            if (!Array.isArray(users)) {
                return;
            }

            users.forEach((u) => {
                const tr = document.createElement('tr');
                const isSelf = Number(u.id) === Number(currentUser?.id);
                tr.innerHTML = `
                    <td>${Number(u.id) || 0}</td>
                    <td><strong>${escapeHtml(u.login)}</strong></td>
                    <td>${escapeHtml(u.fio)}</td>
                    <td>${escapeHtml(u.tel)}</td>
                    <td>${escapeHtml(u.email)}</td>
                    <td>
                        <select class="form-select role-select" data-id="${Number(u.id)}" style="padding:4px 8px; font-size:0.85rem;">
                            <option value="user" ${u.role === 'user' ? 'selected' : ''}>user (Покупатель)</option>
                            <option value="seller" ${u.role === 'seller' ? 'selected' : ''}>seller (Продавец)</option>
                            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>admin (Админ)</option>
                        </select>
                    </td>
                    <td>
                        ${!isSelf ? `<button type="button" class="btn-delete" data-del="${Number(u.id)}">Удалить</button>` : '<span style="color:#78716c; font-size:0.8rem;">Это вы</span>'}
                    </td>
                `;

                tr.querySelector('.role-select')?.addEventListener('change', async (e) => {
                    try {
                        await updateAdminUserRole(u.id, e.target.value);
                        await loadAdminUsers();
                    } catch {
                        await loadAdminUsers();
                    }
                });

                const delBtn = tr.querySelector('[data-del]');
                if (delBtn) {
                    delBtn.addEventListener('click', async () => {
                        if (!confirm(`Удалить пользователя ${u.login}?`)) {
                            return;
                        }
                        try {
                            await deleteAdminUser(u.id);
                            await loadAdminUsers();
                        } catch {
                            // Keep list intact on failure
                        }
                    });
                }

                tbody.appendChild(tr);
            });
        } catch {
            tbody.innerHTML = '<tr><td colspan="7">Не удалось загрузить пользователей.</td></tr>';
        }
    }

    function bindEvents() {
        document.getElementById('admin-orders-date')?.addEventListener('change', loadAdminPurchases);
        document.getElementById('admin-order-buyer-filter')?.addEventListener('input', renderAdminPurchasesTable);
        document.getElementById('reset-admin-date')?.addEventListener('click', () => {
            const dateInput = document.getElementById('admin-orders-date');
            const buyerInput = document.getElementById('admin-order-buyer-filter');
            if (dateInput) {
                dateInput.value = '';
            }
            if (buyerInput) {
                buyerInput.value = '';
            }
            loadAdminPurchases();
        });
    }

    async function init() {
        const adminSection = document.getElementById('admin-section');
        if (!adminSection) {
            return;
        }
        adminSection.classList.remove('hidden');
        bindEvents();
        await Promise.all([loadAdminUsers(), loadAdminPurchases()]);
    }

    return { init };
}
