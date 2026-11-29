import { apiRequest } from './api-client.js';
import { updateStoredUser } from './auth-service.js';

export async function fetchProfile() {
    const user = await apiRequest('/api/profile');
    updateStoredUser(user);
    return user;
}

export async function updateProfile(payload) {
    const updated = await apiRequest('/api/profile', {
        method: 'PUT',
        body: payload
    });
    updateStoredUser(updated);
    return updated;
}

export async function fetchAdminUsers() {
    return apiRequest('/api/admin/users');
}

export async function updateAdminUserRole(userId, role) {
    return apiRequest(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
        method: 'PUT',
        body: { role }
    });
}

export async function deleteAdminUser(userId) {
    return apiRequest(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE'
    });
}

export async function fetchAdminPurchases(date = '') {
    const url = date
        ? `/api/admin/purchases?date=${encodeURIComponent(date)}`
        : '/api/admin/purchases';
    return apiRequest(url);
}
