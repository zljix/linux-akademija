'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const m of ['shell','access','system','security','scripts','network','envelope','manual','basics','os','sis',
    'practice','assessment','workshops','labPackages','submissions'])require('../src/'+m+'.js');
const A=globalThis.LA,W=A.Work,w=A.workshops.find(l=>l.id==='W13');
const simulate=(s,[line])=>A.run(s,line);
const check=(s,i,line)=>W.problem(w,i).check(s,A.run(s,line));
const verify=s=>w.verify.map(v=>v.check(s));
const setup=(n=0)=>{
  const s=A.create();
  w.setup(s);
  for(let i=0;i<n;i++)for(const cmd of W.problem(w,i).solution)A.run(s,cmd);
  return s;
};

test('W13 · ogledne naredbe, pokusi A i B, obnova i bodovi u nastavničkom pregledu',()=>{
  const s=setup(),z=W.start(w,s),rec=W.record();
  assert.deepEqual(w.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  assert.ok(w.prerequisites.every(key=>A.lessons.some(l=>l.id===key)));
  assert.deepEqual(verify(s),[false,false]);
  const attempt=cmd=>W.step(z,s,A.run(s,cmd),rec.log.push([cmd,12]));
  const answer=choice=>{
    const e={step:W.gate(z),choice};
    return W.quiz(z,e,rec.log.push(e));
  };
  let i=0;
  for(const phase of w.phases){
    const sample=structuredClone(z.snapshots[W.phase(i)]);
    for(const cmd of phase.example)assert.equal(A.run(sample,cmd).code,0,cmd);
    for(const t of phase.tasks){
      if(i===2)assert.equal(answer(0),true);
      if(i===6){
        assert.equal(answer(2),false);
        assert.equal(W.gate(z),'compare');
        assert.equal(answer(w.predict.answer),true);
      }
      assert.equal(W.gate(z),'task');
      assert.equal(attempt('echo htop'),false);
      for(const [j,cmd] of t.solution.entries())assert.equal(attempt(cmd),j===t.solution.length-1,cmd);
      assert.equal(z.i,++i);
    }
  }
  assert.equal(z.trail[2].out,z.trail[10].out);
  assert.doesNotMatch(z.trail[2].out,/installed/);
  assert.match(z.trail[3].out,/command not found/);
  assert.match(z.trail[4].out,/\[installed\]/);
  assert.match(z.trail[5].out,/bash/);
  assert.equal(z.trail[11].out,'0\n');
  assert.deepEqual(z.trail.map(e=>e.code),[0,0,0,1,0,0,0,0,0,0,0,1]);
  assert.equal(W.score(z),90);
  attempt('pwd');attempt('ls');
  assert.equal(W.gate(z),'finish');
  attempt('sudo apt install htop');
  assert.equal(W.gate(z),'repair');assert.equal(W.score(z),80);
  attempt('sudo apt remove htop');
  assert.equal(W.gate(z),'finish');
  assert.equal(answer(w.finish.answer),true);
  assert.equal(W.score(z),100);
  const copy=JSON.parse(JSON.stringify(rec));
  W.validate(copy,assert.ok);
  const restored=W.replay(w,copy,simulate);
  assert.equal(W.gate(restored.z),'complete');
  assert.deepEqual(restored.z.trail,z.trail);
  assert.deepEqual(restored.s.fs,s.fs);
  const json=A.Submissions.serialize(w.id,rec,'OS-13','0.5.0');
  assert.equal(A.Submissions.evaluate(json,simulate).score,100);
});

test('W13 · vjerodostojan izvor, razlika popisa i pokretanje bez administratora',()=>{
  const s=setup();
  assert.equal(check(s,0,'uname -m'),false);
  assert.equal(check(s,0,'lscpu > stroj.txt'),false);
  assert.equal(check(s,1,'grep PRETTY_NAME /etc/os-release > lazno.txt'),false);
  assert.equal(check(s,1,'grep PRETTY_NAME lazno.txt'),false);
  assert.equal(check(s,1,'cat /etc/os-release | grep -Fi pretty_name'),true);
  assert.equal(check(s,1,'grep PRETTY_NAME= < /etc/os-release'),true);
  assert.equal(check(s,2,'apt list | grep htop'),false);
  assert.notEqual(A.run(s,'apt update').code,0);
  assert.equal(check(s,2,'apt list | grep htop'),false);
  A.run(s,'sudo apt-get update');
  A.run(s,'apt list > lazno.txt');
  assert.equal(check(s,2,'apt list | grep htop lazno.txt'),false);
  assert.equal(check(s,2,'apt list --installed | grep htop'),false);
  assert.equal(check(s,2,'apt list | grep -Fi HTOP'),true);
  assert.equal(check(s,3,'htopx'),false);
  assert.equal(check(s,3,'sudo htop'),false);
  assert.equal(check(s,3,'htop'),true);
  assert.equal(check(s,4,'apt list | grep htop'),false);
  assert.equal(check(s,5,'htop'),false);
  A.run(s,'sudo apt-get -y install htop');
  assert.equal(check(s,3,'htop'),false);
  assert.equal(check(s,4,'apt list --installed | grep htop'),false);
  assert.equal(check(s,4,'apt list | grep htop/'),true);
  assert.equal(check(s,5,'sudo htop'),false);
  assert.equal(check(s,5,'htop > pregled.txt'),false);
  assert.equal(check(s,5,'htop'),true);
});

test('W13 · očuvanje podataka, dopuna kartona i odabir skupine prema fizičkim jezgrama',()=>{
  const s=setup(6);
  A.run(s,'grep PRETTY_NAME /etc/os-release > karton.txt');
  assert.equal(check(s,6,'uname -m >> karton.txt'),false);
  A.run(s,'grep PRETTY_NAME /etc/os-release > karton.txt');
  assert.equal(check(s,6,'uname -r >> /home/ucenik/karton.txt'),true);
  assert.equal(check(s,7,'lscpu'),false);
  const corrupted=structuredClone(s);
  assert.equal(check(corrupted,7,'lscpu > karton.txt'),false);
  assert.equal(check(s,7,'lscpu >> ./karton.txt'),true);
  assert.equal(check(structuredClone(s),8,'apt list | grep htop >> karton.txt'),false);
  assert.equal(check(s,8,'apt list --installed | grep -F htop >> karton.txt'),true);
  A.run(s,'mv karton.txt cetvorke.txt');
  assert.equal(check(s,9,'cat cetvorke.txt'),false);
  A.run(s,'mv cetvorke.txt parovi.txt');
  assert.equal(check(s,9,'cat ./parovi.txt'),true);
  assert.equal(check(s,9,'cat < ~/parovi.txt'),true);
  A.run(s,'cp parovi.txt isto.txt');
  assert.equal(check(s,9,'cat isto.txt'),false);
  assert.equal(check(s,10,'apt list | grep htop'),false);
});

test('W13 · nula iz pogrešne datoteke, stari popis i popravak obiju završnih provjera',()=>{
  const s=setup(10);
  A.run(s,'apt list --installed > povrat.txt');
  A.run(s,'sudo apt-get remove htop');
  assert.equal(check(s,10,'apt list | grep htop'),true);
  assert.equal(check(s,11,'grep -c htop povrat.txt'),false);
  A.run(s,'touch prazno.txt');
  A.run(s,'apt list --installed > povrat.txt');
  for(const cmd of ['echo 0','grep -c htop prazno.txt','grep -c nepoznat povrat.txt',
      'grep -cx htop povrat.txt','grep htop povrat.txt','grep -c htop povrat.txt > broj.txt']){
    assert.equal(check(s,11,cmd),false,cmd);
  }
  assert.equal(check(s,11,'cat povrat.txt | grep -ic HTOP'),true);
  assert.equal(check(s,11,'grep -cF htop < povrat.txt'),true);
  assert.deepEqual(verify(s),[true,true]);
  A.run(s,'cp parovi.txt sigurnosna.txt');
  A.run(s,'echo x >> parovi.txt');
  assert.deepEqual(verify(s),[false,true]);
  A.run(s,'cp sigurnosna.txt parovi.txt');
  A.run(s,'echo x >> povrat.txt');
  assert.deepEqual(verify(s),[true,false]);
  A.run(s,'apt list --installed > povrat.txt');
  assert.deepEqual(verify(s),[true,true]);
});
