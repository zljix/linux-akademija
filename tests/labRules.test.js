'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const part of ['shell','access','system','security','scripts','network','envelope','workshops','labRules']){
  require('../src/'+part+'.js');
}
const A=globalThis.LA,W=A.Work,w=A.workshops.find(l=>l.id==='W18');
const problem=i=>W.problem(w,i);
const numbered='sudo ufw status numbered', verbose='sudo ufw status verbose';
const share='klijent smbclient -L ubuntu', ssh='klijent ssh ucenik@ubuntu hostname';
const http='klijent curl http://ubuntu';
const state=()=>{const s=A.create();w.setup(s);return s};
const checks=s=>w.verify.map(v=>v.check(s));
function prepare(n=0){
  const s=state(), run=line=>A.run(s,line);
  const proof=(i,line)=>problem(i).check(s,run(line));
  for(let i=0;i<n;i++){
    const t=problem(i);
    assert.equal(t.check(s,t.solution.map(run).at(-1)),true,t.goal);
  }
  return {s,run,proof};
}

test('W18 · primjeri, svih 12 koraka, bodovi i obnova iz zapisa s pogrešnim predviđanjem',()=>{
  const s=state(),rec=W.record(),z=W.start(w,s);
  assert.deepEqual(checks(s),[false,false]);
  assert.deepEqual(w.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  const answer=(step,choice)=>{
    assert.equal(W.gate(z),step);
    const event={step,choice};
    rec.log.push(event);
    return W.quiz(z,event,rec.log.length);
  };
  for(const [j,p] of w.phases.entries()){
    const demo=structuredClone(z.snapshots[j]);
    for(const cmd of p.example){
      const r=A.run(demo,cmd);
      assert.equal(r.code,0,cmd);assert.ok(r.out.trim().length,cmd);
    }
    if(j===1)answer('prediction',(w.predict.answer+1)%3);
    if(j===3){
      assert.equal(answer('compare',(w.predict.answer+1)%3),false);
      assert.equal(answer('compare',w.predict.answer),true);
    }
    for(const t of p.tasks){
      const start=z.i;
      for(const line of t.solution){
        rec.log.push([line,12]);
        W.step(z,s,A.run(s,line),rec.log.length);
      }
      assert.equal(z.i,start+1,t.goal);
      const fake=structuredClone(s);
      assert.equal(t.check(fake,A.run(fake,'echo "ubuntu razmjena Disk Connection timed out ALLOW"')),false);
    }
  }
  assert.equal(W.score(z),90);
  assert.equal(answer('finish',w.finish.answer),true);
  const copy=JSON.parse(JSON.stringify(rec));
  W.validate(copy,assert.ok);
  const replay=W.replay(w,copy,(s,[line])=>A.run(s,line));
  assert.deepEqual(replay.s,s);
  assert.deepEqual(replay.z.trail.map(e=>e.code),[0,0,0,1,0,0,0,0,0,255,0,0]);
  assert.deepEqual(replay.z.trail,z.trail);
  assert.equal(W.gate(replay.z),'complete');
  assert.equal(W.score(replay.z),100);
});

test('W18 · ista dva suprotna pravila, redoslijed i dokaz s klijenta',()=>{
  const {s,run,proof}=prepare();
  assert.equal(proof(0,'sudo ss -ltn'),false);
  assert.equal(proof(0,'sudo ss -n -ptl'),true);
  assert.equal(proof(1,numbered),false);
  assert.equal(proof(1,verbose+' > pravila'),false);
  assert.equal(proof(1,verbose),true);
  assert.equal(proof(2,verbose),false);
  assert.equal(proof(2,numbered),true);
  assert.equal(proof(3,'smbclient -L localhost'),false);
  run('sudo systemctl stop smbd');
  assert.match(run(share).out,/timed out/);
  assert.equal(proof(3,share),false);
  run('sudo systemctl start smbd');
  assert.equal(proof(3,'klijent smbclient -L 192.168.56.20'),true);
  run('sudo ufw deny 445/tcp');
  assert.equal(proof(4,numbered),false);
  run('sudo ufw delete deny smbd');
  assert.equal(proof(4,numbered),false);
  assert.equal(proof(5,share),false);
  run('sudo ufw deny smbd');
  assert.equal(proof(4,numbered),true);
  assert.equal(proof(5,http),false);
  assert.equal(proof(5,'klijent smbclient -L 192.168.56.20'),true);
  assert.equal(A.networkCheck(s,'smbd').reason,'Pravilo 1 dopušta vezu.');
  run('sudo ufw disable');
  assert.equal(proof(5,share),false);
  run('sudo ufw enable');
  run('sudo ufw default deny incoming');
  assert.equal(proof(5,share),false);
});

test('W18 · zadana odluka za SSH i dvije iznimke u drugom valjanom redoslijedu',()=>{
  const {s,run,proof}=prepare(6);
  assert.equal(proof(6,'klijent ssh ucenik@ubuntu whoami'),false);
  assert.equal(proof(6,'ssh ucenik@localhost hostname'),false);
  assert.equal(proof(6,'klijent ssh ucenik@192.168.56.20 hostname'),true);
  run('sudo ufw allow apache2');
  assert.equal(proof(7,numbered),false);
  run('sudo ufw delete deny 445/tcp');
  run('sudo ufw delete allow 445/tcp');
  assert.equal(proof(7,numbered),false);
  run('sudo ufw allow smbd');
  assert.deepEqual(s.ufw.rules.map(r=>r.port),[80,445]);
  assert.equal(proof(7,numbered),true);
  run('sudo ufw deny 22/tcp');
  assert.equal(run(ssh).code,255);
  assert.equal(proof(8,verbose),false);
  assert.equal(proof(9,ssh),false);
  run('sudo ufw delete deny 22/tcp');
  run('sudo ufw default deny incoming');
  assert.equal(proof(8,numbered),false);
  assert.equal(proof(8,verbose),true);
  assert.equal(proof(9,'klijent ssh ucenik@ubuntu pwd'),false);
  assert.equal(proof(9,ssh),true);
  assert.equal(proof(10,'curl http://localhost'),false);
  assert.equal(proof(10,'klijent curl http://192.168.56.20:80/'),true);
  assert.equal(proof(11,'smbclient -L localhost'),false);
  assert.equal(proof(11,share),true);
  assert.deepEqual(checks(s),[true,true]);
});

test('W18 · ponovna provjera nakon pogrešne izmjene i oporavak bez resetiranja',()=>{
  const s=state(),z=W.start(w,s);
  let step=0;
  const command=line=>W.step(z,s,A.run(s,line),++step);
  for(let i=0;i<12;i++){
    if(i===2||i===6)W.quiz(z,{step:W.gate(z),choice:w.predict.answer},++step);
    problem(i).solution.forEach(command);
  }
  assert.equal(W.quiz(z,{step:'finish',choice:(w.finish.answer+1)%3},++step),false);
  for(const line of ['ls','pwd',verbose,numbered,'sudo ss -ltnp',ssh,http,share]){
    command(line);
    assert.deepEqual(z.final,[true,true]);
    assert.equal(W.gate(z),'finish');
  }
  for(const [mistake,repair,flags] of [
    ['sudo ufw default allow incoming','sudo ufw default deny incoming',[false,true]],
    ['sudo systemctl stop ssh','sudo systemctl start ssh',[false,true]],
    ['sudo ufw disable','sudo ufw enable',[false,false]],
    ['sudo ufw allow ssh','sudo ufw delete allow ssh',[false,false]],
    ['sudo ufw deny smbd','sudo ufw delete deny smbd',[true,false]],
    ['sudo ufw delete allow 80/tcp','sudo ufw allow 80/tcp',[true,false]],
    ['sudo ufw delete allow 445/tcp','sudo ufw allow 445/tcp',[true,false]],
    ['sudo systemctl stop apache2','sudo systemctl start apache2',[true,false]],
    ['sudo systemctl stop smbd','sudo systemctl start smbd',[true,false]]
  ]){
    command(mistake);
    assert.deepEqual(z.final,flags,mistake);
    assert.equal(W.gate(z),'repair');
    command(repair);
    assert.deepEqual(z.final,[true,true],repair);
    assert.equal(W.gate(z),'finish');
  }
  W.quiz(z,{step:'finish',choice:w.finish.answer},++step);
  assert.equal(W.score(z),100);
});
