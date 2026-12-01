import assert from 'node:assert/strict';
import test from 'node:test';
import {
  asSafeId,
  asSafeNonNegativeInt,
  hashServerPassword,
  isPlainRecord,
  sanitizeExternalUrlServer,
  sanitizeMediaUrl,
  signSessionToken,
  verifyServerPassword,
  verifySessionToken,
} from './security';

test('scrypt password hashing verifies matching password and rejects wrong password', () => {
  const { salt, hash } = hashServerPassword('Wfcl@2026!Secure');
  assert.ok(hash.startsWith('scrypt$'));
  assert.equal(verifyServerPassword('Wfcl@2026!Secure', salt, hash), true);
  assert.equal(verifyServerPassword('wrong-password', salt, hash), false);
});

test('HMAC Bearer session tokens verify valid payloads and reject tampering', () => {
  const token = signSessionToken({
    sub: 'admin-123',
    username: 'admin',
    role: 'super_admin',
  });
  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified.sub, 'admin-123');
  assert.equal(verified.role, 'super_admin');

  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.equal(verifySessionToken(tampered), null);
});

test('input sanitizers block NoSQL operators and unsafe URLs', () => {
  assert.equal(asSafeId('club-42'), 'club-42');
  assert.equal(asSafeId('$ne'), null);
  assert.equal(asSafeId('foo.bar'), null);
  assert.equal(isPlainRecord({ a: 1 }), true);
  assert.equal(isPlainRecord(['a']), false);
  assert.equal(asSafeNonNegativeInt(-5), 0);
  assert.equal(asSafeNonNegativeInt(12.9), 12);

  assert.equal(sanitizeExternalUrlServer('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalUrlServer('https://discord.gg/wfcl'), 'https://discord.gg/wfcl');

  assert.equal(sanitizeMediaUrl('/assets/cbf-logo.png'), '/assets/cbf-logo.png');
  assert.equal(sanitizeMediaUrl('/assets/../etc/passwd'), null);
  assert.equal(sanitizeMediaUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeMediaUrl('data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Lz48L3N2Zz4='), null);
  assert.equal(
    sanitizeMediaUrl('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'),
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'
  );
});
