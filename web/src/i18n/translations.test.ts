import test from 'node:test';
import assert from 'node:assert/strict';
import { ptBR } from './ptBR';
import { es } from './es';
import { en } from './en';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null) {
      keys.push(...collectKeys(value as Record<string, unknown>, path));
    } else {
      assert.equal(typeof value, 'string', `Expected string at ${path}`);
      assert.ok((value as string).trim().length > 0, `Empty translation string at ${path}`);
      keys.push(path);
    }
  }
  return keys.sort();
}

test('pt-BR, es, and en dictionaries have 100% key parity and non-empty strings', () => {
  const ptKeys = collectKeys(ptBR as unknown as Record<string, unknown>);
  const esKeys = collectKeys(es as unknown as Record<string, unknown>);
  const enKeys = collectKeys(en as unknown as Record<string, unknown>);

  assert.deepEqual(esKeys, ptKeys);
  assert.deepEqual(enKeys, ptKeys);
  assert.ok(ptKeys.length > 150, `Expected comprehensive dictionary, got ${ptKeys.length} keys`);
});
