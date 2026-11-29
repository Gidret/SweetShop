import { apiRequest } from './api-client.js';

export async function fetchProducts(params = {}) {
    const searchParams = new URLSearchParams();
    if (params.category) {
        searchParams.set('category', params.category);
    }
    if (params.search) {
        searchParams.set('search', params.search);
    }
    if (params.discount) {
        searchParams.set('discount', 'true');
    }

    const qs = searchParams.toString();
    const url = qs ? `/api/products?${qs}` : '/api/products';
    return apiRequest(url);
}

export async function createProduct(productPayload) {
    return apiRequest('/api/products', {
        method: 'POST',
        body: productPayload
    });
}

export async function deleteProduct(productId) {
    return apiRequest(`/api/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE'
    });
}

export async function uploadProductModel(file) {
    const formData = new FormData();
    formData.append('model', file);

    return apiRequest('/api/upload', {
        method: 'POST',
        body: formData
    });
}
