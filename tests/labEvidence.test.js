'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const k of ['shell','access','system','security','workshops','labEvidence']) require('../src/'+k);
const A=globalThis.LA, W=A.Work, w=A.workshops.find(l=>l.id==='W17');
const tasks=w.phases.flatMap(p=>p.tasks);
const draft='/srv/kino/izvoz.sha256', approved='/srv/kino/odobreno.sha256';
const simulate=(s,[line])=>A.run(s,line);
function prepare(count=0){
  const s=A.create();
  w.setup(s);
  const run=line=>A.run(s,line), verify=()=>w.verify.map(v=>v.check(s));
  const attempt=(i,line)=>tasks[i].check(s,run(line));
  for(let i=0;i<count;i++){
    const commands=tasks[i].solution;
    for(const [j,line] of commands.entries())assert.equal(attempt(i,line),j===commands.length-1,line);
  }
  return {s,run,verify,attempt};
}
test('W17 · dvosat, primjeri, dokazi iz oba pokusa i ponovljiva predaja',()=>{
  const {s,run,verify}=prepare(),rec=W.record();
  assert.deepEqual(w.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  assert.deepEqual(verify(),[false,false]);
  for(const [index,p] of w.phases.entries()){
    const demo=structuredClone(s);
    for(const line of p.example)assert.equal(A.run(demo,line).code,0,line);
    for(const t of p.tasks){
      const copy=structuredClone(s);
      assert.equal(t.check(copy,A.run(copy,'echo "blok.txt: OK"')),false,t.goal);
      for(const [i,line] of t.solution.entries()){
        const result=run(line);
        assert.equal(t.check(s,result),i===t.solution.length-1,line);
        rec.log.push([line,12]);
      }
    }
    if(index===0)rec.log.push({step:'prediction',choice:0});
    if(index===2)rec.log.push({step:'compare',choice:2},{step:'compare',choice:w.predict.answer});
  }
  assert.deepEqual(verify(),[true,true]);
  rec.log.push(['pwd',12],['ls -l ~/zateceno',12],{step:'finish',choice:0},{step:'finish',choice:w.finish.answer});
  W.validate(rec,assert.ok);
  const replay=W.replay(w,JSON.parse(JSON.stringify(rec)),simulate);
  assert.equal(W.gate(replay.z),'complete');
  assert.equal(W.score(replay.z),100);
  assert.equal(replay.z.trail.length,12);
  for(const i of [3,7,11])assert.equal(replay.z.trail[i].out,'blok.txt: OK\nodjava.txt: OK\n');
  for(const i of [5,10]){
    assert.equal(replay.z.trail[i].code,1);
    assert.equal(replay.z.trail[i].out,'blok.txt: FAILED\nodjava.txt: OK\n');
  }
  assert.deepEqual(replay.s,s);
});

test('W17 · pouzdan izvor, oba prava pristupa i imenovane liste',()=>{
  const {run,attempt}=prepare();
  assert.equal(attempt(0,'sudo cat /srv/kino/primopredaja.txt'),false);
  assert.equal(attempt(0,'cat -n /srv/kino/primopredaja.txt'),true);
  assert.equal(attempt(1,'ls -l /srv/kino '+draft+' '+approved),false);
  assert.equal(attempt(1,'ls -ld /srv/kino '+draft),false);
  assert.equal(attempt(1,'ls -l -d '+approved+' /srv/kino '+draft),true);
  assert.equal(attempt(2,'cat '+approved),false);
  assert.equal(attempt(2,'sha256sum '+draft),false);
  assert.equal(attempt(2,'cat '+draft+' > snimka'),false);
  assert.equal(run('echo promjena > '+draft).code,1);
  assert.equal(run('mv '+approved+' /tmp/ime').code,1);
  assert.equal(run('cp '+draft+' lokalno.sha256').code,0);
  assert.equal(attempt(3,'sha256sum -c lokalno.sha256'),false);
  assert.equal(attempt(3,'sha256sum -c /srv/kino/proba.sha256'),false);
  assert.equal(attempt(3,'sha256sum --check /srv/kino/./izvoz.sha256'),true);
  assert.equal(attempt(4,'cat '+draft),false);
  assert.equal(attempt(4,'cat '+approved),true);
});

test('W17 · nečitljiva, nestala ili proizvoljno izmijenjena datoteka ne predstavlja zatečeno stanje',()=>{
  const {run,attempt}=prepare(5);
  const check='sha256sum -c '+approved;
  assert.equal(attempt(5,'sha256sum -c '+draft),false);
  run('chmod 000 blok.txt');
  assert.match(run(check).out,/FAILED open or read/);
  assert.equal(attempt(5,check),false);
  run('chmod 644 blok.txt');
  run('mv blok.txt drugi.txt');
  assert.equal(attempt(5,check),false);
  run('echo Nepoznat > blok.txt');
  assert.match(run(check).out,/blok\.txt: FAILED\nodjava\.txt: OK/);
  assert.equal(attempt(5,check),false);
  run('mv drugi.txt blok.txt');
  assert.equal(attempt(5,check),true);
});

test('W17 · dvije radnje kopiranja, provjera stvarne putanje i oporavak iz zaštićenih tekstova',()=>{
  const {run,attempt,verify}=prepare(6);
  assert.equal(attempt(6,'cp odjava.txt ../zateceno'),false);
  assert.equal(attempt(6,'cp blok.txt ../zateceno/blok.txt'),true);
  assert.deepEqual(verify(),[false,true]);
  assert.equal(attempt(7,'sha256sum -c '+draft),false); // Same content, wrong directory.
  run('cd ../zateceno');
  assert.equal(attempt(7,'sha256sum --check '+draft),true);
  assert.equal(attempt(8,'cat blok.txt ../kino/blok.txt'),false);
  assert.equal(attempt(8,'cat /srv/kino/odobreno/blok.txt ./blok.txt'),true);
  assert.equal(attempt(9,'cp /srv/kino/odobreno/blok.txt .'),false);
  assert.deepEqual(verify(),[false,false]);
  run('cp /srv/kino/izvoz/blok.txt .');
  assert.equal(attempt(9,'cp /srv/kino/odobreno/blok.txt ../kino/blok.txt'),true);
  assert.equal(attempt(10,'sha256sum -c '+draft),false);
  assert.equal(attempt(10,'sha256sum -c '+approved),true);
  assert.equal(attempt(11,'sha256sum -c '+approved),false);
  run('cd /srv/kino/odobreno');
  assert.equal(attempt(11,'sha256sum -c '+approved),false);
  run('cd ~/kino');
  assert.equal(attempt(11,'sha256sum --check '+approved),true);
  assert.deepEqual(verify(),[true,true]);
});

test('W17 · završne provjere odvojeno otkrivaju oštećenje i promjenu zaštite popisa',()=>{
  const {run,verify}=prepare(12);
  for(const line of ['ls','pwd','cd /tmp']){run(line);assert.deepEqual(verify(),[true,true])}
  for(const [folder,source,manifest,expected] of [
    ['~/kino','/srv/kino/odobreno',approved,[false,true]],
    ['~/zateceno','/srv/kino/izvoz',draft,[true,false]]
  ]){
    for(const name of ['blok.txt','odjava.txt']){
      run('echo Izmjena > '+folder+'/'+name);
      assert.deepEqual(verify(),expected);
      run('cp '+source+'/'+name+' '+folder+'/');
      assert.deepEqual(verify(),[true,true]);
    }
    run('sudo chmod 666 '+manifest);
    assert.deepEqual(verify(),expected);
    run('sudo chmod 444 '+manifest);
    assert.deepEqual(verify(),[true,true]);
  }
  run('sudo chmod 777 /srv/kino');
  assert.deepEqual(verify(),[false,false]);
  run('sudo chmod 555 /srv/kino');
  assert.deepEqual(verify(),[true,true]);
  run('sudo cp '+draft+' '+approved);
  assert.deepEqual(verify(),[false,true]);
});
