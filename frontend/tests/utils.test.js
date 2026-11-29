import test from 'node:test';
import assert from 'node:assert/strict';

import { formatPrice } from '../src/utils/format.js';
import { escapeHtml, sanitizeHexColor, sanitizeUrl } from '../src/utils/sanitize.js';

test('escapeHtml neutralizes XSS payloads', () => {
    const payload = '<img src=x onerror="alert(\'xss\')">&';
    const escaped = escapeHtml(payload);
    assert.equal(escaped, '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;');
});

test('sanitizeUrl allows safe http/https and root-relative paths while blocking javascript/data URIs', () => {
    assert.equal(sanitizeUrl('https://example.com/cake.jpg'), 'https://example.com/cake.jpg');
    assert.equal(sanitizeUrl('/uploads/cake.glb'), '/uploads/cake.glb');
    assert.equal(sanitizeUrl('javascript:alert(1)', 'fallback'), 'fallback');
    assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>', 'fallback'), 'fallback');
    assert.equal(sanitizeUrl('//evil.example/payload.js', 'fallback'), 'fallback');
});

test('sanitizeHexColor accepts hex colors and rejects injection', () => {
    assert.equal(sanitizeHexColor('#efd4d4'), '#efd4d4');
    assert.equal(sanitizeHexColor('red; background: url(evil)', '#000000'), '#000000');
});

test('formatPrice handles floating-point rounding cleanly', () => {
    assert.equal(formatPrice(1999.999), '2000 ₽');
    assert.equal(formatPrice('not-a-number'), '0 ₽');
});
