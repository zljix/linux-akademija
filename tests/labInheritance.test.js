'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for (const part of ['shell','access','system','security','workshops','labInheritance']) require('../src/'+part+'.js');
const A=globalThis.LA,W=A.Work,l=A.workshops.find(w=>w.id==='W16');
const task=i=>W.problem(l,i);
const atlas='/srv/atlas',src='/srv/izrada/staza.txt',copy=atlas+'/kopija.txt',moved=atlas+'/staza.txt';
const south=atlas+'/jug',bridge=south+'/most.txt',notice=atlas+'/oglas.txt';
function prepare(count=0) {
  const s=A.create();
  l.setup(s);
  const run=cmd=>A.run(s,cmd);
  const check=(i,cmd)=>task(i).check(s,run(cmd));
  const result=()=>l.verify.map(v=>v.check(s));
  for (let i=0;i<count;i++) {
    const t=task(i);
    assert.equal(t.check(s,t.solution.map(run).at(-1)),true,t.goal);
  }
  return {s,run,check,result};
}

test('W16 · svih 90 minuta, primjeri, dokazi i ponovna izvedba do 100 bodova',()=>{
  const {s,run,result}=prepare(),rec=W.record();
  assert.deepEqual(result(),[false,false]);
  assert.deepEqual(l.phases.map(p=>[p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  let i=0;
  for (const phase of l.phases) {
    const demo=structuredClone(s);
    const outputs=phase.example.map(cmd=>{
      const r=A.run(demo,cmd);
      assert.equal(r.code,0,cmd+' · '+r.out);
      return r.out;
    });
    assert.ok(outputs.some(out=>out.trim()));
    for (const t of phase.tasks) {
      for (const [k,line] of t.solution.entries()) {
        rec.log.push([line,12]);
        const r=run(line);
        assert.equal(t.check(s,r),k===t.solution.length-1,line);
        assert.equal(t.check(s,A.run(structuredClone(s),'echo "Permission denied"')),false,line);
      }
      i++;
      if (i===2) rec.log.push({step:'prediction',choice:0});
      if (i===6) rec.log.push({step:'compare',choice:0},{step:'compare',choice:l.predict.answer});
    }
  }
  assert.deepEqual(result(),[true,true]);
  rec.log.push({step:'finish',choice:l.finish.answer});
  const restored=JSON.parse(JSON.stringify(rec));
  W.validate(restored,assert.ok);
  const {s:state,z}=W.replay(l,restored,(s,[line])=>A.run(s,line));
  assert.deepEqual(state,s);
  assert.equal(z.i,12);
  assert.equal(W.gate(z),'complete');
  assert.equal(W.score(z),100);
  assert.deepEqual(z.trail.map(r=>r.code),[0,0,0,0,0,1,0,0,0,1,1,0]);
  run('ls -l '+atlas);run('pwd');
  assert.deepEqual(result(),[true,true]);
});

test('W16 · podaci računa, stvarni izlaz stat i grupa odredišta',()=>{
  const {run,check,s}=prepare();
  assert.equal(check(0,'id marko'),false);
  assert.equal(check(0,'id -Gn ana'),true);
  run('umask 027');
  assert.equal(check(1,'stat '+src+' '+atlas),false);
  run('sudo chmod 2750 '+atlas);
  assert.equal(check(1,'stat '+atlas),false);
  assert.equal(check(1,'stat -c "2750 projekt 640 ucenik" '+src+' '+atlas),false);
  assert.equal(check(1,'stat '+src+' '+atlas),true);
  run('cd /srv');
  assert.equal(check(2,'sudo cp izrada/staza.txt atlas/kopija.txt'),false);
  run('rm '+copy);
  assert.equal(check(2,'cp izrada/staza.txt atlas/kopija.txt'),true);
  assert.equal(s.fs[copy].group,'projekt');
  assert.equal(s.fs[src].group,'ucenik');
  assert.equal(check(3,'sudo -u marko cat atlas/kopija.txt'),false);
  assert.equal(check(3,'sudo -u ana cat atlas/kopija.txt'),true);
  assert.equal(check(4,'cp izrada/staza.txt atlas'),false);
  run('rm atlas/staza.txt');
  assert.equal(check(4,'mv izrada/staza.txt atlas/staza.txt'),true);
  assert.equal(s.fs[moved].group,'ucenik');
  assert.equal(s.fs[copy].text,s.fs[moved].text);
  assert.equal(s.fs[copy].mode,s.fs[moved].mode);
  assert.equal(check(5,'sudo -u ana cat '+src),false);
  assert.equal(check(5,'sudo -u ana cat '+copy),false);
  assert.equal(check(5,'sudo -u ana cat '+moved),true);
  run('chmod o+r '+moved);
  assert.equal(check(6,'sudo -u marko cat '+moved),false);
  run('chmod o-r '+moved);run('sudo chown :projekt '+moved);
  assert.equal(check(6,'sudo -u marko cat '+moved),true);
});

test('W16 · podmapa i nova datoteka nasljeđuju grupu, prepisivanje oglasa čuva prava',()=>{
  const {s,run,check}=prepare(7);
  run('mkdir '+south);
  assert.equal(s.fs[south].mode,0o2750);
  assert.equal(check(7,'stat -c "%G %a" '+south),true);
  run('echo "Most je otvoren" > '+bridge);
  assert.equal(s.fs[bridge].group,'projekt');
  assert.equal(s.fs[bridge].mode,0o640);
  assert.equal(check(8,'cat '+bridge),false);
  assert.equal(check(8,'sudo -u ana cat '+bridge),true);
  assert.equal(check(9,'sudo -u iva test -r '+notice),false);
  assert.equal(check(9,'sudo -u iva test -w '+bridge),false);
  assert.equal(check(9,'sudo -u iva test -r '+bridge),true);
  assert.equal(check(10,'sudo -u marko test -r '+notice),false);
  const initial=structuredClone(s.fs[notice]);
  run('cp '+bridge+' '+notice);
  assert.deepEqual(s.fs[notice],{...initial,text:s.fs[bridge].text});
  assert.equal(check(10,'sudo -u marko test -r '+notice),true);
  run('chmod 644 '+notice);
  assert.equal(check(11,'sudo -u marko cat '+notice),false);
  run('chmod 640 '+notice);
  assert.equal(check(11,'sudo -u marko cat '+notice),true);
});

test('W16 · oporavak nakon preširokih ovlasti, promjene maske i gubitka sadržaja',()=>{
  const {run,result}=prepare(12);
  for (const [breakIt,repair,expected] of [
    ['umask 022','umask 027',[false,true]],
    ['sudo chmod g-s '+atlas,'sudo chmod g+s '+atlas,[false,true]],
    ['sudo chgrp ucenik '+moved,'sudo chgrp projekt '+moved,[false,true]],
    ['sudo chmod g-s '+south,'sudo chmod g+s '+south,[true,false]],
    ['chmod 660 '+bridge,'chmod 640 '+bridge,[true,false]],
    ['echo staro > '+notice,'cp '+bridge+' '+notice,[true,false]],
    ['setfacl -m u:iva:r-- '+notice,'setfacl -b '+notice,[true,false]]
  ]) {
    assert.equal(run(breakIt).code,0,breakIt);
    assert.deepEqual(result(),expected,breakIt);
    assert.equal(run(repair).code,0,repair);
    assert.deepEqual(result(),[true,true],repair);
  }
});
