/**
 * Escapes HTML special characters to prevent XSS in template strings.
 */
export function escapeHtml(value) {
    if (value === null || value === undefined) {
        return '';
    }
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Validates and normalizes URLs for images, links, and 3D models.
 * Allows only https:, http:, and root-relative paths starting with '/'.
 */
export function sanitizeUrl(rawUrl, fallback = '') {
    if (!rawUrl || typeof rawUrl !== 'string') {
        return fallback;
    }
    const trimmed = rawUrl.trim();
    if (!trimmed) {
        return fallback;
    }
    if (trimmed.startsWith('//')) {
        return fallback;
    }
    if (trimmed.startsWith('/')) {
        return !/[\r\n<>"']/.test(trimmed) ? trimmed : fallback;
    }
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            return parsed.href;
        }
    } catch {
        return fallback;
    }
    return fallback;
}

/**
 * Validates a CSS hex color string to avoid style attribute injection.
 */
export function sanitizeHexColor(color, fallback = '#efd4d4') {
    if (typeof color !== 'string') {
        return fallback;
    }
    const trimmed = color.trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}
