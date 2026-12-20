'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
for (const part of ['shell', 'access', 'system', 'security', 'envelope', 'sis']) require('../src/' + part + '.js');
const A = globalThis.LA;
const home = '/home/ucenik/';
function ok(s, line) {
  const r = A.run(s, line);
  assert.equal(r.code, 0, line + ' · ' + r.out);
  return r;
}
function denied(s, line) {
  const before = JSON.stringify([s.fs, s.envelopes]);
  const r = A.run(s, line);
  assert.notEqual(r.code, 0, line);
  assert.equal(JSON.stringify([s.fs, s.envelopes]), before, 'Stanje je promijenjeno nakon pogreške: ' + line);
  return r;
}

test('GnuPG · prazna i višeredna poruka, UTF-8 i granica od 64 KiB', () => {
  for (const text of ['', 'Ručak u 13 h\nŽdrijeb u 14 h 🐧', 'č'.repeat(32768)]) {
    const s = A.create();
    A.put(s, 'novi zapis.txt', text);
    const r = ok(s, 'gpg --symmetric "novi zapis.txt"');
    assert.match(r.out, /Simulacija/);
    const packet = home + 'novi zapis.txt.gpg';
    assert.deepEqual(r.envelope, {action:'encrypt', source:home+'novi zapis.txt', target:packet});
    assert.equal(s.fs[packet].mode, 0o600);
    assert.equal(A.read(s,'novi zapis.txt'), text);
    assert.match(A.read(s, packet), /^\[SIMULACIJA GnuPG/);
    if (text) assert.ok(!A.read(s, packet).includes(text));
    assert.ok(A.envelopeMatches(s, packet, text));
    assert.ok(!A.envelopeMatches(s, packet, text+'!'));
    ok(s, 'rm "novi zapis.txt"');
    ok(s, 'mv "novi zapis.txt.gpg" paket');
    const recovered = ok(s, 'gpg --output povrat.txt --decrypt paket');
    assert.deepEqual(recovered.envelope, {action:'decrypt', source:home+'paket', target:home+'povrat.txt'});
    assert.equal(A.read(s, 'povrat.txt'), text);
    assert.equal(s.fs[home+'povrat.txt'].mode, 0o600);
  }
});

test('GnuPG · dvije verzije ostaju neovisne, kopija paketa radi i nakon obnove', () => {
  const commands = ['echo Plan > rad.txt', 'gpg -c -o verzija1 rad.txt', 'cp verzija1 kopija',
    'echo Izmjena > rad.txt', 'gpg -o verzija2 -c rad.txt', 'rm verzija1'];
  const replay = () => {
    const s = A.create();
    for (const line of commands) ok(s, line);
    return s;
  };
  const s = JSON.parse(JSON.stringify(replay()));
  assert.deepEqual(s.envelopes, replay().envelopes);
  assert.ok(A.envelopeMatches(s, 'kopija', 'Plan\n'));
  assert.ok(A.envelopeMatches(s, 'verzija2', 'Izmjena\n'));
  ok(s, 'gpg -d -o vraceno kopija');
  assert.equal(A.read(s,'vraceno'),'Plan\n');
  assert.equal(A.read(s,'rad.txt'),'Izmjena\n');
  assert.match(ok(s,'gpg -d verzija2').out,/Izmjena\n$/);
});

test('GnuPG · izmijenjeni ili tuđi paket ne stvara izlaz, izvorne se datoteke čuvaju', () => {
  const s = A.create();
  ok(s,'gpg -c pozdrav.txt');
  const foreign = A.create();
  A.put(foreign, 'kopija', A.read(s, 'pozdrav.txt.gpg'));
  denied(foreign, 'gpg -o izlaz -d kopija');
  for (const line of ['gpg -c pozdrav.txt', 'gpg -o pozdrav.txt -c pozdrav.txt',
      'gpg -c pozdrav.txt > pozdrav.txt', 'gpg -o pozdrav.txt -d pozdrav.txt.gpg',
      'gpg -c -d pozdrav.txt', 'gpg -o -d pozdrav.txt', 'gpg --passphrase', 'gpg -c Dokumenti',
      'gpg -o /root/primjer -c pozdrav.txt']) denied(s,line);
  ok(s,'echo promjena >> pozdrav.txt.gpg');
  assert.equal(A.envelopeMatches(s,'pozdrav.txt.gpg',A.read(s,'pozdrav.txt')),false);
  denied(s,'gpg -o izlaz -d pozdrav.txt.gpg');
  assert.equal(s.fs[home+'izlaz'], undefined);
});

test('GnuPG · dopuštenje čitanja provjerava se i za izvor i za paket', () => {
  const s=A.create();
  A.put(s, '/tmp/upute', 'Upute\n', 0o600);
  denied(s,'sudo -u iva gpg -c /tmp/upute');
  ok(s,'gpg -c /tmp/upute');
  denied(s,'sudo -u iva gpg -o /tmp/povrat -d /tmp/upute.gpg');
  ok(s,'chmod 644 /tmp/upute.gpg');
  ok(s,'sudo -u iva gpg -o /tmp/povrat -d /tmp/upute.gpg');
  assert.equal(s.fs['/tmp/povrat'].owner, 'iva');
  assert.equal(s.fs['/tmp/povrat'].mode, 0o600);
  assert.equal(A.read(s, '/tmp/povrat', 'iva'), 'Upute\n');
});

test('GnuPG · podržan je stariji školski paket razine SIS06', () => {
  const s = A.create();
  A.put(s, 'poruka.txt.gpg', '[SIMULACIJA GnuPG · školski primjer 1 · bez kriptografske zaštite]\n');
  ok(s,'gpg -o povrat.txt -d poruka.txt.gpg');
  assert.equal(A.read(s, 'povrat.txt'), 'Radionica je u petak.\n');
});

test('SIS06 · ni lažni paket ni prethodna kopija poruke ne dokazuju postupak', () => {
  const s = A.create();
  const lesson = A.lessons.find(l => l.id === 'SIS06');
  lesson.setup(s);
  const encrypt = lesson.tasks[1].check, decrypt = lesson.tasks[3].check;
  A.put(s, 'poruka.txt.gpg', '[SIMULACIJA lažni paket]\n');
  assert.ok(!encrypt(s, ok(s, 'gpg --version')));
  ok(s, 'rm poruka.txt.gpg');
  ok(s, 'cp poruka.txt druga');
  assert.ok(!encrypt(s, ok(s, 'gpg -o poruka.txt.gpg -c druga')));
  ok(s, 'rm poruka.txt.gpg');
  assert.ok(encrypt(s, ok(s, 'gpg -c poruka.txt')));
  ok(s, 'cp poruka.txt povrat.txt');
  assert.ok(!decrypt(s, ok(s, 'gpg -d poruka.txt.gpg')));
  ok(s, 'rm povrat.txt');
  const r = ok(s, 'gpg -o povrat.txt -d poruka.txt.gpg');
  assert.ok(decrypt(s, r));
  ok(s, 'echo promjena >> poruka.txt.gpg');
  assert.ok(!decrypt(s, r));
});

test('GnuPG · ograničenja broja i veličine paketa čuvaju prethodne poruke', () => {
  for (const [text, count] of [['', 100], ['ž'.repeat(32768), 7]]) {
    const s = A.create();
    A.put(s, 'tekst', text);
    for (let n = 0; n < count; ++n) ok(s, 'gpg -c tekst -o paket' + n);
    assert.match(denied(s, 'gpg -c tekst').out, /granica/);
    ok(s, 'gpg -d paket0 -o kopija');
    assert.equal(A.read(s,'kopija'), text);
  }
});
