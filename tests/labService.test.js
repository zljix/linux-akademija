'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const m of ['shell','access','system','security','scripts','network','envelope','workshops','labService'])
  require('../src/'+m+'.js');
const A=globalThis.LA, W=A.Work, w=A.workshops.find(l=>l.id==='W8');
const simulate=(s,[line])=>A.run(s,line);
const check=(s,i,line)=>W.problem(w,i).check(s,A.run(s,line));
function prepared(n=0){
  const s=A.create();
  w.setup(s);
  for(let i=0;i<n;i++)for(const line of W.problem(w,i).solution)A.run(s,line);
  return s;
}

test('W8 · primjeri, 12 zadataka, promjena samo postavke, nastavak nakon pogreške i obnova iz zapisa',()=>{
  const s=prepared(), z=W.start(w,s), rec=W.record();
  assert.deepEqual(w.verify.map(item=>item.check(s)),[false,false]);
  assert.deepEqual(w.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  const quiz=choice=>{
    const e={step:W.gate(z),choice};
    return W.quiz(z,e,rec.log.push(e));
  };
  let i=0,trial;
  for(const p of w.phases){
    const sample=structuredClone(s);
    for(const line of p.example)assert.equal(A.run(sample,line).code,0,line);
    for(const t of p.tasks){
      if(i===2)assert.equal(quiz((w.predict.answer+1)%3),true);
      if(i===4)trial=structuredClone(s.services);
      if(i===6){
        trial.snimanje.enabled=true;
        assert.deepEqual(s.services,trial);
        assert.equal(quiz((w.predict.answer+1)%3),false);
        assert.equal(W.gate(z),'compare');
        assert.equal(quiz(w.predict.answer),true);
      }
      assert.equal(W.gate(z),'task');
      for(const line of t.solution){
        const r=A.run(s,line);
        W.step(z,s,r,rec.log.push([line,12]));
        assert.equal(z.i,i+Number(line===t.solution.at(-1)),line);
      }
      assert.equal(t.check(s,A.run(s,'echo active')),false,t.goal);
      i++;
    }
  }
  assert.deepEqual(z.trail.map(e=>e.code),[0,0,1,0,0,0,0,0,3,0,3,0]);
  assert.equal(z.trail[1].out,z.trail[7].out);
  assert.equal(W.score(z),90);
  for(const line of ['sudo systemctl disable snimanje','sudo systemctl enable snimanje']){
    W.step(z,s,A.run(s,line),rec.log.push([line,12]));
    assert.equal(W.gate(z),line.includes('disable')?'repair':'finish');
  }
  assert.equal(quiz(w.finish.answer),true);
  const copy=JSON.parse(JSON.stringify(rec));
  W.validate(copy,assert.ok);
  const restored=W.replay(w,copy,simulate);
  assert.equal(W.gate(restored.z),'complete');
  assert.equal(W.score(restored.z),100);
  assert.deepEqual(restored.z.trail,z.trail);
  assert.deepEqual(restored.s.services,s.services);
});

test('W8 · provjere za drugi proces, drugi servis, pogrešan prikaz i krivotvoreni ispis',()=>{
  const s=prepared();
  assert.equal(check(s,0,'ps'),false);
  assert.equal(check(s,0,'ps -e -o pid,user,ni,comm'),false);
  assert.equal(check(s,0,'ps -A -o user,ni,rss,comm,pid'),true);
  assert.equal(check(s,1,'free -h'),false);
  assert.equal(check(s,1,'free -m > mjera.txt'),false);
  assert.equal(check(s,2,'systemctl is-enabled ssh'),false);
  assert.equal(check(s,2,'systemctl is-enabled snimanje.service'),true);
  assert.equal(check(s,3,'systemctl is-active cron'),false);
  assert.equal(check(s,3,'echo active'),false);
  assert.equal(check(s,3,'systemctl --no-pager is-active snimanje'),true);
  A.run(s,'sudo systemctl enable prijenos');
  assert.equal(check(s,4,'systemctl is-enabled prijenos'),false);
  A.run(s,'sudo systemctl enable snimanje');
  A.run(s,'sudo systemctl stop snimanje');
  assert.equal(check(s,4,'systemctl is-enabled snimanje'),false);
  A.run(s,'sudo systemctl start snimanje');
  assert.equal(check(s,4,'systemctl is-enabled snimanje'),true);
  assert.equal(check(s,5,'systemctl is-active snimanje'),true);
});

test('W8 · promjena pogrešnog prioriteta, isključen autostart i prerana intervencija',()=>{
  const s=prepared(6);
  A.run(s,'renice -n 12 -p 425');
  A.run(s,'renice -n 12 -p 421');
  assert.equal(check(s,6,'ps -p 421'),false);
  A.run(s,'sudo renice -n 5 -p 425');
  assert.equal(check(s,6,'ps -p 425'),false);
  assert.equal(check(s,6,'ps -p 421 -o comm,ni,pid,rss'),true);
  A.run(s,'sudo systemctl disable --now snimanje');
  assert.equal(check(s,8,'systemctl status snimanje'),false);
  A.run(s,'sudo systemctl enable snimanje');
  assert.equal(check(s,8,'systemctl status prijenos'),false);
  assert.equal(check(s,8,'systemctl status snimanje.service'),true);
  A.run(s,'sudo systemctl start snimanje');
  assert.equal(check(s,9,'systemctl list-units --type=service'),true);
  assert.equal(check(s,10,'systemctl status nepoznat'),false);
  assert.equal(check(s,10,'systemctl status prijenos'),true);
  A.run(s,'sudo systemctl start prijenos');
  assert.equal(check(s,9,'systemctl list-units --type=service'),false);
  assert.equal(check(s,10,'systemctl status prijenos'),false);
  assert.equal(check(s,11,'systemctl status snimanje'),false);
  assert.equal(check(s,11,'systemctl --no-pager status prijenos.service'),true);
});

test('W8 · oštećenje i popravak stanja nakon dovršetka, bez prihvaćanja ugašene obrade',()=>{
  const s=prepared(12), status=()=>w.verify.map(v=>v.check(s));
  assert.deepEqual(status(),[true,true]);
  A.run(s,'sudo systemctl stop cron');
  assert.deepEqual(status(),[false,true]);
  A.run(s,'sudo systemctl start cron');
  A.run(s,'sudo systemctl enable smbd');
  assert.deepEqual(status(),[false,true]);
  A.run(s,'sudo systemctl disable smbd');
  A.run(s,'renice -n 17 -p 421');
  assert.deepEqual(status(),[true,false]);
  A.run(s,'sudo renice -n 12 -p 421');
  assert.deepEqual(status(),[true,true]);
  A.run(s,'kill -TERM 421');
  assert.deepEqual(status(),[true,false]);
  assert.equal(check(s,11,'systemctl status prijenos'),false);
});
