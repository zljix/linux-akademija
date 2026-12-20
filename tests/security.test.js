'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
for(const part of ['shell','access','system','security','sis']) require('../src/'+part+'.js');
const A=globalThis.LA;
function lab(n){
  const lesson=A.lessons[n-1],s=A.create();
  lesson.setup(s);
  return {s,lesson,run:line=>A.run(s,line)};
}
test('SIS · 15 razina / 75 zadataka, primjeri i provjere pokušaja',()=>{
  assert.equal(A.lessons.length,15);
  for(let n=1;n<=15;n++){
    const {s,lesson,run}=lab(n);
    const demo=A.run(structuredClone(s),lesson.example);
    assert.equal(demo.code,0,lesson.id+' '+demo.out);
    assert.equal(lesson.tasks.length,5);
    assert.ok(lesson.quiz.options[lesson.quiz.answer]);
    for(const t of lesson.tasks){
      for(const line of ['pwd','echo 1','echo "Permission denied"','echo "FAILED"','echo "Status: active"']){
        const sim=structuredClone(s);
        assert.ok(!t.check(sim,A.run(sim,line)),lesson.id+' '+t.goal+' '+line);
      }
      t.solution.forEach((line,i)=>{
        const result=run(line);
        assert.equal(!!t.check(s,result),i===t.solution.length-1,lesson.id+' '+line+' '+result.out);
      });
    }
  }
});
test('SIS · usporedba sažetaka lokalnih UTF-8 dokumenata s ugrađenom knjižnicom',()=>{
  const {s,run}=lab(5);
  for(const text of ['','OK\n','Hrvatski čćđšž\n🐧\n','x'.repeat(65536)]){
    A.put(s,'test.txt',text);
    const expected=createHash('sha256').update(text).digest('hex');
    assert.equal(run('sha256sum test.txt').out,expected+'  test.txt\n');
  }
  run('sha256sum zapis.txt > popis');
  run('chmod 600 zapis.txt');
  assert.equal(run('sha256sum -c popis').code,0);
  run('echo novost > zapis.txt');
  assert.equal(run('sha256sum -c popis').code,1);
  run('rm zapis.txt');
  assert.equal(run('sha256sum -c popis').results[0].unreadable,true);
  assert.notEqual(run('sha256sum -c pozdrav.txt').code,0);
});
test('SIS · račun bez prava čitanja ne može računati sažetak zaštićene datoteke',()=>{
  const {run}=lab(4);
  assert.notEqual(run('sudo -u marko sha256sum /srv/nacrt.txt').code,0);
  run('setfacl -m u:marko:r-- /srv/nacrt.txt');
  assert.equal(run('sudo -u marko sha256sum /srv/nacrt.txt').code,0);
  assert.notEqual(run('sudo -u ana sha256sum /srv/nacrt.txt').code,0);
});
test('SIS · simulacija GnuPG-a ograničena je na zadani primjer i nema prepisivanja',()=>{
  const {run}=lab(6);
  assert.notEqual(run('gpg -c pozdrav.txt').code,0);
  assert.notEqual(run('gpg -c poruka.txt --passphrase').code,0);
  assert.match(run('gpg -c poruka.txt').out,/Simulacija/);
  assert.notEqual(run('gpg -o poruka.txt -d poruka.txt.gpg').code,0);
  assert.equal(run('cat poruka.txt').out,'Radionica je u petak.\n');
});
test('SIS · lokalni odgovor, vidljivost servisa i pravila odvojene su provjere',()=>{
  const {s,run}=lab(13);
  assert.ok(run('curl http://localhost').code);
  assert.ok(run('curl http://host.invalid').code);
  assert.ok(run('ufw allow 80/tcp').code);
  assert.ok(run('sudo ufw allow 65536/tcp').code);
  assert.equal(run('sudo systemctl start apache2').code,0);
  assert.match(run('sudo ss -ltnp').out,/apache2/);
  assert.equal(run('sudo ufw delete allow 80/tcp').code,0);
  assert.equal(s.ufw.rules.length,0);
  assert.equal(run('curl http://localhost').code,0);
  assert.doesNotMatch(run('ss -ltnp').out,/apache2/);
});
test('SIS · dnevnik podržava oznake i prioritete uz ograničenje memorije',()=>{
  const {s,run}=lab(10);
  for(let i=0;i<110;i++) run('logger -t SIS sekvenca'+i);
  assert.equal(s.journal.length,100);
  assert.equal(run('journalctl -p warning -t SIS').out,'-- No entries --\n');
  run('logger -p err -t SIS proba');
  assert.match(run('journalctl -p warning -t SIS').out,/proba/);
  assert.ok(run('journalctl -p nepoznato').code);
});
