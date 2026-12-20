'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const m of ['shell','access','system','security','workshops','labFiles'])require('../src/'+m+'.js');
const A=globalThis.LA;
const [disk,backups]=A.workshops;
const tasks=lab=>lab.phases.flatMap(p=>p.tasks);
const evaluate=(s,lab)=>lab.verify.map(v=>v.check(s));
function before(lab,n){
  const s=A.create();
  lab.setup(s);
  for(const t of tasks(lab).slice(0,n))for(const cmd of t.solution)A.run(s,cmd);
  return s;
}
function accepts(lab,s,n,cmd){
  return tasks(lab)[n].check(s,A.run(s,cmd))===true;
}

for(const lab of A.workshops)test(lab.id+' · primjeri, kumulativni zadaci i ponavljanje zapisa',()=>{
  const s=before(lab,0), rec=A.Work.record();
  assert.deepEqual(evaluate(s,lab),[false,false]);
  assert.deepEqual(lab.phases.map(p=>p.tasks.length),[2,2,2,4,2]);
  assert.equal(lab.phases.reduce((v,p)=>v+p.minutes,0),90);
  let i=0;
  for(const phase of lab.phases){
    const demo=structuredClone(s);
    for(const cmd of phase.example)assert.equal(A.run(demo,cmd).code,0,cmd);
    for(const t of phase.tasks){
      if(i===2||i===6)rec.log.push({step:i===2?'prediction':'compare',choice:lab.predict.answer});
      assert.ok(!accepts(lab,s,i,'echo OK'));
      t.solution.forEach((cmd,j)=>{
        rec.log.push([cmd,12]);
        const r=A.run(s,cmd);
        assert.equal(t.check(s,r)===true,j===t.solution.length-1,cmd+' → '+r.out);
        if(r.code)assert.equal(r.code,1,cmd);
      });
      i++;
    }
  }
  assert.deepEqual(evaluate(s,lab),[true,true]);
  A.run(s,'ls ~');
  A.run(s,'pwd');
  assert.deepEqual(evaluate(s,lab),[true,true]);
  rec.log.push({step:'finish',choice:lab.finish.answer});
  const replay=A.Work.replay(lab,JSON.parse(JSON.stringify(rec)),(state,[line])=>A.run(state,line));
  assert.equal(A.Work.gate(replay.z),'complete');
  assert.equal(A.Work.score(replay.z),100);
  assert.deepEqual(replay.z.trail.map((r,j)=>r.code?j:null).filter(j=>j!==null),lab===disk?[3,10]:[10]);
});

test('W5 · ista putanja na dva sustava i razlikovanje pogrešaka',()=>{
  const s=before(disk,2);
  assert.ok(!accepts(disk,s,2,'df -hT /mnt'));
  assert.ok(accepts(disk,s,2,'df -T -h /mnt/mjere/'));
  assert.ok(!accepts(disk,s,3,'cat /mnt/mjere/jutro1.txt'));
  assert.ok(accepts(disk,s,3,'cat /mnt/mjere/jutro.txt'));
  assert.equal(A.run(s,'sudo mount /dev/sdb1 /mnt/mjere').code,0);
  assert.ok(!accepts(disk,s,4,'df -hT'));
  assert.ok(accepts(disk,s,4,'df -hT /mnt/mjere'));
  assert.ok(!accepts(disk,s,5,'cat ~/podne.txt'));
  assert.ok(accepts(disk,s,5,'cat /mnt/mjere/jutro.txt'));
});

test('W5 · ručno montiranje ne dokazuje ispravak tablice, povrat nakon pogreške',()=>{
  const s=before(disk,10);
  assert.ok(!accepts(disk,s,10,'mount -a'));
  assert.ok(accepts(disk,s,10,'sudo mount -a'));
  const ed=A.run(s,'sudo nano /etc/fstab').editor;
  A.write(s,ed.path,ed.text.replace('7143','7134'),false,ed.user);
  A.run(s,'sudo mount /dev/sdb1 /mnt/mjere');
  const read='cat /mnt/mjere/jutro.txt /mnt/mjere/podne.txt';
  assert.ok(!accepts(disk,s,11,read));
  A.run(s,'sudo umount /mnt/mjere');
  A.run(s,'sudo mount -a');
  assert.ok(accepts(disk,s,11,read));
  assert.deepEqual(evaluate(s,disk),[true,true]);
  A.run(s,'echo promjena > ~/podne.txt');
  assert.deepEqual(evaluate(s,disk),[true,false]);
  A.run(s,'cp /mnt/mjere/podne.txt ~/podne.txt');
  assert.deepEqual(evaluate(s,disk),[true,true]);
  A.write(s,ed.path,ed.text.replace('7143','7134').split('\n').slice(2).join('\n'),false,ed.user);
  assert.deepEqual(evaluate(s,disk),[false,true]);
});

test('W6 · bez prve izmjene nema prolaza, dva povrata moraju biti neovisna',()=>{
  const s=before(backups,2);
  assert.ok(!accepts(backups,s,2,'tar -xf ~/i2.tar -C ~/A'));
  A.run(s,'tar -xf ~/i1.tar -C ~/A');
  assert.ok(accepts(backups,s,2,'tar -xf ~/i2.tar -C ~/A'));
  A.run(s,'cd ~/B');
  assert.ok(!accepts(backups,s,3,'sha256sum -c /srv/t2.sha256'));
  A.run(s,'cd ~/A');
  assert.ok(accepts(backups,s,3,'sha256sum -c /srv/t2.sha256'));
  assert.ok(!accepts(backups,s,4,'tar -xf ~/d2.tar -C ~/A'));
  assert.ok(accepts(backups,s,4,'tar -xf ~/d2.tar -C ~/B'));
  assert.ok(!accepts(backups,s,5,'sha256sum -c /srv/t2.sha256'));
  A.run(s,'cd ~/B');
  assert.ok(accepts(backups,s,5,'sha256sum -c /srv/t2.sha256'));
});

test('W6 · točan skup promjena, stara verzija nasuprot izostanku datoteke',()=>{
  const s=before(backups,8);
  assert.ok(!accepts(backups,s,8,'tar -cf ~/i3.tar izvor'));
  assert.ok(accepts(backups,s,8,'tar -cf ~/i3.tar izvor/pravila.txt'));
  assert.ok(!accepts(backups,s,9,'tar -cf ~/d3.tar izvor/plan.txt izvor/karta.txt'));
  assert.ok(accepts(backups,s,9,'tar -cf ~/d3.tar izvor/pravila.txt izvor/plan.txt izvor/karta.txt'));
  for(const cmd of tasks(backups)[10].solution.slice(0,-1))A.run(s,cmd);
  const verify='sha256sum -c /srv/t3.sha256';
  A.run(s,'rm izvor/plan.txt');
  assert.ok(!accepts(backups,s,10,verify));
  A.run(s,'cp ~/izvor/plan.txt izvor/');
  assert.ok(accepts(backups,s,10,verify));
  A.run(s,'tar -xf ~/d3.tar');
  assert.ok(accepts(backups,s,11,verify));
  assert.deepEqual(evaluate(s,backups),[true,true]);
  A.run(s,'cp ~/i3.tar ~/d3.tar');
  assert.deepEqual(evaluate(s,backups),[true,false]);
  A.run(s,'tar -cf ~/d3.tar izvor/plan.txt izvor/karta.txt izvor/pravila.txt');
  assert.deepEqual(evaluate(s,backups),[true,true]);
  A.run(s,'echo drugo > ~/B/izvor/karta.txt');
  assert.deepEqual(evaluate(s,backups),[false,true]);
});
