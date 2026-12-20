'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const part of ['shell','access','system','security','scripts','network','hosts','envelope','workshops','labHosts'])
  require('../src/'+part+'.js');
const A=globalThis.LA, W=A.Work, w=A.workshops.find(l=>l.id==='W14');
const initial='127.0.0.1 localhost\n192.168.56.20 ubuntu\n192.168.56.1 pristupnik\n';
const corrected=initial.replace('pristupnik','pristupnik izlaz');
const final=corrected.replace('ubuntu','ubuntu pult');
function prepare(n=0){
  const s=A.create();
  w.setup(s);
  for(let i=0;i<n;i++)for(const line of W.problem(w,i).solution)A.run(s,line);
  return s;
}
const check=(s,i,line)=>W.problem(w,i).check(s,A.run(s,line));
const simulate=(s,e)=>{
  if(e.length===2)return A.run(s,e[0]);
  A.write(s,e[2],e[4],false,e[3]);
  s.status=0;
  return {cmd:'nano',code:0,user:e[3],path:e[2],args:[e[2]],saved:true,line:e[0],out:'Spremljeno u '+e[2]+'\n'};
};

test('Imena · zadani zapisi, postojeće baze, brojčana odredišta i broj odjeka',()=>{
  const s=A.create(), run=line=>A.run(s,line);
  assert.equal(run('cat /etc/hosts').out,initial);
  assert.equal(s.fs['/etc/hosts'].owner,'root');
  assert.match(run('getent passwd ana').out,/^ana:/);
  assert.match(run('getent group projekt').out,/^projekt:/);
  assert.equal(run('getent passwd drugi').code,2);
  for(const entry of initial.trim().split('\n')){
    const [ip,name]=entry.split(' ');
    assert.equal(run('getent hosts '+name).out,entry+'\n');
    for(const n of [1,2,5]){
      const named=run('ping -c '+n+' '+name);
      const numeric=run('ping -c '+n+' '+ip);
      assert.equal(named.code,0);
      assert.equal(numeric.out,named.out.replace('PING '+name,'PING '+ip));
      assert.ok(numeric.out.includes(n+' received, 0% packet loss'));
    }
  }
  assert.equal(run('ping ubuntu').out,run('ping -c 1 ubuntu').out);
  for(const line of ['ping -c 0 ubuntu','ping -c 6 ubuntu','ping -c 1 ubuntu drugi','ping 192.168.56.10',
    'getent hosts','getent hosts ubuntu drugi','getent hosts 127.0.0.1'])assert.notEqual(run(line).code,0,line);
});

test('Imena · lokalni aliasi, komentari, prvi zapis, nepoznata imena i stroga granica modela',()=>{
  const s=A.create(), run=line=>A.run(s,line);
  const local='# 127.0.0.1 ignoriraj\n  127.0.0.1\tproba prvi  # naslov\n192.168.56.1 PRVI ured-2\n'+
    '192.168.56.10 klijent\n192.0.2.1 primjer.invalid\n127.0.0.1 192.0.2.1\n';
  assert.notEqual(run('sudo echo primjer > /etc/hosts').code,0);
  assert.equal(run('cat /etc/hosts').out,initial);
  A.write(s,'/etc/hosts',local,false,'root');
  assert.equal(run('getent hosts Prvi').out,'127.0.0.1 proba prvi\n');
  assert.match(run('ping -c 1 URED-2').out,/^PING URED-2 \(192\.168\.56\.1\)/);
  assert.match(run('ping prvi').out,/^PING prvi \(127\.0\.0\.1\)/);
  for(const name of ['localhost','pro','naslov','ignoriraj','klijent','primjer.invalid','nepoznato']){
    const r=run('getent hosts '+name);
    assert.equal(r.code,2,name);
    assert.equal(r.out,'');
    assert.equal(run('echo $?').out,'2\n');
    const p=run('ping '+name);
    assert.equal(p.code,2);
    assert.match(p.out,/Name or service not known/);
    assert.doesNotMatch(p.out,/received/);
  }
  assert.notEqual(run('ping 192.0.2.1').code,0);
  assert.equal(run('ping 127.0.0.1').code,0);
  assert.equal(run('sudo chmod 600 /etc/hosts').code,0);
  assert.notEqual(run('getent hosts prvi').code,0);
  assert.notEqual(run('ping prvi').code,0);
  assert.equal(run('sudo getent hosts prvi').code,0);
  assert.equal(run('ping 192.168.56.1').code,0);
  assert.equal(run('sudo rm /etc/hosts').code,0);
  assert.equal(run('getent hosts ubuntu').code,2);
  assert.equal(run('ping 192.168.56.20').code,0);
  assert.equal(A.run(A.create(),'cat /etc/hosts').out,initial);
});

test('Imena · lokalni zapisi ne mijenjaju udaljenog klijenta ni pravila UFW-a',()=>{
  const s=A.create(), run=line=>A.run(s,line);
  run('sudo systemctl start apache2');
  run('sudo ufw default deny incoming');
  run('sudo ufw enable');
  A.write(s,'/etc/hosts','127.0.0.1 ubuntu\n192.168.56.20 pult\n',false,'root');
  assert.match(run('ping ubuntu').out,/127\.0\.0\.1/);
  assert.equal(run('klijent curl http://ubuntu').code,28);
  assert.equal(run('klijent curl http://pult').code,2);
  run('sudo ufw allow 80/tcp');
  assert.equal(run('klijent curl http://ubuntu').code,0);
  assert.equal(run('klijent curl http://pult').code,2);
});

