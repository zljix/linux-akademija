'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const part of ['shell','access','system','security','workshops','labAccounts'])require('../src/'+part+'.js');
const A=globalThis.LA, W=A.Work, lab=A.workshops.find(w=>w.id==='W9');
const article='/srv/novine/proba.txt', advert='/srv/novine/oglas.txt';
const title='/srv/izdanje/broj.txt', lead='/srv/izdanje/uvod.txt';
const rename='sudo -u marko mv '+article+' '+advert;
const exercise=i=>W.problem(lab,i);

function prepare(count=0){
  const s=A.create();
  lab.setup(s);
  const run=line=>A.run(s,line);
  const check=(i,line)=>exercise(i).check(s,run(line));
  const result=()=>lab.verify.map(v=>v.check(s));
  for(let i=0;i<count;i++){
    const t=exercise(i);
    const r=t.solution.map(run).at(-1);
    assert.equal(t.check(s,r),true,t.goal+' '+r.out);
  }
  return {s,run,check,result};
}

test('W9 · izvedba svih primjera, obaju pokusa i cijelog dvosata iz zapisa',()=>{
  const {s,run,result}=prepare();
  assert.deepEqual(result(),[false,false]);
  assert.deepEqual(lab.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  const rec=W.record();
  let i=0;
  for(const phase of lab.phases){
    const demo=structuredClone(s);
    for(const line of phase.example){
      const r=A.run(demo,line);
      assert.equal(r.code,0,line);
      assert.ok(r.out.trim(),line);
    }
    for(const t of phase.tasks){
      const mock=structuredClone(s);
      assert.equal(t.check(mock,A.run(mock,'echo "Permission denied"')),false,t.goal);
      for(const [k,line] of t.solution.entries()){
        const r=run(line);
        rec.log.push([line,12]);
        assert.equal(t.check(s,r),k===t.solution.length-1,line);
      }
      i++;
      if(i===2)rec.log.push({step:'prediction',choice:(lab.predict.answer+1)%3});
      if(i===6)rec.log.push({step:'compare',choice:lab.predict.answer});
    }
  }
  rec.log.push({step:'finish',choice:lab.finish.answer});
  const replay=W.replay(lab,JSON.parse(JSON.stringify(rec)),(s,[line])=>A.run(s,line));
  assert.equal(replay.z.i,12);
  assert.deepEqual(replay.z.trail.map(e=>e.code),[0,0,1,0,1,1,0,0,0,1,1,0]);
  assert.equal(W.gate(replay.z),'complete');
  assert.equal(W.score(replay.z),100);
  assert.deepEqual(replay.s,s);
  run('ls');run('pwd');
  assert.deepEqual(result(),[true,true]);
});

test('W9 · provjerava identitet naredbe, dopušta istovjetne putanje i čuva tekst oglasa',()=>{
  const {run,check,s}=prepare();
  assert.equal(check(0,'id marko'),false);
  assert.equal(check(0,'sudo -u marko id ana'),false);
  assert.equal(check(0,'sudo -u marko id'),true);
  assert.equal(check(1,'sudo ls -ld /srv/novine '+article),false);
  assert.equal(check(1,'sudo -u marko ls -ld /srv/novine'),false);
  assert.equal(check(1,'sudo -u marko ls -l -d /srv/./novine/proba.txt /srv/novine/'),true);
  assert.equal(check(2,'sudo -u marko test -w /srv/novine/nema.txt'),false);
  assert.equal(check(2,'sudo -u marko test -w '+article+' propust'),false);
  assert.equal(check(2,'sudo -u marko test -w '+article),true);
  const before=structuredClone(s.fs[article]);
  assert.equal(check(3,'sudo -u marko cp '+article+' '+advert),false);
  run('sudo -u marko rm '+advert);
  assert.equal(check(3,'sudo -u ana mv '+article+' '+advert),false);
  run('sudo -u ana mv '+advert+' '+article);
  assert.equal(check(3,rename),true);
  assert.deepEqual(s.fs[advert],before);
  run('sudo -u ana mv '+advert+' '+article);
  assert.equal(check(4,'sudo -u marko test -w '+article),false);
  run('sudo chmod 750 /srv/novine');
  assert.equal(check(4,'sudo -u marko test -w '+article),true);
  assert.equal(check(5,'sudo -u marko mv '+article+' /srv/novine/krivo.txt'),false);
  assert.equal(check(5,'sudo -u marko mv '+article+' '+advert+' < /srv/novine'),false);
  assert.equal(check(5,rename),true);
  assert.deepEqual(s.fs[article],before);
  assert.equal(s.fs[advert],undefined);
});

test('W9 · preširoka prava, pogrešan račun i pogrešna datoteka ne zamjenjuju traženu provjeru',()=>{
  const {run,check}=prepare(6);
  run('sudo useradd -m -G sudo nina');
  assert.equal(check(6,'sudo -u nina id'),false);
  run("sudo usermod -G '' nina");
  assert.equal(check(6,'sudo -u nina id'),true);
  run('sudo chmod 755 /srv/izdanje');
  assert.equal(check(7,'sudo -u nina ls -l /srv/izdanje'),false);
  run('sudo chgrp nina /srv/izdanje');
  run('sudo chmod g+rx,o-rx /srv/izdanje');
  assert.equal(check(7,'sudo -u nina ls /srv/izdanje'),false);
  assert.equal(check(7,'sudo -u nina ls -la /srv/izdanje/'),true);
  run('sudo chmod 644 '+title);
  assert.equal(check(8,'sudo -u nina cat '+title),false);
  run('sudo chmod 640 '+title);
  run('sudo chgrp nina '+title);
  assert.equal(check(8,'sudo cat '+title),false);
  assert.equal(check(8,'sudo -u nina cat '+title),true);
  assert.equal(check(9,'sudo -u marko touch /srv/izdanje/nova.txt'),false);
  assert.equal(check(9,'sudo -u nina touch /srv/izdanje/krivo.txt'),false);
  assert.equal(check(9,'sudo -u nina touch /srv/izdanje/nova.txt'),true);
  assert.equal(check(10,'sudo -u nina cat /srv/izdanje/nepoznato.txt'),false);
  assert.equal(check(10,'sudo -u nina cat '+lead),true);
  run('sudo chmod 644 '+lead);
  assert.equal(check(11,'sudo -u nina cat '+lead),false);
  run('sudo chmod 640 '+lead);
  run('sudo chgrp nina '+lead);
  assert.equal(check(11,'sudo -u nina cat '+lead),true);
});

test('W9 · završna provjera odbija oštećeni primjerak, dodatne ovlasti ili neovlaštenog čitatelja i prihvaća popravak',()=>{
  const {run,result}=prepare(12);
  run('sudo chmod g+w /srv/novine');
  assert.deepEqual(result(),[false,true]);
  run('sudo chmod g-w /srv/novine');
  run('sudo usermod -aG sudo nina');
  assert.deepEqual(result(),[true,false]);
  run("sudo usermod -G '' nina");
  run('sudo usermod -aG nina iva');
  assert.deepEqual(result(),[true,false]);
  run("sudo usermod -G '' iva");
  run('sudo cp '+title+' sacuvano.txt');
  run('sudo cp '+lead+' '+title);
  assert.deepEqual(result(),[true,false]);
  run('sudo cp sacuvano.txt '+title);
  assert.deepEqual(result(),[true,true]);
  run('sudo chmod 660 '+lead);
  assert.deepEqual(result(),[true,false]);
  run('sudo chmod 640 '+lead);
  assert.deepEqual(result(),[true,true]);
});
