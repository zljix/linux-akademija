'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
for (const part of ['shell','access','system','security','network','envelope','workshops','labSIS']) require('../src/'+part+'.js');
const A = globalThis.LA;
const {Work} = A;
const portal = 'klijent curl http://ubuntu';
const compare = 'sha256sum -c /srv/nastavnik.sha256';
const source = '/srv/termin.txt';

function prepare(id,count=0){
  const w = A.workshops.find(w=>w.id===id);
  const s = A.create();
  w.setup(s);
  const run = line => A.run(s,line);
  const check = (i,line) => Work.problem(w,i).check(s,run(line));
  const verify = () => w.verify.map(v=>v.check(s));
  for(let i=0;i<count;i++){
    const t=Work.problem(w,i);
    assert.equal(t.check(s,t.solution.map(run).at(-1)),true,t.goal);
  }
  return {w,s,run,check,verify};
}

for (const [id,codes] of [
  ['W3',[0,0,0,0,0,1,0,1,0,0,0,0]],
  ['W4',[0,0,0,28,0,0,0,255,0,7,3,0]]
]) test(id+' · primjeri, 12 zadataka, očekivani neuspjesi i ponovljiv zapis',()=>{
  const {w,s,verify} = prepare(id);
  assert.deepEqual(verify(),[false,false]);
  assert.deepEqual(w.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  const record=Work.record();
  for (const phase of w.phases){
    const demo=structuredClone(s);
    for(const line of phase.example){
      const r=A.run(demo,line);
      assert.equal(r.code,0,line);
      assert.ok(r.out.trim(),line);
    }
    for (const t of phase.tasks){
      const mock=structuredClone(s);
      assert.equal(t.check(mock,A.run(mock,'echo "OK FAILED Permission denied Školski HTTP"')),false,t.goal);
      let result;
      for(const line of t.solution){
        result=A.run(s,line);
        record.log.push([line,12]);
      }
      assert.equal(t.check(s,result),true,t.goal);
      if(t===w.phases[0].tasks.at(-1))record.log.push({step:'prediction',choice:(w.predict.answer+1)%3});
      if(t===w.phases[2].tasks.at(-1))record.log.push({step:'compare',choice:w.predict.answer});
    }
  }
  record.log.push({step:'finish',choice:w.finish.answer});
  const replay=Work.replay(w,record,(s,[line])=>A.run(s,line));
  assert.deepEqual(replay.z.trail.map(r=>r.code),codes);
  assert.equal(Work.gate(replay.z),'complete');
  assert.equal(Work.score(replay.z),100);
  assert.deepEqual(replay.s,s);
  for(const cmd of ['ls','pwd'])A.run(s,cmd);
  assert.deepEqual(verify(),[true,true]);
});

test('W3 · provjeri odgovarajući račun, paket i putanju',()=>{
  const {s,run,check} = prepare('W3',2);
  assert.equal(check(2,'gpg -o drugo.gpg -c /srv/termin.txt'),false);
  assert.equal(check(2,'gpg --output termin.gpg --symmetric /srv/termin.txt'),true);
  assert.equal(check(3,'cat /srv/termin.txt'),false);
  assert.equal(check(3,'sudo -u marko cat /srv/./termin.txt'),true);
  assert.equal(check(4,'chmod 600 drugo.gpg'),false);
  assert.equal(check(4,'chmod 600 /srv/termin.txt'),true);
  assert.equal(check(5,'sudo -u ana cat /srv/termin.txt'),false);
  assert.equal(check(5,'sudo -u marko cat /srv/nepostoji.txt'),false);
  assert.equal(check(5,'sudo -u marko cat /srv/termin.txt'),true);
  const {editor}=run('nano /srv/termin.txt');
  assert.equal(check(6,'echo "Robotika 15" >> /srv/termin.txt'),false);
  A.write(s,editor.path,'Robotika 15\n',false,editor.user);
  assert.equal(Work.problem(A.workshops.find(w=>w.id==='W3'),6).check(s,
    {cmd:'nano',code:0,user:editor.user,path:editor.path,saved:true}),true);
  run('cp /srv/nastavnik.sha256 drugi.popis');
  assert.equal(check(7,'sha256sum -c drugi.popis'),false);
  assert.equal(check(7,compare),true);
  run('chmod 000 /srv/termin.txt');
  assert.equal(check(7,compare),false);
  run('chmod 600 /srv/termin.txt');
  assert.equal(check(8,'gpg -d termin.gpg'),false);
  assert.equal(check(8,'gpg --decrypt termin.gpg --output obnova.txt'),true);
  assert.equal(check(9,'sha256sum obnova.txt'),false);
  assert.equal(check(9,'sha256sum /srv/termin.txt ./obnova.txt'),true);
  assert.equal(check(10,'cp obnova.txt nekamo.txt'),false);
  assert.equal(check(10,'cp ./obnova.txt /srv/termin.txt'),true);
  assert.equal(check(11,'sha256sum -c drugi.popis'),false);
  assert.equal(check(11,'sha256sum --check /srv/nastavnik.sha256'),true);
  assert.equal(s.fs[source].text,'Robotika 14\n');
});

test('W3 · promjenu dozvola, paketa ili pouzdanog popisa treba popraviti',()=>{
  const {run,verify} = prepare('W3',12);
  run('chmod 644 /srv/termin.txt');
  assert.deepEqual(verify(),[false,true]);
  run('chmod 600 /srv/termin.txt');
  run('chmod 644 obnova.txt');
  assert.deepEqual(verify(),[true,false]);
  run('chmod 600 obnova.txt');
  run('echo paket > termin.gpg');
  assert.deepEqual(verify(),[true,false]);
  run('mv termin.gpg stari.gpg');
  run('gpg -o termin.gpg -c /srv/termin.txt');
  assert.deepEqual(verify(),[true,true]);
  run('sudo chmod 644 /srv/nastavnik.sha256');
  assert.deepEqual(verify(),[false,true]);
  run('sudo chmod 444 /srv/nastavnik.sha256');
  assert.deepEqual(verify(),[true,true]);
});

test('W4 · ne prihvaćaj pogrešnu uslugu, klijenta ni gašenje vatrozida',()=>{
  const {run,check} = prepare('W4');
  assert.equal(check(0,'ss -ltn'),false);
  assert.equal(check(1,'sudo ufw status'),false);
  assert.equal(check(2,portal),false);
  assert.equal(check(3,'klijent curl http://localhost'),false);
  assert.equal(check(3,'klijent ssh ucenik@ubuntu hostname'),false);
  assert.equal(check(3,'klijent curl http://192.168.56.20/'),true);
  run('sudo ufw disable');
  assert.equal(check(4,'curl http://localhost'),false);
  assert.equal(check(5,portal),false);
  run('sudo ufw enable');
  run('sudo ufw allow 22/tcp');
  run('sudo ufw allow 80/tcp');
  assert.equal(check(5,portal),false);
  run('sudo ufw delete allow 22/tcp');
  assert.equal(check(4,'curl http://127.0.0.1:80'),true);
  assert.equal(check(5,'curl http://localhost'),false);
  assert.equal(check(5,portal),true);
  assert.equal(check(6,'sudo ufw status numbered'),false);
  assert.equal(check(7,'klijent ssh ucenik@ubuntu whoami'),false);
  assert.equal(check(8,'sudo systemctl disable apache2'),false);
  assert.equal(check(8,'sudo systemctl stop apache2.service'),true);
  assert.equal(check(9,'curl http://localhost'),false);
  run('sudo ufw delete allow 80/tcp');
  assert.equal(check(9,portal),false);
  run('sudo ufw allow 80/tcp');
  assert.equal(check(9,portal),true);
  assert.equal(check(10,'systemctl status ssh'),false);
  assert.equal(check(10,'systemctl status apache2'),true);
  run('sudo systemctl start apache2');
  assert.equal(check(11,portal),false);
  run('sudo systemctl enable apache2');
  assert.equal(check(11,portal),true);
});

test('W4 · završna provjera odvojeno prati UFW i stanje servisa',()=>{
  const {run,verify} = prepare('W4',12);
  run('sudo ufw allow 445/tcp');
  assert.deepEqual(verify(),[false,true]);
  run('sudo ufw delete allow 445/tcp');
  run('sudo ufw default allow incoming');
  assert.deepEqual(verify(),[false,true]);
  run('sudo ufw default deny incoming');
  run('sudo systemctl disable apache2');
  assert.deepEqual(verify(),[true,false]);
  run('sudo systemctl enable apache2');
  run('sudo systemctl stop apache2');
  assert.deepEqual(verify(),[true,false]);
  run('sudo systemctl start apache2');
  assert.deepEqual(verify(),[true,true]);
});
