/**
 * Formats a numeric price cleanly without floating-point artifacts.
 */
export function formatPrice(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) {
        return '0 ₽';
    }
    const rounded = Math.round(num * 100) / 100;
    return `${rounded} ₽`;
}

/**
 * Formats an ISO timestamp into Russian date and time parts.
 */
export function formatDateTimeParts(isoString, longMonth = false) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return { dayStr: '—', timeStr: '' };
    }
    const dayStr = date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: longMonth ? 'long' : '2-digit',
        year: 'numeric'
    });
    const timeStr = date.toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit'
    });
    return { dayStr, timeStr };
}
