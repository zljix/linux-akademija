'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/shell.js');
require('../src/access.js');
const { LA } = globalThis;
function lab() {
  const s = LA.create();
  function run(line, code=0) {
    const r=LA.run(s,line);
    assert.equal(r.code,code,line+' -> '+r.out);
    assert.equal(s.status,r.code);
    return r;
  }
  return {s,run};
}

test('Putanje, navodnici, varijable i vidljivost skrivenih stavki', () => {
  const {s,run}=lab();
  run('mkdir -p "Moji radovi"/OS');
  run('cd Moji\\ radovi/OS');
  assert.equal(s.cwd,'/home/ucenik/Moji radovi/OS');
  run('touch .skriveno');
  assert.equal(run('ls').out,'');
  assert.match(run('ls -la').out,/-rw-r--r--.*\.skriveno/);
  assert.equal(run('echo "$HOME" "$USER"').out,'/home/ucenik ucenik\n');
  assert.equal(run("echo '$USER|>' # nije naredba").out,'$USER|>\n');
  run('cd ~');
  assert.equal(run('cd -').out,'/home/ucenik/Moji radovi/OS\n');
  run('cd ../../../../../../../');
  assert.equal(s.cwd,'/');
  run('cd');
  assert.equal(s.cwd,'/home/ucenik');
  assert.equal(run('ls -ld /tmp').out.slice(0,10),'drwxrwxrwt');
});

test('Redoslijed cjevovoda, UTF-8 i preusmjeravanje', () => {
  const {s,run}=lab();
  run('echo Žuti > boje.txt');
  run('echo zeleni >>boje.txt');
  run('echo Žuti >>boje.txt');
  const r=run('cat boje.txt |grep -Fi žuti|wc -l >broj');
  assert.deepEqual(r.pipeline.map(x=>x.cmd),['cat','grep','wc']);
  assert.equal(r.redirect,'/home/ucenik/broj');
  assert.equal(r.out,'');
  assert.equal(LA.read(s,'broj'),'2\n');
  assert.equal(run('grep -n zeleni boje.txt').out,'2:zeleni\n');
  assert.equal(run('wc -lwmc <boje.txt').out,'3 3 17 19\n');
  assert.equal(run('sort boje.txt | uniq | wc -l').out,'2\n');
  assert.equal(run('head -n 2 boje.txt | tail -1').out,'zeleni\n');
  assert.equal(run("grep -F nepostojece boje.txt",1).out,'');
  assert.equal(run('echo $?').out,'1\n');
  assert.equal(run('echo $?').out,'0\n');
  run('echo -n kraj >boje.txt');
  assert.equal(run('cat boje.txt').out,'kraj');
  assert.equal(run('wc -l <boje.txt').out,'0\n');
  assert.equal(run('echo -e "A\\nB"|tail -n1').out,'B\n');
});

test('Premještanje i kopiranje ne miješaju slične nazive', () => {
  const {s,run}=lab();
  run('mkdir -p rad/os radovi');
  run('echo tekst >rad/os/z.txt');
  run('cp -r rad kopija');
  run('mv kopija/os radovi');
  assert.equal(run('find radovi -type f -name "*.txt"').out,'radovi/os/z.txt\n');
  run('echo novo > rad/os/z.txt');
  assert.equal(run('cat radovi/os/*.txt').out,'tekst\n');
  run('cp -r rad rad/os',1);
  run('rmdir rad',1);
  run('rm -r rad');
  run('rmdir kopija');
  assert.equal(s.fs['/home/ucenik/rad'],undefined);
  assert.equal(run('cat radovi/os/z.txt').out,'tekst\n');
  run('rm -rf /',1);
  run('rm -r .',1);
  run('touch a b');
  run('cp a b radovi');
  assert.equal(run("find radovi -name '?' -type f").out,'radovi/a\nradovi/b\n');
});

