'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const m of ['shell','access','workshops','labIntro'])require('../src/'+m+'.js');
const A=globalThis.LA,W=A.Work,l=A.workshops.find(l=>l.id==='W7');
const tasks=l.phases.flatMap(p=>p.tasks);
const evaluate=s=>l.verify.map(v=>v.check(s));
const check=(s,index,line)=>tasks[index].check(s,A.run(s,line))===true;
function before(n){
  const s=A.create();
  l.setup(s);
  for(const t of tasks.slice(0,n))for(const cmd of t.solution)assert.equal(A.run(s,cmd).code,0,cmd);
  return s;
}
const simulate=(s,[cmd])=>A.run(s,cmd);

test('W7 · oba pokusa na istom radnom prostoru, primjeri i obnova iz zapisa',()=>{
  const s=before(0),rec=W.record();
  assert.deepEqual(evaluate(s),[false,false]);
  assert.deepEqual(l.phases.map(p=>p.tasks.length),[2,2,2,4,2]);
  assert.deepEqual(l.phases.map(p=>p.minutes),[15,15,15,25,20]);
  let i=0;
  for(const phase of l.phases){
    const demo=structuredClone(s);
    for(const cmd of phase.example)assert.equal(A.run(demo,cmd).code,0,cmd);
    for(const t of phase.tasks){
      if(i===2)rec.log.push({step:'prediction',choice:(l.predict.answer+1)%3});
      if(i===6)rec.log.push({step:'compare',choice:l.predict.answer});
      assert.equal(check(s,i,'echo /home/ucenik'),false);
      for(const [j,cmd] of t.solution.entries()){
        rec.log.push([cmd,12]);
        const r=A.run(s,cmd);
        assert.equal(r.code,0,cmd+' '+r.out);
        assert.equal(t.check(s,r)===true,j===t.solution.length-1,cmd);
      }
      i++;
    }
  }
  assert.deepEqual(evaluate(s),[true,true]);
  for(const cmd of ['ls','pwd','cat Studio/program.txt']){
    assert.equal(A.run(s,cmd).code,0);
    rec.log.push([cmd,12]);
  }
  rec.log.push({step:'finish',choice:l.finish.answer});
  const copy=JSON.parse(JSON.stringify(rec));
  W.validate(copy,assert.ok);
  const {z}=W.replay(l,copy,simulate);
  assert.equal(z.i,12);
  assert.equal(W.gate(z),'complete');
  assert.equal(W.score(z),100);
  assert.deepEqual(z.trail.slice(2,4).map(t=>t.line),z.trail.slice(4,6).map(t=>t.line));
  assert.notEqual(z.trail[2].out,z.trail[4].out);
  assert.equal(z.trail[3].out,z.trail[5].out);
});

test('W7 · pokusi traže ispravnu radnu mapu i vrstu putanje, bez lažnog ispisa',()=>{
  const s=before(2);
  assert.equal(check(s,2,'cat Nacrt/najava.txt'),false);
  A.run(s,'cd Nacrt');
  assert.equal(check(s,2,'cat ~/Radio/Nacrt/najava.txt'),false);
  assert.equal(check(s,2,'echo "Susret s književnicom u 10 sati." | cat'),false);
  assert.equal(check(s,2,'cat ./najava.txt'),true);
  assert.equal(check(s,3,'cat ../Odobreno/najava.txt'),false);
  assert.equal(check(s,3,'cat /home/ucenik/Radio/Odobreno/najava.txt'),true);
  assert.equal(check(s,4,'cat najava.txt'),false);
  A.run(s,'cd ../Odobreno');
  assert.equal(check(s,4,'cat najava.txt'),true);
  assert.equal(check(s,5,'cat ./najava.txt'),false);
  assert.equal(check(s,5,'cat /home/ucenik/Radio/Odobreno/./najava.txt'),true);
  A.run(s,'cp najava.txt ../Nacrt/najava.txt');
  assert.equal(check(s,5,'cat /home/ucenik/Radio/Odobreno/najava.txt'),false);
});

test('W7 · redoslijed i odredište prijenosa, čuvanje izvornika i sadržaj u studiju',()=>{
  const s=before(6);
  A.run(s,'cd ..');
  assert.equal(check(s,6,'mkdir Arhiva'),false);
  assert.equal(check(s,6,'mkdir Emisija'),true);
  assert.equal(check(s,7,'cp Studio/program.txt Arhiva/nacrt.txt'),false);
  assert.equal(check(s,7,'cp Nacrt/najava.txt pogresno.txt'),false);
  assert.equal(check(s,7,'cp ./Nacrt/najava.txt ~/Radio/Arhiva/nacrt.txt'),true);
  assert.equal(check(s,8,'cp Nacrt/najava.txt Emisija/'),false);
  assert.equal(check(s,8,'cp Odobreno/najava.txt Emisija/najava.txt'),true);
  assert.equal(check(s,9,'cp Emisija/najava.txt Emisija/za_citanje.txt'),false);
  assert.equal(check(s,9,'mv Emisija/najava.txt Emisija/za_citanje.txt'),true);
  assert.equal(check(s,10,'cat Nacrt/najava.txt Odobreno/najava.txt'),false);
  assert.equal(check(s,10,'cat Emisija/za_citanje.txt Studio/program.txt'),false);
  assert.equal(check(s,10,'cat Studio/program.txt Emisija/za_citanje.txt'),true);
  assert.equal(check(s,11,'cp -n Emisija/za_citanje.txt Studio/program.txt'),false);
  assert.equal(check(s,11,'echo "Susret s književnicom u 11 sati." > Studio/program.txt'),false);
  assert.equal(check(s,11,'cp Odobreno/najava.txt Studio/program.txt'),false);
  assert.equal(check(s,11,'cp Emisija/za_citanje.txt Studio/program.txt'),true);
  assert.deepEqual(evaluate(s),[true,true]);
});

test('W7 · pogreška u oba skupa datoteka, oporavak i potvrda rada',()=>{
  const s=before(0),z=W.start(l,s);
  let place=0;
  const run=cmd=>W.step(z,s,A.run(s,cmd),++place);
  for(const [i,t] of tasks.entries()){
    if(i===2||i===6)W.quiz(z,{step:W.gate(z),choice:l.predict.answer},++place);
    t.solution.forEach(run);
  }
  assert.equal(W.gate(z),'finish');
  run('cp Odobreno/najava.txt Arhiva/nacrt.txt');
  assert.deepEqual(z.final,[false,true]);
  run('cp Nacrt/najava.txt Studio/program.txt');
  assert.deepEqual(z.final,[false,false]);
  assert.equal(W.gate(z),'repair');
  run('cp Nacrt/najava.txt Arhiva/nacrt.txt');
  assert.deepEqual(z.final,[true,false]);
  run('cp Emisija/za_citanje.txt Studio/program.txt');
  assert.equal(W.gate(z),'finish');
  W.quiz(z,{step:'finish',choice:l.finish.answer},++place);
  assert.equal(W.score(z),100);
});
