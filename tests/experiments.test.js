'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['shell', 'access', 'system', 'security', 'experiments']) {
  require('../src/' + name + '.js');
}
const {LA} = globalThis;

function compare(index, correct) {
  const x = LA.experiments[index];
  assert.equal(x.options.length, 3);
  assert.equal(x.answer, correct);
  return ['a', 'b'].map(key => {
    const s = LA.create();
    x.setup(s);
    const results = x[key].map(line => LA.run(s, line));
    return {s, codes: results.map(r => r.code), out: results.map(r => r.out)};
  });
}

test('Preusmjeravanje čuva prvi rezultat samo uz >>', () => {
  const [a, b] = compare(0, 1);
  assert.deepEqual(a.codes, [0,0,0]);
  assert.deepEqual(b.codes, [0,0,0]);
  assert.deepEqual(a.out, ['12\n', '', '15\n']);
  assert.deepEqual(b.out, ['12\n', '', '12\n15\n']);
});

test('Uz pravo r vidi se naziv, uz x se može pročitati poznata datoteka', () => {
  const [a, b] = compare(1, 2);
  assert.deepEqual(a.codes, [0,0,1]);
  assert.deepEqual(b.codes, [0,1,0]);
  assert.equal(a.out[1], 'plan.txt\n');
  assert.match(a.out[2], /Permission denied/);
  assert.match(b.out[1], /Permission denied/);
  assert.equal(b.out[2], 'Sastanak u 9 sati.\n');
  assert.deepEqual(a.s.fs['/srv/tim/plan.txt'], b.s.fs['/srv/tim/plan.txt']);
});

test('Provjera sadržaja prolazi nakon izmjene prava, otkriva izmjenu jedne znamenke', () => {
  const [a, b] = compare(2, 0);
  assert.deepEqual(a.codes, [0,0,0,0,0]);
  assert.deepEqual(b.codes, [0,0,0,0,1]);
  assert.equal(LA.read(a.s, 'prije.sha256'), LA.read(b.s, 'prije.sha256'));
  assert.equal(LA.size(a.out[3]), LA.size(b.out[3]));
  assert.notEqual(a.out[3], b.out[3]);
  assert.equal(a.s.fs[LA.path(a.s, 'termin.txt')].mode, 0o600);
  assert.equal(b.s.fs[LA.path(b.s, 'termin.txt')].mode, 0o644);
  assert.match(a.out[4], /OK/);
  assert.match(b.out[4], /FAILED/);
});