for(const editor of [false,true])test('W14 · 90 min, primjeri, svi dokazi, popravak i obnova preko '+(editor?'nano':'naredbi'),()=>{
  const s=prepare(), z=W.start(w,s), rec=W.record();
  const answer=choice=>{
    const e={step:W.gate(z),choice};
    return W.quiz(z,e,rec.log.push(e));
  };
  const submit=e=>{
    const r=simulate(s,e);
    W.step(z,s,r,rec.log.push(e));
    return r;
  };
  assert.deepEqual(w.verify.map(v=>v.check(s)),[false,false]);
  assert.deepEqual(w.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  let index=0;
  for(const p of w.phases){
    const sample=structuredClone(s);
    for(const line of p.example)assert.equal(A.run(sample,line).code,0,line);
    for(const t of p.tasks){
      if(index===2)assert.equal(answer((w.predict.answer+1)%3),true);
      if(index===6){
        assert.equal(answer((w.predict.answer+1)%3),false);
        assert.equal(W.gate(z),'compare');
        assert.equal(answer(w.predict.answer),true);
      }
      assert.equal(W.gate(z),'task');
      const echo=submit(['echo "192.168.56.1 izlaz"',12]);
      assert.equal(t.check(s,echo),false,t.goal);
      let commands=t.solution;
      if(editor && [4,9].includes(index)){
        const {editor:opened}=submit(['sudo nano /etc/hosts',12]);
        assert.equal(opened.user,'root');
        submit(['nano '+opened.path,12,opened.path,opened.user,index===4?corrected:final]);
        commands=t.solution.slice(-1);
      }
      for(const line of commands)submit([line,12]);
      assert.equal(z.i,++index,t.goal);
    }
  }
  assert.deepEqual(z.trail.map(e=>e.code),[0,0,0,0,0,0,2,2,0,0,0,0]);
  assert.match(z.trail[3].out,/127\.0\.0\.1/);
  assert.match(z.trail[5].out,/192\.168\.56\.1/);
  assert.equal(W.score(z),90);
  for(const cmd of ['ls','pwd','ping -c 3 pult','getent hosts izlaz']){
    submit([cmd,12]);
    assert.deepEqual(z.final,[true,true]);
  }
  submit(['echo izmjena > ~/odjeci.txt',12]);
  assert.equal(W.gate(z),'repair');
  assert.deepEqual(z.final,[true,false]);
  for(const cmd of [...W.problem(w,10).solution,...W.problem(w,11).solution])submit([cmd,12]);
  submit(['sudo chmod 600 /etc/hosts',12]);
  assert.deepEqual(z.final,[false,true]);
  submit(['sudo chmod 644 /etc/hosts',12]);
  assert.equal(W.gate(z),'finish');
  assert.equal(answer(w.finish.answer),true);
  const copy=JSON.parse(JSON.stringify(rec));
  W.validate(copy,assert.ok);
  const restored=W.replay(w,copy,simulate);
  assert.equal(W.gate(restored.z),'complete');
  assert.equal(W.score(restored.z),100);
  assert.deepEqual(restored.z.trail,z.trail);
  assert.deepEqual(restored.s.fs,s.fs);
});

test('W14 · pogrešna adresa, pogrešno ime, duplikat i prihvaćanje alternativnih oblika',()=>{
  const s=prepare();
  assert.equal(check(s,0,'ip a'),true);
  assert.equal(check(s,1,'ip r'),true);
  assert.equal(check(s,2,'getent hosts localhost'),false);
  assert.equal(check(s,2,'getent hosts IZLAZ'),true);
  assert.equal(check(s,3,'ping -c 1 127.0.0.1'),false);
  assert.equal(check(s,3,'ping -c 2 izlaz'),false);
  assert.equal(check(s,3,'ping izlaz'),true);
  assert.equal(check(s,4,'getent hosts izlaz'),false);
  A.write(s,'/etc/hosts',corrected+'127.0.0.1 izlaz\n',false,'root');
  assert.equal(check(s,4,'getent hosts izlaz'),false);
  A.write(s,'/etc/hosts',corrected.replace('izlaz','izlaz IZLAZ'),false,'root');
  assert.equal(check(s,4,'getent hosts izlaz'),false);
  A.write(s,'/etc/hosts',corrected,false,'root');
  assert.equal(check(s,4,'getent hosts izlaz'),true);
  assert.equal(check(s,5,'ping -c 1 pristupnik'),false);
  assert.equal(check(s,6,'getent hosts nema'),false);
  assert.equal(check(s,7,'ping -c 1 nema'),false);
  assert.equal(check(s,7,'ping -c 2 pult'),false);
  assert.equal(check(s,8,'ping ubuntu'),false);
  assert.equal(check(s,8,'ping 192.168.56.20'),true);
  A.write(s,'/etc/hosts',corrected+'192.168.56.1 pult\n',false,'root');
  assert.equal(check(s,9,'getent hosts pult'),false);
  A.write(s,'/etc/hosts',final,false,'root');
  assert.equal(check(s,9,'getent hosts pult'),true);
  assert.equal(check(s,10,'ping -c 1 ubuntu > odjeci.txt'),false);
  assert.equal(check(s,10,'ping -c 1 pult > drugi.txt'),false);
  assert.equal(check(s,10,'ping PULT > odjeci.txt'),true);
  assert.equal(check(s,11,'ping izlaz > odjeci.txt'),false);
  assert.equal(check(s,10,'ping pult > odjeci.txt'),true);
  assert.equal(check(s,11,'ping IZLAZ >> odjeci.txt'),true);
  assert.equal(check(s,11,'cat odjeci.txt'),false);
  assert.deepEqual(w.verify.map(v=>v.check(s)),[true,true]);
  A.write(s,'/etc/hosts',final.replace('localhost','pogreska'),false,'root');
  assert.deepEqual(w.verify.map(v=>v.check(s)),[false,true]);
});
