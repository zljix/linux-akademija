'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['shell','access','system','security','scripts','network','envelope','basics','os','sis']){
  require('../src/'+name+'.js');
}
const A=globalThis.LA;
A.assessments=[];
require('../src/examAdmin.js');

const fresh=exam=>{const s=A.create();exam.setup(s);return s;};
function run(s,commands){
  for(const cmd of commands){
    const r=A.run(s,cmd);
    assert.equal(r.code,0,cmd+' → '+r.out);
  }
}
function checkAll(s,exam,expected){
  const before=structuredClone(s);
  assert.deepEqual(exam.tasks.map(task=>task.check(s)),expected);
  assert.deepEqual(s,before,'Ocjenjivanje ne smije mijenjati računalo.');
}

test('OS2 · isti ishodi, različiti scenariji i valjane poveznice',()=>{
  const [a,b]=A.assessments;
  assert.deepEqual(A.assessments.map(e=>e.id),['OS2A','OS2B']);
  assert.notEqual(a.title,b.title);
  assert.deepEqual(a.tasks.map(t=>[t.skill,t.review]),b.tasks.map(t=>[t.skill,t.review]));
  for(const exam of A.assessments){
    assert.equal(exam.tasks.length,8);
    assert.equal(exam.questions.length,2);
    for(const entry of [...exam.tasks,...exam.questions])assert.ok(A.lessons.some(l=>l.id===entry.review));
    for(const q of exam.questions){
      assert.equal(new Set(q.options).size,3);
      assert.ok(q.options[q.answer] && q.why);
    }
  }
});

for(const exam of A.assessments){
  const first=exam.variant==='A', tasks=exam.tasks;
  const live=first?'razglas':'galerija', later=first?'nastava':'obavijesti';
  const point=first?'/mnt/scena':'/mnt/izlozba', file=first?'zvuk.txt':'postav.txt';
  const script=first?'proba.sh':'zaslon.sh', archive=first?'rezija.tar':'odabir.tar';
  const restored=first?'prva_proba':'prvi_izbor', doc=first?'stanke.txt':'trajanje.txt';
  const ps=first?'ps -A -o pid,ni,rss,comm':'ps -A -o pid,comm,rss,ni';

  test(exam.id+' · svaki rezultat je samostalan i vrijedi u oba redoslijeda',()=>{
    for(const order of [tasks,[...tasks].reverse()]){
      const s=fresh(exam), earned=tasks.map(()=>false);
      checkAll(s,exam,earned);
      for(const task of order){
        run(s,task.solution);
        earned[tasks.indexOf(task)]=true;
        checkAll(s,exam,earned);
      }
    }
  });

  test(exam.id+' · prihvaća druge valjane oblike i rad iz drugog direktorija',()=>{
    const s=fresh(exam);
    const uuid=A.run(s,'sudo blkid /dev/sdb1').out.match(/UUID="([^"]+)"/)[1];
    run(s,[
      'sudo apt-get update','sudo apt-get -y '+(first?'install':'purge')+' htop',
      first?'renice 15 425':'renice 11 421',first?'kill -15 421':'kill -SIGTERM 425',
      'sudo systemctl restart '+live+'.service','sudo systemctl disable '+live+'.service',
      'sudo systemctl stop '+later+'.service','sudo systemctl enable '+later+'.service',
      'sudo mkdir -p '+point,'sudo mount UUID='+uuid+' '+point,
      'echo "#!/bin/bash" > '+script,'echo "'+(first?ps:'free -m')+'" >> '+script,
      'echo "'+(first?'free -m':ps)+'" >> '+script,
      'mkdir -p '+restored,'cd '+restored,'tar xvf ../'+archive
    ]);
    checkAll(s,exam,tasks.map(()=>true));
  });

  test(exam.id+' · lažna izvješća i djelomične promjene nisu dovoljni',()=>{
    const s=fresh(exam);
    run(s,[
      'sudo apt '+(first?'install':'remove')+' htop',
      'echo "NI" > procesi.txt','echo "active" > '+live+'.txt',
      'sudo systemctl start '+live,'sudo systemctl enable '+later,
      'sudo mkdir '+point,'sudo touch '+point+'/'+file,
      'mkdir '+restored,'cp '+doc+' '+restored+'/'
    ]);
    const reports=first?[ps,'free -m']:['free -m',ps];
    run(s,[reports[0]+' > spremljeno.txt',reports[1]+' >> spremljeno.txt',
      'echo "cat spremljeno.txt" > '+script,'echo "free -m > kopija.txt" >> '+script,
      'echo "'+ps+' >> kopija.txt" >> '+script]);
    checkAll(s,exam,tasks.map(()=>false));
  });

  test(exam.id+' · bodovi ovise o završnom stanju',()=>{
    const s=fresh(exam);
    run(s,tasks.flatMap(t=>t.solution));
    const changes=[
      [0,'sudo apt '+(first?'remove':'install')+' htop'],
      [1,first?'renice 16 425':'renice 12 421'],
      [3,'sudo systemctl enable '+live],[3,'sudo systemctl stop '+live],
      [4,'sudo systemctl start '+later],[4,'sudo systemctl disable '+later],
      [5,'sudo umount '+point],[5,'sudo chmod 600 '+point+'/'+file],[5,'sudo rm /etc/fstab'],
      [6,'echo "free -h" > '+script],[6,'chmod 000 '+script],
      [7,'echo izmjena > '+restored+'/'+doc],[7,'tar -xf '+archive],[7,'rm '+archive]
    ];
    for(const [index,cmd] of changes){
      const changed=structuredClone(s);
      run(changed,[cmd]);
      checkAll(changed,exam,tasks.map((_,i)=>i!==index));
    }
  });
}
