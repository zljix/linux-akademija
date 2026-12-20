'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['shell','access','system','security','workshops','labPipes'])
  require('../src/'+file+'.js');
const A=globalThis.LA, {Work}=A, lab=A.workshops.find(l=>l.id==='W11');
const tasks=lab.phases.flatMap(p=>p.tasks);
const fresh=()=>{const s=A.create();lab.setup(s);return s};
const check=(s,n,cmd)=>tasks[n-1].check(s,A.run(s,cmd))===true;
const result=s=>lab.verify.map(v=>v.check(s));

test('W11 · dva pokusa, svi primjeri, 12 dokaza, ponovni izračun bodova',()=>{
  const s=fresh(),z=Work.start(lab,s),rec=Work.record();
  assert.deepEqual(result(s),[false,false]);
  assert.deepEqual(lab.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  let index=0;
  const answer=choice=>{
    const event={step:Work.gate(z),choice};
    assert.equal(Work.quiz(z,event,rec.log.push(event)),true);
  };
  for(const p of lab.phases){
    const demo=structuredClone(s);
    for(const cmd of p.example)assert.equal(A.run(demo,cmd).code,0,cmd);
    for(const task of p.tasks){
      if(index===2)answer((lab.predict.answer+1)%3);
      if(index===6)answer(lab.predict.answer);
      assert.equal(Work.gate(z),'task');
      for(const cmd of task.solution){
        const r=A.run(s,cmd);
        assert.equal(r.code,0,cmd);
        Work.step(z,s,r,rec.log.push([cmd,12]));
      }
      assert.equal(z.i,++index,task.goal);
      assert.equal(check(s,index,'echo gotovo'),false);
    }
  }
  assert.equal(z.trail[3].out,'10\n');
  assert.equal(z.trail[5].out,'6\n');
  assert.deepEqual(result(s),[true,true]);
  assert.equal(A.read(s,'3a.txt'),'3A-02\n3A-07\n3A-11\n');
  assert.equal(A.read(s,'za_ispis.txt'),'3A-02\n3A-07\n3A-11\n3B-03\n3B-09\n3C-04\n');
  assert.match(A.read(s,'poredak.txt'),/^4 3A-07\n3 3B-03\n2 3A-02\n/);
  answer(lab.finish.answer);
  const review=Work.replay(lab,JSON.parse(JSON.stringify(rec)),(state,[line])=>A.run(state,line));
  assert.deepEqual(review.z.trail,z.trail);
  assert.equal(Work.score(review.z),100);
  assert.equal(Work.gate(review.z),'complete');
});

test('W11 · navodnici, relativne i apsolutne putanje, standardni ulaz i alternativne opcije',()=>{
  const s=fresh();
  assert.equal(check(s,1,'cat -n < "$HOME/posudbe.txt"'),true);
  assert.equal(check(s,2,'cat ./posudbe.txt|wc -l'),true);
  assert.equal(check(s,3,'cat ~/posudbe.txt | uniq'),true);
  assert.equal(check(s,4,'uniq < posudbe.txt | wc -l'),true);
  assert.equal(check(s,5,'sort "posudbe.txt"|uniq  # usporedba'),true);
  assert.equal(check(s,6,'cat ./posudbe.txt  |sort -|uniq |wc -l'),true);
  assert.equal(check(s,7,'cat posudbe.txt | grep -i "3a-"'),true);
  assert.equal(check(s,7,'grep 3A posudbe.txt'),true);
  assert.equal(check(s,8,'grep 3A- < posudbe.txt|sort -u >./3a.txt'),true);
  assert.equal(check(s,9,'sort < posudbe.txt | uniq -c'),true);
  assert.equal(check(s,10,'sort posudbe.txt|uniq -c|sort -r -n > ~/poredak.txt'),true);
  assert.equal(check(s,11,'cat ./nacrt.txt |uniq -c'),true);
  assert.equal(check(s,12,'sort -u /home/ucenik/posudbe.txt > "za_ispis.txt"'),true);
  assert.deepEqual(result(s),[true,true]);
  A.write(s,'poredak.txt','  4 3A-07\n3 3B-03\n2 3A-02\n1 3A-11\n1 3B-09\n1 3C-04\n');
  assert.deepEqual(result(s),[true,true]);
});

test('W11 · odbij krivi ulaz, odbačeni cjevovod, zamijenjen redoslijed i lažni ispis',()=>{
  const s=fresh();
  A.run(s,'cp posudbe.txt kopija.txt');
  assert.equal(check(s,1,'cat -n kopija.txt'),false);
  assert.equal(check(s,2,'echo 12'),false);
  assert.equal(check(s,3,'uniq < kopija.txt'),false);
  assert.equal(check(s,4,'wc -l nacrt.txt'),false);
  assert.equal(check(s,4,'uniq posudbe.txt | wc -l nacrt.txt'),false);
  assert.equal(check(s,4,'uniq posudbe.txt | wc -l -- nacrt.txt'),false);
  assert.equal(check(s,5,'uniq posudbe.txt | sort'),false);
  assert.equal(check(s,5,'sort kopija.txt | uniq'),false);
  assert.equal(check(s,6,'sort posudbe.txt | uniq | wc -l'),true);
  assert.equal(check(s,6,'sort posudbe.txt|uniq kopija.txt|wc -l'),false);
  assert.equal(check(s,7,'grep -F 3A- kopija.txt'),false);
  assert.equal(check(s,8,'grep -F 3A- posudbe.txt | sort | uniq > druga.txt'),false);
  assert.equal(check(s,9,'sort -u posudbe.txt | uniq -c'),false);
  assert.equal(check(s,10,'sort posudbe.txt | uniq -c | sort -r > poredak.txt'),false);
  assert.equal(check(s,11,'uniq -c posudbe.txt'),false);
  assert.equal(check(s,12,'sort nacrt.txt | uniq > za_ispis.txt'),false);
  assert.equal(check(s,12,'sort posudbe.txt | uniq'),false);
  assert.equal(check(s,12,'sort posudbe.txt | uniq >> za_ispis.txt'),false);
  assert.equal(check(s,12,'sort posudbe.txt | uniq > za_ispis.txt'),true);
});

test('W11 · završne provjere otkrivaju promjene rezultata i izvora te dopuštaju popravak',()=>{
  const s=fresh(),z=Work.start(lab,s);
  for(const task of tasks)for(const cmd of task.solution)A.run(s,cmd);
  z.i=12;z.compare=[lab.predict.answer];
  const update=cmd=>Work.step(z,s,A.run(s,cmd),0);
  update('echo 3A-07 >> za_ispis.txt');
  assert.deepEqual(z.final,[false,true]);
  assert.equal(Work.gate(z),'repair');
  update('sort posudbe.txt | uniq -c | sort -n > poredak.txt');
  assert.deepEqual(z.final,[false,false]);
  update(tasks[11].solution[0]);
  assert.deepEqual(z.final,[true,false]);
  update(tasks[9].solution[0]);
  assert.deepEqual(z.final,[true,true]);
  assert.equal(Work.gate(z),'finish');
  A.run(s,'chmod 000 3a.txt');
  assert.deepEqual(result(s),[true,false]);
  A.run(s,'chmod 600 3a.txt');
  assert.deepEqual(result(s),[true,true]);
  A.run(s,'rm nacrt.txt');
  assert.deepEqual(result(s),[false,true]);
  A.run(s,'uniq posudbe.txt | sort > nacrt.txt');
  assert.deepEqual(result(s),[true,true]);
});
