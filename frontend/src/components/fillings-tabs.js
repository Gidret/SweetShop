import { FILLINGS_DATA } from '../config/constants.js';
import { escapeHtml, sanitizeHexColor } from '../utils/sanitize.js';

/**
 * Initializes the interactive fillings showcase tabs and 3D preview integration.
 */
export function initFillingsTabs(onSelectPreset) {
    const tabs = document.querySelectorAll('#fillings-tabs .pricing-tab');
    const tagEl = document.getElementById('filling-tag');
    const nameEl = document.getElementById('filling-name');
    const summaryEl = document.getElementById('filling-summary');
    const sweetnessEl = document.getElementById('filling-sweetness');
    const weightEl = document.getElementById('filling-weight');
    const layersWrap = document.getElementById('filling-layers');
    const previewBtn = document.getElementById('preview-filling-3d');

    if (!tagEl || !nameEl || !summaryEl || !sweetnessEl || !weightEl || !layersWrap) {
        return;
    }

    let activeFillingKey = 'berry';

    function renderFilling(key) {
        const data = FILLINGS_DATA[key];
        if (!data) {
            return;
        }
        activeFillingKey = key;

        tagEl.textContent = data.tag;
        nameEl.textContent = data.name;
        summaryEl.textContent = data.summary;
        sweetnessEl.textContent = data.sweetness;
        weightEl.textContent = data.weight;

        layersWrap.innerHTML = '';
        data.layers.forEach((layer) => {
            const row = document.createElement('div');
            row.className = 'filling-layer-row';
            row.innerHTML = `
                <span class="filling-layer-dot" style="background-color: ${sanitizeHexColor(layer.color)};"></span>
                <span class="body-sm">${escapeHtml(layer.label)}</span>
            `;
            layersWrap.appendChild(row);
        });
    }

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            tabs.forEach((t) => t.classList.remove('is-selected'));
            tab.classList.add('is-selected');
            renderFilling(tab.dataset.filling);
        });
    });

    if (previewBtn) {
        previewBtn.addEventListener('click', () => {
            const filling = FILLINGS_DATA[activeFillingKey];
            if (!filling) {
                return;
            }
            if (typeof onSelectPreset === 'function') {
                onSelectPreset(filling.preset);
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    renderFilling('berry');
}
