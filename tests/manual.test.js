'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const part of ['shell', 'access', 'system', 'security', 'scripts', 'network', 'envelope', 'manual'])
  require('../src/' + part + '.js');
const A = globalThis.LA;

function run(s, line, code = 0) {
  const r = A.run(s, line);
  assert.equal(r.code, code, line + ' → ' + r.out);
  assert.equal(s.status, code);
  return r;
}

test('Priručnik pokriva točno sve naredbe, uključujući ugrađene naredbe ljuske', () => {
  const s = A.create();
  assert.deepEqual(Object.keys(A.manual).sort(), Object.keys(A.commands).sort());
  assert.match(run(s, 'help').out, /\bman\b/);
  const initial = JSON.stringify(s);
  for (const [key, page] of Object.entries(A.manual)) {
    const {out, cmd} = run(s, 'man ' + key);
    assert.equal(cmd, 'man');
    for (const field of ['purpose', 'usage', 'example']) {
      assert.equal(typeof page[field], 'string', key + ' ' + field);
      assert.ok(page[field].trim().length, key + ' ' + field);
      for (const row of page[field].split('\n')) assert.ok(out.includes(row), key + ' ' + row);
    }
    assert.equal(JSON.stringify(s), initial, 'Čitanje stranice ne izvodi primjer za ' + key);
  }
});

test('Uporaba, nepostojeće stranice i pogrešni argumenti', () => {
  const s = A.create();
  const help = run(s, 'man').out;
  assert.match(help, /man pwd/);
  assert.match(help, /man -k/);
  assert.equal(run(s, 'man --help').out, help);
  assert.match(run(s, 'man pwd').out, /putanju/);
  for (const key of ['nepostojeca', 'constructor', '__proto__', 'toString'])
    assert.match(run(s, 'man ' + key, 1).out, /help/);
  for (const command of ['man pwd ls', 'man -k', 'man -k "  "', 'man -x'])
    assert.equal(run(s, command, 2).out, help);
});

test('Doslovna pretraga po opisu, imenu i uporabi radi i bez hrvatskih dijakritika', () => {
  const s = A.create();
  const search = term => run(s, 'man -k ' + term).out;
  assert.match(search('DOZVOLE'), /^chmod · /m);
  assert.match(search('mreža'), /^ip · /m);
  assert.equal(search('MREZA'), search('mreža'));
  assert.equal(search('početne dozvole'), search('"pocetne dozvole"'));
  assert.match(search('mkfs.ext4'), /^mkfs\.ext4 · /m);
  assert.match(search('--installed'), /^apt · /m);
  assert.match(run(s, 'man -k dozvole | grep chmod').out, /^chmod · /);
  assert.match(run(s, 'man -k ".*"', 1).out, /Nema podudaranja/);
});

test('Svi primjeri rade u zasebnim simulacijama s pripremljenim ulazima', () => {
  const file = ['touch proba.txt'];
  const group = ['sudo groupadd crtezi'];
  const partition = ['sudo parted /dev/sdb mklabel gpt', 'sudo parted /dev/sdb mkpart primary ext4 1MiB 100%'];
  const formatted = [...partition, 'sudo mkfs.ext4 /dev/sdb1'];
  const setup = {
    exit: ['su - ana'], rmdir: ['mkdir proba'], rm: file, mv: file,
    usermod: group, chgrp: [...group, ...file], chown: file, chmod: file, setfacl: file,
    htop: ['sudo apt install htop'], 'mkfs.ext4': partition, blkid: formatted,
    umount: [...formatted, 'sudo mkdir /mnt/proba', 'sudo mount /dev/sdb1 /mnt/proba'],
    ssh: ['sudo systemctl start ssh'], smbclient: ['sudo systemctl start smbd'],
    curl: ['sudo systemctl start apache2']
  };
  for (const [key, page] of Object.entries(A.manual)) {
    const s = A.create();
    for (const line of setup[key] || []) run(s, line);
    const r = run(s, page.example);
    if (key === 'sudo') assert.equal(r.out, 'ana\n');
    else assert.equal(r.cmd, key, page.example);
    if (key === 'sort') assert.equal(r.out, '3\n10\n20\n');
    if (key === 'uniq') assert.equal(r.out, '2 bor\n1 hrast\n');
    if (key === 'exit') assert.equal(s.user, 'ucenik');
    if (key === 'echo') assert.equal(run(s, 'cat proba.txt').out, 'Lijep dan\n');
  }
});
