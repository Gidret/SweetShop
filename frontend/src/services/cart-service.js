import { apiRequest } from './api-client.js';

export async function fetchCart() {
    return apiRequest('/api/cart');
}

export async function addToCart(productId, quantity = 1) {
    return apiRequest('/api/cart', {
        method: 'POST',
        body: { product_id: Number(productId), quantity: Number(quantity) || 1 }
    });
}

export async function removeCartItem(cartItemId) {
    return apiRequest(`/api/cart/${encodeURIComponent(cartItemId)}`, {
        method: 'DELETE'
    });
}

export async function checkoutCart() {
    return apiRequest('/api/checkout', {
        method: 'POST'
    });
}

export async function fetchPurchases(date = '') {
    const url = date
        ? `/api/purchases?date=${encodeURIComponent(date)}`
        : '/api/purchases';
    return apiRequest(url);
}
