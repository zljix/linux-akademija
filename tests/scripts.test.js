'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['shell','access','system','security','scripts']) require('../src/'+name+'.js');
const A = globalThis.LA;
function lab(source,mode=0o644) {
  const s=A.create();
  A.put(s,'vjezba.sh',source,mode);
  function run(line,code=0) {
    const r=A.run(s,line);
    assert.equal(r.code,code,line+' -> '+r.out);
    assert.equal(s.status,r.code);
    return r;
  }
  return {s,run};
}

test('Bash čita skriptu, a izravno pokretanje provjerava i dozvolu izvršavanja',()=>{
  const {s,run}=lab('#!/bin/bash\n# dnevnik\nulaz="$1"\ngrep -F ERROR "$ulaz"');
  A.put(s,'prvi dan.log','INFO prijava\nERROR čitanje\n');
  run('./vjezba.sh "prvi dan.log"',126);
  assert.equal(run('bash vjezba.sh "prvi dan.log"').out,'ERROR čitanje\n');
  run('chmod u+x vjezba.sh');
  const r=run('./vjezba.sh "prvi dan.log"');
  assert.equal(r.cmd,'./vjezba.sh');
  assert.deepEqual(r.script,{
    path:'/home/ucenik/vjezba.sh',args:['prvi dan.log'],lint:false,
    steps:[{line:4,cmd:'grep',args:['-F','ERROR','prvi dan.log'],user:'ucenik',code:0}]
  });
  assert.equal(r.out,'ERROR čitanje\n');
  run('chmod 100 vjezba.sh');
  assert.match(run('bash vjezba.sh',1).out,/Permission denied/);
  assert.match(run('./vjezba.sh',126).out,/Permission denied/);
  assert.match(run('./Dokumenti',126).out,/Is a directory/);
  run('./nema.sh',127);
});

test('Provjera sintakse ne izvršava naredbe i provjerava obje grane',()=>{
  const {s,run}=lab('mkdir izvjestaj\ncd izvjestaj\necho "$1" > zapis\n');
  const before=JSON.stringify(s);
  assert.deepEqual(run('bash -n vjezba.sh').script,{path:'/home/ucenik/vjezba.sh',args:[],lint:true,steps:[]});
  assert.equal(JSON.stringify(s),before);
  for (const [source,line] of [
    ['if test -f "$1"; then\necho da\nelse\necho "nije zatvoreno\nfi',4],
    ['if test -e "$1"; then\necho da',1],
    ['if test -e "$1"\necho da\nfi',2],
    ['if [ -d . ]; then\nfi',2],
    ['if test -d .; then\nif test -d .; then\nls\nfi\nfi',2],
    ['else\nls\nfi',1], ['naziv=Moji podaci',1],['echo ${naziv',1],
    ['pwd |',1], ['cat >',1], ['echo "$@"',1]
  ]) {
    A.put(s,'vjezba.sh',source);
    assert.match(run('bash -n vjezba.sh',2).out,new RegExp('redak '+line+'\\b'));
  }
  assert.match(run('bash --help').out,/if test -f/);
});

test('Argumenti ostaju podaci i ne pokreću dodatne naredbe',()=>{
  const {s,run}=lab([
    'ime="$1"', 'oznaka="${ime}!"', 'echo "$oznaka"', 'echo "$0" "$#" "$2" "$9"',
    "echo '$ime' # doslovno", 'echo "$HOME" "$USER" "$SHELL"', 'echo "$nepostoji"'
  ].join('\n'));
  const arg='A; sudo id | cat > naslov $(pwd) $HOME *';
  const r=run("bash vjezba.sh '"+arg+"' B C D E F G H I");
  assert.equal(r.out,arg+'!\nvjezba.sh 9 B I\n$ime\n/home/ucenik ucenik /bin/bash\n\n');
  assert.equal(s.fs[A.path(s,'naslov')],undefined);
  run('echo "$ime"',2);
  run('bash vjezba.sh 1 2 3 4 5 6 7 8 9 10',2);
});

test('Uvjeti, status, cjevovod, čitanje i dopisivanje izvještaja',()=>{
  const {s,run}=lab([
    'if [ -r "$1" ]; then', 'grep -F ERROR < "$1" | wc -l > "$2"',
    'echo "kraj" >> "$2"', 'else', 'echo "Nedostupno: $1"', 'fi',
    'if test -f "$2"','then','cat "$2"','fi'
  ].join('\n'));
  A.put(s,'pon.log','ERROR 42\nOK\nERROR 44\n');
  const r=run('bash vjezba.sh pon.log "rezultat 1"');
  assert.equal(r.out,'2\nkraj\n');
  assert.deepEqual(r.script.steps.map(t=>t.cmd),['test','grep','wc','echo','test','cat']);
  assert.equal(A.read(s,'rezultat 1'),r.out);
  const unreadable=run('bash vjezba.sh /root/tajno nedostupno');
  assert.equal(unreadable.out,'Nedostupno: /root/tajno\n');
  assert.deepEqual(unreadable.script.steps.map(t=>t.code),[1,0,1]);
  assert.equal(s.fs[A.path(s,'nedostupno')],undefined);
  A.put(s,'vjezba.sh','test -e nema\necho $?\ngrep -F NEMA pon.log\n');
  assert.equal(run('bash vjezba.sh',1).out,'1\n');
});

