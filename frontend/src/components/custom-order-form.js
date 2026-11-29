/**
 * Initializes the custom cake request form on the home page.
 */
export function initCustomOrderForm() {
    const customOrderForm = document.getElementById('custom-order-form');
    if (!customOrderForm) {
        return;
    }

    customOrderForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('order-name')?.value.trim() || '';
        const filling = document.getElementById('order-filling')?.value || '';
        const weight = document.getElementById('order-weight')?.value || '';
        const statusEl = document.getElementById('custom-order-status');
        if (!statusEl) {
            return;
        }
        statusEl.textContent = `Спасибо, ${name}! Заявка на торт (${filling}, ${weight} кг) принята — кондитер скоро свяжется с вами.`;
        statusEl.classList.remove('hidden');
        customOrderForm.reset();
    });
}
