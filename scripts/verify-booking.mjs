import ts from 'typescript';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const source = ts.transpileModule(fs.readFileSync(new URL('../src/lib/checkout.ts', import.meta.url), 'utf8'), {
 compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { quote, departureValid } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const now = new Date(2026, 11, 9, 12);
const s = { date: '2026-12-10', guests: 1, package: 'standard', extras: [], items: {}, coupon: '' };
assert.equal(quote(s, now).total, 7100000);
assert.equal(quote({ ...s, date: '2027-01-08' }, now).total, 6500000);
assert.equal(quote({ ...s, date: '2027-01-07' }, now).total, 7100000);
assert.equal(quote({ ...s, guests: 4 }, now).total, 26000000);
assert.equal(quote({ ...s, guests: 4, date: '2027-01-08', coupon: 'RETURN10' }, now).total, 23400000);
assert.equal(quote({ ...s, guests: 4, package: 'one-to-one', extras: ['bath', 'foot', 'tea'], items: { pouch: 2, scarf: 1 }, coupon: 'RETURN10' }, now).total, 29350000);
assert.equal(quote({ ...s, coupon: 'INVALID' }, now).couponValid, false);
assert.equal(departureValid('2026-12-09', now), false);
assert.equal(departureValid('2027-02-30', now), false);
assert.equal(departureValid('2026-12-10', now), true);
assert.throws(() => quote({ ...s, guests: 0 }, now));
assert.throws(() => quote({ ...s, items: { pouch: -1 } }, now));
console.log('12 booking pricing and date checks passed.');
