'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['shell','access','system','security','workshops','labJournal'])require('../src/'+name+'.js');
const A=globalThis.LA,W=A.Work,w=A.workshops.find(l=>l.id==='W10');
const steps=w.phases.flatMap(p=>p.tasks);
const execute=(s,[line])=>A.run(s,line);
function prepare(count=0){
  const s=A.create(),run=line=>A.run(s,line);
  w.setup(s);
  const tryLine=(i,line)=>steps[i].check(s,run(line));
  for(let i=0;i<count;i++)assert.equal(tryLine(i,steps[i].solution[0]),true,steps[i].goal);
  return {s,run,tryLine,verify:()=>w.verify.map(v=>v.check(s))};
}

test('W10 · 90 minuta, svi primjeri, 12 zadataka i ponovljiva predaja',()=>{
  const {s,run,verify}=prepare(),rec=W.record();
  assert.deepEqual(w.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  assert.deepEqual(verify(),[false,false]);
  for(const [i,p] of w.phases.entries()){
    const isolated=structuredClone(s);
    for(const line of p.example){
      const r=A.run(isolated,line);
      assert.equal(r.code,0,line);
      assert.ok(r.out.trim(),line);
    }
    for(const t of p.tasks){
      const copy=structuredClone(s);
      assert.equal(t.check(copy,A.run(copy,'echo "P17 treba provjeriti"')),false,t.goal);
      const r=run(t.solution[0]);
      assert.equal(r.code,0,t.goal);
      assert.equal(t.check(s,r),true,t.goal);
      rec.log.push([r.line,12]);
    }
    if(i===0)rec.log.push({step:'prediction',choice:0});
    if(i===2)rec.log.push({step:'compare',choice:0},{step:'compare',choice:w.predict.answer});
  }
  assert.deepEqual(verify(),[true,true]);
  rec.log.push({step:'finish',choice:w.finish.answer});
  W.validate(rec,assert.ok);
  const replay=W.replay(w,JSON.parse(JSON.stringify(rec)),execute);
  assert.equal(W.gate(replay.z),'complete');
  assert.equal(W.score(replay.z),100);
  assert.deepEqual(replay.s,s);
  assert.equal(replay.z.trail.length,12);
  assert.equal(replay.z.trail[3].out,'7\n');
  assert.equal(replay.z.trail[5].out,'2\n');
  assert.match(replay.z.trail[7].out,/P18 .*nije uspio[\s\S]*P18 .*potvrđen/);
  assert.match(replay.z.trail[9].out,/P17 CEKA[\s\S]*P18 ZAVRSENO/);
  run('ls');run('pwd');
  assert.deepEqual(verify(),[true,true]);
});

test('W10 · važni su stvarni filtri i izvor podataka u cjevovodu',()=>{
  const {tryLine,run}=prepare();
  assert.equal(tryLine(0,'journalctl'),false);
  assert.equal(tryLine(0,'journalctl --no-pager -b'),true);
  assert.equal(tryLine(1,'journalctl -n 2'),false); // Same two rows, wrong selection.
  assert.equal(tryLine(1,'journalctl -n 2 -b -t ispis'),true);
  assert.equal(tryLine(2,'journalctl -t ispis -p warning'),false);
  assert.equal(tryLine(2,'journalctl -t ispis --no-pager'),true);
  assert.equal(tryLine(3,'echo 7'),false);
  assert.equal(tryLine(3,'journalctl -n 7 | wc -l'),false);
  run('journalctl -t ispis > prije.log');
  assert.equal(tryLine(3,'journalctl -t ispis | wc -l prije.log'),false);
  assert.equal(tryLine(3,'journalctl -b -t ispis | wc -l'),true);
  assert.equal(tryLine(4,'journalctl -p warning'),false);
  assert.equal(tryLine(4,'journalctl -p err -t ispis'),false);
  assert.equal(tryLine(4,'journalctl -p 4 -t ispis'),true);
  assert.equal(tryLine(5,'journalctl -p err | wc -l'),false); // Wrong two rows.
  assert.equal(tryLine(5,'journalctl -p 4 --no-pager -t ispis | wc -l'),true);
  assert.equal(tryLine(6,'journalctl -t skener -p err'),false);
  assert.equal(tryLine(6,'journalctl -p 3 -t ispis'),true);
});

test('W10 · uspješan naknadni ispis i posao na čekanju imaju različite dokaze',()=>{
  const {tryLine,run}=prepare(7);
  assert.equal(tryLine(7,'journalctl -t ispis -p err | grep P18'),false);
  assert.equal(tryLine(7,'journalctl -t ispis | grep P17'),false);
  assert.equal(tryLine(7,'journalctl -t ispis | grep -i p18'),true);
  assert.equal(tryLine(8,'journalctl -t ispis | grep P18 > cekanje.log'),false);
  assert.equal(tryLine(8,'journalctl -t ispis -p warning | grep P17 > cekanje.log'),false);
  assert.equal(tryLine(8,'journalctl -t ispis | grep P17 >> cekanje.log'),false);
  run('journalctl -t ispis > ispis.log');
  assert.equal(tryLine(8,'grep P17 ispis.log > cekanje.log'),false);
  assert.equal(tryLine(8,'journalctl -t ispis | grep P17 ispis.log > cekanje.log'),false);
  assert.equal(tryLine(8,'journalctl -t ispis | grep P17 > ./cekanje.log'),true);
  assert.equal(tryLine(9,'cat /srv/red.txt'),false);
  run('cp /srv/red.txt red.txt');
  assert.equal(tryLine(9,'cat cekanje.log red.txt'),false);
  assert.equal(tryLine(9,'cat /srv/red.txt ./cekanje.log'),true);
});

test('W10 · vjerodostojan izvor bilješke, redoslijed i popravak stanja',()=>{
  const {tryLine,run,verify}=prepare(10);
  const record=steps[10].solution[0];
  assert.deepEqual(verify(),[true,false]);
  assert.equal(tryLine(10,'sudo '+record),false);
  assert.equal(tryLine(10,'logger -t dezurstvo -p err P17 treba provjeriti'),false);
  assert.equal(tryLine(10,'logger -t dezurstvo -p warning P18 treba provjeriti'),false);
  assert.equal(tryLine(10,'logger -p user.warning -t dezurstvo P17 treba provjeriti'),true);
  assert.equal(tryLine(10,'logger -t drugo -p warning P17 treba provjeriti'),false);
  assert.equal(tryLine(11,'journalctl -t dezurstvo -n 1'),false);
  assert.equal(tryLine(11,'journalctl -n 1 -t dezurstvo -p 4'),true);
  run('echo izmijenjeno >> cekanje.log');
  assert.deepEqual(verify(),[false,true]);
  run(steps[8].solution[0]);
  run('logger -t dezurstvo -p info Zastarjelo');
  assert.deepEqual(verify(),[true,false]);
  run(record);
  assert.deepEqual(verify(),[true,true]);
  run('sudo mv /srv/red.txt /srv/stari.txt');
  assert.deepEqual(verify(),[false,true]);
  run('sudo mv /srv/stari.txt /srv/red.txt');
  assert.deepEqual(verify(),[true,true]);
});
