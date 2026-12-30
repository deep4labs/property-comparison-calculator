import assert from 'node:assert/strict';
import test from 'node:test';
import { BACKUP_FORMAT, BACKUP_VERSION, parseBackup, planImport, serializeBackup } from '../src/lib/propertyBackup.ts';
import { emptyProperty } from '../src/types.ts';
import { saveImportedProperties } from '../src/lib/storage.ts';

const fixture = (id = 'synthetic-001') => ({
  ...emptyProperty(), id, name: 'Synthetic A', location: 'Synthetic Area',
  address: 'Fictional address only', price: 5000000, area: 1000, notes: 'Synthetic note',
  downPayment: 1000000, monthlyRent: 15000, createdAt: '2026-12-29T00:00:00.000Z',
});
const wrap = (properties, extra = {}) => JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, properties, ...extra });
const clone = (x) => JSON.parse(JSON.stringify(x));

test('one property JSON round trip preserves all known fields', () => {
  const p = fixture();
  const text = serializeBackup([p]);
  assert.deepEqual(parseBackup(text).properties, [p]);
  const plan = planImport([], parseBackup(text).properties);
  assert.deepEqual(plan.next, [p]);
  assert.equal(plan.added, 1);
});
test('current records remain verbatim and replay is idempotent, including existing legacy normalization', () => {
  const p = fixture();
  const already = { ...p, locality: p.location, projectName: p.name };
  const plan = planImport([already], [p]);
  assert.equal(plan.added, 0);
  assert.equal(plan.skipped, 1);
  assert.equal(plan.next[0], already);
});
test('preserves prior records and adds a different ID', () => {
  const existing = fixture();
  const incoming = { ...fixture('synthetic-002'), name: 'Synthetic B' };
  const state = [existing];
  const snap = clone(state);
  const plan = planImport(state, [incoming]);
  assert.deepEqual(state, snap);
  assert.equal(plan.next[0], existing);
  assert.deepEqual(plan.next[1], incoming);
});
test('rejects ID conflict without modifying prior records', () => {
  const p = fixture(), state = [p], snap = clone(state);
  assert.throws(() => planImport(state, [{ ...p, price: p.price + 1 }]), /conflicts/);
  assert.deepEqual(state, snap);
});
test('rejects duplicate IDs in an input file', () => {
  const p = fixture();
  assert.throws(() => parseBackup(wrap([p,p])), /duplicate/);
});
test('rejects private extra field or unknown root keys', () => {
  const p = fixture();
  assert.throws(() => parseBackup(wrap([{ ...p, phone: 'synthetic' }])), /unexpected field/);
  assert.throws(() => parseBackup(wrap([p], { secret: 'synthetic' })), /supported/);
});
test('export strips out-of-schema extras rather than propagating unknown private fields', () => {
  const p = fixture();
  const exported = serializeBackup([{ ...p, extraToken: 'synthetic-extra' }]);
  assert.equal(exported.includes('extraToken'), false);
  assert.deepEqual(parseBackup(exported).properties, [p]);
});
test('rejects malformed JSON, wrong version and invalid numeric fields', () => {
  const p = fixture();
  assert.throws(() => parseBackup('{bad json'), /valid JSON/);
  assert.throws(() => parseBackup(wrap([p], { version: 2 })), /supported/);
  assert.throws(() => parseBackup(wrap([{ ...p, price: '0' }])), /numeric/);
  assert.throws(() => parseBackup(wrap([{ ...p, area: 0 }])), /positive/);
});
test('rejects prototype keys and unsafe links', () => {
  const p = fixture();
  const injected = wrap([p]).replace('"name":"Synthetic A"', '"name":"Synthetic A","__proto__":{"secret":"synthetic"}');
  assert.throws(() => parseBackup(injected), /unexpected field/);
  assert.throws(() => parseBackup(wrap([{ ...p, imageUrls: ['javascript:alert(1)'] }])), /HTTP/);
  assert.throws(() => parseBackup(wrap([{ ...p, mapsLink: 'https://x:y@example.invalid/' }])), /HTTP/);
});
test('rejects the whole import above 3 property capacity', () => {
  const state = [fixture('one'), fixture('two'), fixture('three')];
  const snap = clone(state);
  assert.throws(() => planImport(state, [fixture('four')]), /three-property/);
  assert.deepEqual(state, snap);
});
test('rejects oversized backup, and preparing a plan never commits (cancel equivalent at pure boundary)', () => {
  assert.throws(() => parseBackup(' '.repeat(1024*1024+1)), /limit/);
  const state = [];
  const plan = planImport(state, [fixture()]);
  assert.equal(plan.added, 1);
  assert.deepEqual(state, []);
});

const withMockStorage = (initial, fn) => {
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const key='agyan360_properties_v1';
  let raw=initial;
  let writes=0;
  let fail=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem(k){assert.equal(k,key);return raw;},
    setItem(k,v){assert.equal(k,key);if(fail)throw Error('Synthetic quota error');raw=v;writes++;}
  }});
  try {fn({raw:()=>raw,writes:()=>writes,fail:()=>{fail=true;}});}
  finally {
    if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);
    else delete globalThis.localStorage;
  }
};
test('commits one atomic JSON write to unchanged existing storage key only after planning',()=>{
  const current=[fixture()], next=[...current,fixture('second')];
  withMockStorage(JSON.stringify(current), mock=>{
    assert.equal(saveImportedProperties(current,next),true);
    assert.equal(mock.writes(),1);
    assert.deepEqual(JSON.parse(mock.raw()),next);
  });
});
test('rejects stale storage snapshot changed by another tab, with zero writes',()=>{
  const current=[fixture()], actual=[...current,fixture('other-tab')];
  withMockStorage(JSON.stringify(actual), mock=>{
    assert.equal(saveImportedProperties(current,[...current,fixture('new')]),false);
    assert.equal(mock.writes(),0);
    assert.deepEqual(JSON.parse(mock.raw()),actual);
  });
});
test('storage failure leaves original bytes unchanged and returns false',()=>{
  const current=[fixture()], original=JSON.stringify(current);
  withMockStorage(original,mock=>{
    mock.fail();
    assert.equal(saveImportedProperties(current,[...current,fixture('new')]),false);
    assert.equal(mock.writes(),0);
    assert.equal(mock.raw(),original);
  });
});
