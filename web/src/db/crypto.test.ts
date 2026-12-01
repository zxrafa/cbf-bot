import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateContrastRatio,
  generateSalt,
  hashPassword,
  sanitizeExternalUrl,
  sanitizeSvgContent,
  verifyPassword,
} from './crypto';

test('hashPassword and verifyPassword validate salted SHA-256 hashes', async () => {
  const salt = generateSalt();
  const hash = await hashPassword('CBFadmin', salt);
  assert.equal(hash.length, 64);
  assert.equal(await verifyPassword('CBFadmin', salt, hash), true);
  assert.equal(await verifyPassword('wrong-password', salt, hash), false);
});

test('sanitizeExternalUrl allows http/https and rejects javascript/data schemes', () => {
  assert.equal(sanitizeExternalUrl('https://discord.gg/wfcl'), 'https://discord.gg/wfcl');
  assert.equal(sanitizeExternalUrl('http://example.com'), 'http://example.com/');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalUrl('not-a-url'), '');
});

test('sanitizeSvgContent strips scripts, event handlers, and javascript hrefs', () => {
  const dirty =
    '<svg onload="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)"><rect width="10" height="10"/></a></svg>';
  const clean = sanitizeSvgContent(dirty);
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('onload='), false);
  assert.equal(clean.includes('javascript:'), false);
  assert.equal(clean.includes('<rect'), true);
});

test('calculateContrastRatio matches WCAG AA expectations for CBF Vice palette', () => {
  const pinkOnDark = calculateContrastRatio('#FF2A85', '#08080D');
  const cyanOnDark = calculateContrastRatio('#00D4FF', '#08080D');
  const whiteOnDark = calculateContrastRatio('#F4F4F8', '#08080D');
  assert.ok(pinkOnDark >= 4.5, `Expected pink contrast >= 4.5, got ${pinkOnDark}`);
  assert.ok(cyanOnDark >= 10, `Expected cyan contrast >= 10, got ${cyanOnDark}`);
  assert.ok(whiteOnDark >= 15, `Expected primary text contrast >= 15, got ${whiteOnDark}`);
});
