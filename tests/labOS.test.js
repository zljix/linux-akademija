'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['shell','access','system','security','scripts','workshops','labOS'])
  require('../src/'+name+'.js');
const A = globalThis.LA, {Work} = A;
const [w1,w2] = A.workshops;
const initial = w => {
  const s = A.create();
  w.setup(s);
  return s;
};

function solution(w,n=12){
  const s = initial(w);
  for (const t of w.phases.flatMap(p=>p.tasks).slice(0,n))
    for (const line of t.solution) A.run(s,line);
  return s;
}

for (const w of [w1,w2]) test(w.id+' · svi primjeri, dokazi i ponavljanje sesije',()=>{
  const s = initial(w), z = Work.start(w,s), rec = Work.record();
  assert.deepEqual(w.verify.map(v=>v.check(s)),[false,false]);
  assert.deepEqual(w.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  let index = 0;
  function answer(choice){
    const event = {step:Work.gate(z),choice};
    assert.equal(Work.quiz(z,event,rec.log.push(event)),true);
  }
  for(const p of w.phases){
    const demo = structuredClone(s);
    for(const line of p.example) assert.equal(A.run(demo,line).code,0,line);
    for(const t of p.tasks){
      if(index===2) answer((w.predict.answer+1)%3);
      if(index===6) answer(w.predict.answer);
      assert.equal(Work.gate(z),'task');
      for(const line of t.solution) {
        const r = A.run(s,line);
        Work.step(z,s,r,rec.log.push([line,12]));
        if(line!==t.solution.at(-1)) assert.equal(r.code,0,line);
        assert.equal(z.i,index+Number(line===t.solution.at(-1)),line);
      }
      assert.ok(!t.check(s,A.run(s,'echo gotovo')),t.goal);
      index++;
    }
  }
  assert.deepEqual(z.trail.map(r=>r.code),w===w1 ? [0,0,0,1,0,0,0,1,0,1,0,0] : [0,0,0,126,0,0,0,0,0,0,1,0]);
  for(const line of ['pwd','ls -l']) {
    assert.equal(Work.gate(z),'finish');
    Work.step(z,s,A.run(s,line),rec.log.push([line,12]));
  }
  answer(w.finish.answer);
  const replayed = Work.replay(w,rec,(state,[line]) => A.run(state,line));
  assert.deepEqual(replayed.z.trail,z.trail);
  assert.equal(Work.gate(replayed.z),'complete');
  assert.equal(Work.score(replayed.z),100);
});

test('W1 · pogrešan korisnik, putanja ili izostanak prava prolaska',()=>{
  const s = solution(w1,3);
  const check = (i,line) => !!Work.problem(w1,i).check(s,A.run(s,line));
  assert.equal(check(3,'sudo -u iva test -w /srv/mjerenja/srijeda.txt'),false);
  assert.equal(check(3,'sudo -u ana test -w /srv/mjerenja/nema.txt'),false);
  assert.equal(check(3,'sudo -u ana test -w /srv/mjerenja/srijeda.txt'),true);
  const both = solution(w1,5);
  assert.equal(Work.problem(w1,4).check(both,A.run(both,'ls -l /srv/mjerenja')),true);
  assert.equal(Work.problem(w1,4).check(both,A.run(both,'ls -l /srv/mjerenja/cetvrtak.txt')),false);
  const b = solution(w1,7);
  assert.equal(A.perm(b,'/srv/mjerenja/srijeda.txt','iva'),6);
  assert.equal(A.can(b,'/srv/mjerenja/srijeda.txt',4,'iva'),false);
  assert.ok(!Work.problem(w1,7).check(b,A.run(b,'sudo -u iva cat /srv/mjerenja/cetvrtak.txt')));
});

test('W1 · otkrij preširoka prava i obnovi ACL masku',()=>{
  const s = solution(w1), status = () => w1.verify.map(v=>v.check(s));
  A.run(s,'setfacl -m u:iva:r-x /srv/mjerenja');
  assert.equal(status()[0],false);
  A.run(s,'setfacl -m u:iva:--x /srv/mjerenja');
  A.run(s,'setfacl -m m::r-- /srv/mjerenja/srijeda.txt');
  assert.deepEqual(status(),[true,false]);
  A.run(s,'setfacl -m m::rw- /srv/mjerenja/srijeda.txt');
  assert.deepEqual(status(),[true,true]);
});

test('W2 · prihvati izravni $1 iz uređivača, odbij tvrdo upisanu putanju i pogrešan poziv',()=>{
  const s = solution(w2,1);
  const check = (i,line) => !!Work.problem(w2,i).check(s,A.run(s,line));
  A.write(s,'filtriraj.sh','#!/bin/bash\ngrep ERROR pon.log\n',false,s.user);
  assert.equal(check(1,'bash -n filtriraj.sh'),false);
  A.write(s,'filtriraj.sh','#!/bin/bash\ngrep ERROR "$1"\n',false,s.user);
  assert.equal(check(1,'bash -n filtriraj.sh'),true);
  assert.equal(check(2,'grep ERROR pon.log'),false);
  assert.equal(check(2,'bash filtriraj.sh pon.log'),true);
  assert.equal(check(3,'./filtriraj.sh uto.log'),false);
  assert.equal(check(3,'./filtriraj.sh pon.log'),true);
  A.run(s,'chmod a+x filtriraj.sh');
  assert.equal(check(4,'./filtriraj.sh pon.log'),false);
  A.run(s,'chmod go-x filtriraj.sh');
  assert.equal(check(4,'bash filtriraj.sh pon.log'),false);
  assert.equal(check(4,'./filtriraj.sh pon.log'),true);
});

test('W2 · prazan ispis traži ispravan dnevnik, povrat mora sačuvati radnu verziju',()=>{
  const s = solution(w2), status = () => w2.verify.map(v=>v.check(s));
  assert.ok(!Work.problem(w2,10).check(s,A.run(s,'./filtriraj.sh nema.log')));
  assert.ok(!Work.problem(w2,11).check(s,A.run(s,'cat izdvojeno.txt')));
  A.run(s,'echo promjena > povrat/uto.log');
  assert.deepEqual(status(),[false,true]);
  A.run(s,'tar -xf arhive/jutro.tar -C povrat');
  assert.deepEqual(status(),[true,true]);
  A.run(s,'tar -xf arhive/jutro.tar');
  assert.deepEqual(status(),[true,false]);
  A.run(s,'echo "11:00 OK proba" > uto.log');
  assert.deepEqual(status(),[true,true]);
  A.run(s,'tar -cf arhive/jutro.tar pon.log uto.log');
  assert.deepEqual(status(),[false,true]);
});