test('Učinkovite dozvole, setgid, identitet i preusmjeravanje u izvornoj ljusci', () => {
  const {s,run}=lab();
  run('sudo mkdir /srv/tim');
  run('sudo chown ana:projekt /srv/tim');
  run('sudo chmod 2770 /srv/tim');
  run('su - ana');
  run('umask 002');
  run('echo test > /srv/tim/rezultat');
  run('mkdir /srv/tim/nova');
  assert.equal(s.fs['/srv/tim/rezultat'].group,'projekt');
  assert.equal(LA.mode(s.fs['/srv/tim/rezultat']),'-rw-rw-r--');
  assert.equal(LA.mode(s.fs['/srv/tim/nova']),'drwxrwsr-x');
  run('exit');
  const r=run('sudo -u marko cat /srv/tim/rezultat');
  assert.equal(r.user,'marko');
  assert.equal(r.cmd,'cat');
  assert.equal(r.out,'test\n');
  assert.equal(s.user,'ucenik');
  run('sudo -u marko echo zapis > /srv/tim/rezultat',1);
  run('sudo -u iva cat /srv/tim/rezultat',1);
  run('sudo -u ana chmod 600 /srv/tim/rezultat');
  run('sudo -u marko cat /srv/tim/rezultat',1);
  run('sudo -u marko rm /srv/tim/rezultat');
  assert.equal(s.fs['/srv/tim/rezultat'],undefined);
  run('sudo -u ana touch /tmp/zapis');
  run('sudo -u marko rm /tmp/zapis',1);
});

test('Nano otvara tekst i putanju bez spremanja, clear ne briše disk', () => {
  const {s,run}=lab();
  const r=run('nano pozdrav.txt');
  assert.deepEqual(r.editor,{path:'/home/ucenik/pozdrav.txt',text:'Dobro došli u Linux Akademiju!\n',user:'ucenik'});
  assert.equal(run('nano nova').editor.text,'');
  assert.equal(s.fs['/home/ucenik/nova'],undefined);
  assert.equal(run('clear').clear,true);
  assert.equal(LA.read(s,'pozdrav.txt'),r.editor.text);
  run('sudo -u iva nano pozdrav.txt',1);
});

test('Nevaljana sintaksa, nepodržane naredbe i uvjeti pogreške čuvaju disk', () => {
  const {s,run}=lab();
  const before=JSON.stringify(s.fs);
  for (const line of ['echo a >','echo a |','echo a && echo b','echo $(id)','echo `whoami`','cat "pozdrav.txt','echo echo\nid']) run(line,2);
  for (const line of ['__proto__','constructor','nepostoji']) run(line,127);
  run('cat nema > pozdrav.txt',1);
  run('touch nov /root/nov',1);
  run('echo x | nema',127);
  run('echo '+'x'.repeat(2048),1);
  assert.equal(JSON.stringify(s.fs),before);
  LA.put(s,'/home/ucenik/max','x'.repeat(65536));
  run('echo x >> max',1);
  assert.equal(LA.read(s,'max').length,65536);
});

test('Montirana putanja ostaje na istome mjestu', () => {
  const {s,run}=lab();
  run('sudo mkdir -p /mnt/pokus/disk');
  s.disk={mount:'/mnt/pokus/disk'};
  run('sudo mv /mnt/pokus /mnt/nova',1);
  run('sudo rm -r /mnt/pokus',1);
  run('sudo rmdir /mnt/pokus/disk',1);
  assert.equal(s.fs[s.disk.mount].type,'dir');
});

test('Odredište se otvara prije promjene direktorija i primjene umaska na novu datoteku', () => {
  const {s,run}=lab();
  const r=run('cd Dokumenti > izlaz');
  assert.equal(r.redirect,'/home/ucenik/izlaz');
  assert.ok(s.fs[r.redirect]);
  assert.equal(s.fs[s.cwd+'/izlaz'],undefined);
  run('umask 777');
  run('echo tekst > bezprava');
  assert.equal(LA.mode(s.fs[s.cwd+'/bezprava']),'----------');
  assert.equal(run('sudo cat bezprava').out,'tekst\n');
  run('cat bezprava',1);
  run('sudo echo drugo > bezprava',1);
  run('rm bezprava/',1);
  assert.equal(run('sudo cat bezprava').out,'tekst\n');
});
