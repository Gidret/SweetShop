import { createProduct, uploadProductModel } from '../services/products-service.js';

const MAX_MODEL_SIZE_BYTES = 50 * 1024 * 1024;

/**
 * Initializes the seller product creation + 3D model upload form.
 */
export function initSellerProductForm(onProductCreated) {
    const form = document.getElementById('add-product-form');
    if (!form) {
        return;
    }

    let statusEl = document.getElementById('seller-form-status');
    if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.id = 'seller-form-status';
        statusEl.className = 'hidden';
        form.appendChild(statusEl);
    }

    function showStatus(message, isError = false) {
        statusEl.textContent = message;
        statusEl.className = isError ? 'auth-error' : 'form-status';
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        statusEl.className = 'hidden';

        const title = document.getElementById('title')?.value.trim() || '';
        const description = document.getElementById('description')?.value.trim() || '';
        const price = parseFloat(document.getElementById('price')?.value || '');
        const weightGrams = parseInt(document.getElementById('weight_grams')?.value || '', 10);
        const fileInput = document.getElementById('model_file');

        if (!title || !description) {
            showStatus('Заполните название и описание десерта.', true);
            return;
        }
        if (!Number.isFinite(price) || price <= 0) {
            showStatus('Цена должна быть больше нуля.', true);
            return;
        }
        if (!Number.isFinite(weightGrams) || weightGrams <= 0) {
            showStatus('Вес должен быть положительным целым числом.', true);
            return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
        }

        try {
            let modelUrl = '';
            if (fileInput && fileInput.files.length > 0) {
                const file = fileInput.files[0];
                if (file.size > MAX_MODEL_SIZE_BYTES) {
                    showStatus('Размер 3D-модели не должен превышать 50 МБ.', true);
                    return;
                }
                const uploadData = await uploadProductModel(file);
                modelUrl = uploadData?.url || '';
            }

            await createProduct({
                title,
                description,
                price,
                weight_grams: weightGrams,
                model_3d_url: modelUrl
            });

            form.reset();
            showStatus('Десерт опубликован на витрине.');
            if (typeof onProductCreated === 'function') {
                await onProductCreated();
            }
        } catch (err) {
            showStatus(err.message || 'Не удалось опубликовать десерт.', true);
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
            }
        }
    });
}