test('Prazna putanja i izostavljeni argument daju neistinit uvjet bez dijagnostike',()=>{
  const {run}=lab('if test -f "$1"; then\ncat "$1"\nelse\necho "Zadaj datoteku."\nfi');
  assert.equal(run('test -f ""',1).out,'');
  assert.equal(run('bash vjezba.sh').out,'Zadaj datoteku.\n');
  assert.equal(run('bash vjezba.sh ""').out,'Zadaj datoteku.\n');
});

test('Radni direktorij, maska i korisnik vrijede za vrijeme izvođenja',()=>{
  const {s,run}=lab('pwd\nwhoami');
  assert.equal(run('bash vjezba.sh').out,'/home/ucenik\nucenik\n');
  A.put(s,'/tmp/test.sh',[
    '#!/usr/bin/env bash','cd "$HOME"','echo "$USER" "$PWD"','umask 077','touch privatno'
  ].join('\n'),0o755);
  assert.equal(run('sudo -u ana /tmp/test.sh').out,'ana /home/ana\n');
  assert.equal(s.fs['/home/ana/privatno'].owner,'ana');
  assert.equal(s.fs['/home/ana/privatno'].mode,0o600);
  assert.equal(s.user,'ucenik');
  assert.equal(s.cwd,'/home/ucenik');
  assert.equal(s.oldpwd,undefined);
  assert.equal(s.umask,0o022);
});

test('Skripta stvara arhivu i kontrolni zbroj u virtualnom sustavu',()=>{
  const {s,run}=lab('mkdir -p arhive\ntar -cf "$1" pon.log uto.log\nsha256sum "$1" > "$1.sha256"');
  A.put(s,'pon.log','INFO\n');
  A.put(s,'uto.log','ERROR\n');
  const line='bash vjezba.sh arhive/jutro.tar';
  const replay=JSON.parse(JSON.stringify(s));
  const result=run(line);
  assert.deepEqual(A.run(replay,line),result);
  assert.deepEqual(replay,s);
  assert.equal(run('tar -tf arhive/jutro.tar').out,'pon.log\nuto.log\n');
  assert.equal(A.read(s,'arhive/jutro.tar.sha256'),run('sha256sum arhive/jutro.tar').out);
});

test('Nema rekurzije, izvođenja proizvoljnog koda ni djelomičnog zapisa pri pogrešci',()=>{
  const {s,run}=lab('');
  for (const line of ['bash vjezba.sh','./vjezba.sh','cat pozdrav.txt | sudo id','eval ls','echo $(pwd)',
    'echo `whoami`','echo ok; ls','rm pozdrav.txt','$1','while true','cd ~ | pwd']) {
    A.put(s,'vjezba.sh','echo promjena > pozdrav.txt\n'+line);
    const before=A.read(s,'pozdrav.txt');
    assert.match(run('bash vjezba.sh echo',2).out,/redak 2/);
    assert.equal(A.read(s,'pozdrav.txt'),before);
  }
  A.put(s,'vjezba.sh','mkdir proba\ncd proba\necho x > zapis\ncat nema');
  assert.match(run('bash vjezba.sh',1).out,/redak 4/);
  assert.equal(s.fs[A.path(s,'proba')],undefined);
  assert.equal(s.cwd,'/home/ucenik');
});

test('Ograničen broj redaka i veličina podataka',()=>{
  const {s,run}=lab('# komentar\n'+'echo x\n'.repeat(40));
  assert.equal(run('bash vjezba.sh').out,'x\n'.repeat(40));
  A.put(s,'vjezba.sh','echo x\n'.repeat(41));
  assert.match(run('bash -n vjezba.sh',2).out,/40/);
  A.put(s,'vjezba.sh','x="$1"\ny="$x$x$x$x"');
  assert.match(run('bash vjezba.sh '+ 'a'.repeat(1100),2).out,/4 KiB/);
  A.put(s,'velika','ž'.repeat(20000));
  A.put(s,'vjezba.sh','cat velika\ncat velika');
  assert.match(run('bash vjezba.sh',2).out,/64 KiB/);
});
