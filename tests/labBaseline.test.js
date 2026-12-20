'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const part of ['shell','access','system','security','network','workshops','labBaseline'])require('../src/'+part+'.js');
const A=globalThis.LA, W=A.Work, w=A.workshops.find(l=>l.id==='W12');
const share='/srv/razmjena/info.txt', list='smbclient -L localhost';
const get='smbclient //localhost/razmjena -c "get info.txt"';
const proof='klijent ssh ucenik@ubuntu hostname';
const problem=i=>W.problem(w,i);
const exercise=(count=0)=>{
  const s=A.create();w.setup(s);
  const run=line=>A.run(s,line), verify=()=>w.verify.map(v=>v.check(s));
  const check=(i,line)=>problem(i).check(s,run(line));
  for(let i=0;i<count;i++){
    const t=problem(i);
    assert.equal(t.check(s,t.solution.map(run).at(-1)),true,t.goal);
  }
  return {s,run,check,verify};
};

test('W12 · svih 90 minuta, primjeri, 12 dokaza te povrat iz zapisa',()=>{
  const {s,run,verify}=exercise(),rec=W.record();
  assert.deepEqual(verify(),[false,false]);
  assert.deepEqual(w.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  let index=0;
  for(const p of w.phases){
    const sample=structuredClone(s);
    for(const cmd of p.example){
      const r=A.run(sample,cmd);
      assert.equal(r.code,0,cmd);assert.ok(r.out.trim(),cmd);
    }
    for(const t of p.tasks){
      if(index===2)rec.log.push({step:'prediction',choice:(w.predict.answer+1)%3});
      if(index===6)rec.log.push({step:'compare',choice:w.predict.answer});
      const r=t.solution.map(line=>{rec.log.push([line,12]);return run(line)}).at(-1);
      assert.equal(t.check(s,r),true,t.goal);
      const mock=structuredClone(s);
      assert.equal(t.check(mock,A.run(mock,'echo "razmjena Disk OK smbd.service Permission denied ubuntu"')),false);
      index++;
    }
  }
  rec.log.push({step:'finish',choice:w.finish.answer});
  const data=JSON.parse(JSON.stringify(rec));W.validate(data,assert.ok);
  const replay=W.replay(w,data,(s,[line])=>A.run(s,line));
  assert.deepEqual(replay.z.trail.map(e=>e.code),[0,0,0,0,0,1,0,1,3,0,0,0]);
  assert.equal(W.gate(replay.z),'complete');
  assert.equal(W.score(replay.z),100);
  assert.deepEqual(replay.s,s);
  run('ls');run('pwd');
  assert.deepEqual(verify(),[true,true]);
});

test('W12 · prikaz dijeljenja, čitanje izvornika i čitanje lokalne kopije traže različite dokaze',()=>{
  const {run,check}=exercise();
  assert.equal(check(0,'ls -l ~/info.txt'),false);
  assert.equal(check(0,'ls -l /srv/razmjena/./info.txt'),true);
  assert.equal(check(1,'ss -ltnp'),false);
  assert.equal(check(1,'sudo ss -n -ltp'),true);
  assert.equal(check(2,'klijent smbclient -L ubuntu'),false);
  assert.equal(check(2,'smbclient -U ucenik -L localhost'),true);
  assert.equal(check(3,'cat ~/info.txt'),false);
  assert.equal(check(3,get),true);
  run('chmod 600 ~/info.txt');
  assert.equal(check(4,list),false);
  run('sudo chmod 600 '+share);
  assert.equal(check(4,list),true);
  assert.equal(check(5,'cat '+share),false);
  assert.equal(check(5,'smbclient //localhost/razmjena -U iva -c "get info.txt"'),false);
  assert.equal(check(5,'smbclient //localhost/razmjena -c "get pogresno.txt"'),false);
  run('sudo systemctl stop smbd');
  assert.equal(check(5,get),false);
  run('sudo systemctl start smbd');
  assert.equal(check(5,get),true);
  run('cp /opt/jutro.sha256 ~/lokalno.sha256');
  assert.equal(check(6,'sha256sum -c ~/lokalno.sha256'),false);
  assert.equal(check(6,'sha256sum --check /opt/jutro.sha256'),true);
  run('rm ~/info.txt');
  assert.equal(check(7,'test -e ~/drugo.txt'),false);
  assert.equal(check(7,'test -e ~/info.txt nevaljano'),false);
  assert.equal(check(7,'test -e ./info.txt'),true);
});

test('W12 · zaustavljanje bez zabrane automatskog pokretanja, suvišno pravilo i zastarjeli zapis',()=>{
  const {run,check,verify}=exercise(8);
  run('sudo systemctl stop smbd');
  assert.equal(check(8,'systemctl status smbd'),false);
  run('sudo systemctl disable smbd');
  assert.equal(check(8,'systemctl status smbd.service'),true);
  run('sudo ufw deny 445/tcp');
  assert.equal(check(9,'sudo ufw status verbose'),false);
  run('sudo ufw delete deny 445/tcp');
  run('sudo ufw delete allow 445/tcp');
  assert.equal(check(9,'sudo ufw status'),false);
  assert.equal(check(9,'sudo ufw status verbose'),true);
  assert.equal(check(10,'ssh ucenik@localhost hostname'),false);
  assert.equal(check(10,'klijent ssh ucenik@ubuntu whoami'),false);
  assert.equal(check(10,'klijent ssh ucenik@192.168.56.20 hostname'),true);
  assert.equal(check(11,'cat predaja.txt'),false);
  run('sudo ss -tnlp > predaja.txt');
  run('sudo ufw status verbose > predaja.txt');
  assert.equal(check(11,'cat predaja.txt'),false);
  run('sudo ss -tnlp > predaja.txt');
  run('sudo ufw status verbose >> predaja.txt');
  run('cp predaja.txt drugo.txt');
  assert.equal(check(11,'cat drugo.txt'),false);
  assert.equal(check(11,'cat ./predaja.txt'),true);
  assert.deepEqual(verify(),[true,true]);
});

test('W12 · završno stanje razdvaja zaštitu podataka i aktualnost zapisa o servisima',()=>{
  const {run,verify}=exercise(12);
  for(const [damage,repair] of [
    ['sudo chmod 644 '+share,'sudo chmod 600 '+share],
    ['touch ~/info.txt','rm ~/info.txt'],
    ['sudo chmod 666 /opt/jutro.sha256','sudo chmod 444 /opt/jutro.sha256']
  ]){
    run(damage);assert.deepEqual(verify(),[false,true]);
    run(repair);assert.deepEqual(verify(),[true,true]);
  }
  for(const [damage,repair] of [
    ['sudo systemctl disable ssh','sudo systemctl enable ssh'],
    ['sudo systemctl stop ssh','sudo systemctl start ssh'],
    ['sudo systemctl enable smbd','sudo systemctl disable smbd'],
    ['sudo ufw disable','sudo ufw enable'],
    ['sudo ufw allow 80/tcp','sudo ufw delete allow 80/tcp'],
    ['chmod 644 predaja.txt','chmod 600 predaja.txt']
  ]){
    run(damage);assert.deepEqual(verify(),[true,false]);
    run(repair);assert.deepEqual(verify(),[true,true]);
  }
  run('echo stari >> predaja.txt');assert.deepEqual(verify(),[true,false]);
  problem(11).solution.forEach(run);assert.deepEqual(verify(),[true,true]);
});
