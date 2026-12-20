const test=require('node:test');
const assert=require('node:assert/strict');
for (const name of ['shell','access','system','security','scripts','network','envelope','basics','os','sis']) {
  require('../src/'+name+'.js');
}
const A=globalThis.LA;
A.assessments=[];
require('../src/examAccess.js');
const [garden,workshop]=A.assessments;
const start=exam=>{ const s=A.create(); exam.setup(s); return s; };
const run=(s,...commands)=>{
  for (const command of commands) {
    const r=A.run(s,command);
    assert.equal(r.code,0,command+' · '+r.out);
  }
};
const grades=(exam,s)=>exam.tasks.map(t=>t.check(s));
const passed=Array(8).fill(true);

test('SIS1 · usporedive vještine, lekcije i pitanja',()=>{
  assert.deepEqual(A.assessments.map(e=>e.id),['SIS1A','SIS1B']);
  assert.deepEqual(garden.tasks.map(t=>[t.skill,t.review]),workshop.tasks.map(t=>[t.skill,t.review]));
  for (const e of A.assessments) {
    assert.equal(e.tasks.length,8);
    assert.equal(e.questions.length,2);
    assert.ok(e.tasks.every(t=>t.skill.length<40));
    assert.ok([...e.tasks,...e.questions].every(t=>A.lessons.some(l=>l.id===t.review)));
    assert.ok(e.questions.every(q=>new Set(q.options).size===3));
    const [acl,mask]=e.questions;
    assert.match(acl.options[acl.answer],e===garden?/osobnog ACL zapisa/:/Samo čitati/);
    assert.equal(mask.options[mask.answer],e===garden?'`640`':'`770`');
  }
});

for (const e of A.assessments) {
  const isGarden=e===garden;
  const [base,team,old,lead,future,sheet,guest,dual,mine,log,entry]=isGarden ?
    ['/srv/staklenik','vrtlari','ana','marko','dora','zalijevanje.txt','berba.txt','sadnice.txt','sjeme.txt','Sjetva','grah.txt'] :
    ['/srv/radionica','majstori','marko','ana','vid','popravci.txt','pregled.txt','motori.txt','alat.txt','Pregledi','stol.txt'];
  const shared=base+'/smjena/'+sheet,editor=isGarden?lead:'iva',reader=isGarden?'iva':lead;
  const solved=()=>{
    const s=start(e);
    run(s,...e.tasks.flatMap(t=>t.solution));
    assert.deepEqual(grades(e,s),passed);
    return s;
  };
  test(e.id+' · svaki rezultat vrijedi zasebno i u obrnutom redoslijedu',()=>{
    const reverse=start(e);
    assert.deepEqual(grades(e,reverse),Array(8).fill(false));
    for (let i=7;i>=0;i--) {
      const t=e.tasks[i], s=start(e);
      run(s,...t.solution);
      assert.deepEqual(grades(e,s),passed.map((_,j)=>i===j),t.goal);
      run(reverse,...t.solution);
      assert.deepEqual(grades(e,reverse),passed.map((_,j)=>j>=i),t.goal);
    }
    const s=solved();
    for (const name of [old,future,'iva']) assert.equal(A.can(s,shared,4,name),false);
    assert.ok(A.can(s,shared,4,lead));
    assert.equal(A.can(s,shared,2,lead),isGarden);
    assert.ok(A.can(s,base+'/'+guest,4,'iva'));
    assert.equal(A.can(s,base+'/'+guest,2,'iva'),!isGarden);
    assert.equal(A.can(s,base+'/'+guest,4,old),false);
    assert.ok(A.can(s,base+'/'+dual,6,editor));
    assert.ok(A.can(s,base+'/'+dual,4,reader));
    assert.equal(A.can(s,base+'/'+dual,2,reader),false);
    assert.equal(A.can(s,base+'/'+mine,4,'ucenik'),false);
    assert.ok(A.can(s,base+'/'+mine,6,lead));
  });

  test(e.id+' · drugi postupci i relativne putanje daju iste bodove',()=>{
    const s=start(e);
    run(s,'sudo usermod --groups projekt '+old,'sudo adduser '+future,'sudo chmod go= /home/'+future,
      'cd '+base,'sudo chown :'+team+' smjena smjena/'+sheet,'chmod o= smjena',
      'chmod g='+(isGarden?'rw':'r')+',o= smjena/'+sheet,
      'setfacl -b '+guest,'setfacl -m u:iva:'+(isGarden?'r--':'rw-')+' '+guest,
      'chmod g+w '+dual,'sudo chmod go= '+mine,'sudo chown '+lead+': '+mine,
      'cd ~','mkdir '+log,'touch '+log+'/'+entry,'chmod go= '+log+' '+log+'/'+entry,'umask 0077');
    assert.deepEqual(grades(e,s),passed);
  });

  test(e.id+' · ispis rezultata, slično ime ili djelomična izrada nisu dokaz',()=>{
    const s=start(e);
    run(s,'echo 750 660 rw- 077','sudo useradd '+future,'umask 077','mkdir '+log,'touch '+log+'/drugo.txt',
      'sudo usermod -G "" '+old,'setfacl -m u:iva:'+(isGarden?'r--':'rw-')+' '+base+'/'+guest);
    assert.deepEqual(grades(e,s),Array(8).fill(false));
  });

  test(e.id+' · naknadne izmjene poništavaju samo pogođene rezultate',()=>{
    const baseline=solved();
    for (const [i,cmd] of [
      [0,'sudo usermod -aG '+team+' '+old],
      [0,'sudo usermod -aG sudo '+lead],
      [0,'sudo usermod -aG '+team+' iva'],
      [1,'sudo usermod -aG sudo '+future],
      [1,'sudo usermod -s /bin/false '+future],
      [1,'sudo chmod 750 /home/'+future],
      [2,'chmod 755 '+base+'/smjena'],
      [2,'chmod 000 '+base+'/smjena'],
      [2,'setfacl -m u:iva:r-x '+base+'/smjena'],
      [3,'sudo chgrp projekt '+shared],
      [3,'chmod o+r '+shared],
      [3,'echo promjena > '+shared],
      [4,'setfacl -m u:'+old+':r-- '+base+'/'+guest],
      [4,'setfacl -m g::r-- '+base+'/'+guest],
      [4,'setfacl -m m::--- '+base+'/'+guest],
      [4,'setfacl -m u:iva:rw-,m::r-- '+base+'/'+guest],
      [5,'setfacl -m u:'+reader+':rw- '+base+'/'+dual],
      [5,'setfacl -m m::r-- '+base+'/'+dual],
      [5,'setfacl -m g:projekt:r-- '+base+'/'+dual],
      [6,'sudo chgrp projekt '+base+'/'+mine],
      [6,'sudo chmod 640 '+base+'/'+mine],
      [7,'umask 022'],
      [7,'echo test > '+log+'/'+entry],
      [7,'chmod 750 '+log]
    ]) {
      const s=JSON.parse(JSON.stringify(baseline));
      run(s,cmd);
      assert.deepEqual(grades(e,s),passed.map((_,j)=>j!==i),cmd);
    }
  });
}
