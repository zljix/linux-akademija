const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const k of ['shell','access','system','security','scripts','network','envelope','basics','os','sis']) require('../src/'+k);
const A=globalThis.LA;
A.assessments=[];
require('../src/examDefence');
const home='/home/ucenik/';
function run(s,...commands){
  for(const command of commands){
    const r=A.run(s,command);
    assert.equal(r.code,0,command+' • '+r.out);
  }
}
test('SIS2 ima dvije usporedive inačice i poznate lekcije za ponavljanje',()=>{
  const [a,b]=A.assessments;
  assert.deepEqual(A.assessments.map(e=>e.id),['SIS2A','SIS2B']);
  const skills=e=>e.tasks.map(t=>[t.skill,t.review]);
  assert.deepEqual(skills(a),skills(b));
  assert.notEqual(a.title,b.title);
  for(const e of [a,b]){
    assert.equal(e.tasks.length,8);
    assert.equal(e.questions.length,2);
    for(const entry of [...e.tasks,...e.questions]) assert.ok(A.lessons.some(l=>l.id===entry.review),entry.review);
    for(const question of e.questions){
      assert.equal(new Set(question.options).size,3);
      assert.ok(question.options[question.answer]&&question.why);
    }
  }
});

for(const e of A.assessments){
  const first=e.variant==='A';
  const [tag,ticket,doc1,doc2,remote,local,client,loopback]=first
    ?['sajam','K32','knjige.txt','stolovi.txt','apache2','smbd','curl http://192.168.56.20/','smbclient -L localhost -U ucenik']
    :['modeli','M54','nacrti.txt','materijal.txt','smbd','apache2','smbclient -L 192.168.56.20','curl http://127.0.0.1'];
  const start=()=>{const s=A.create(); e.setup(s); return s};
  const results=s=>e.tasks.map(t=>t.check(s));
  const ok=Array(8).fill(true);
  test(e.id+' rješenja, obnova i neovisnost provjere o radnoj mapi',()=>{
    const s=start();
    assert.deepEqual(results(s),Array(8).fill(false));
    for(const t of e.tasks){ run(s,...t.solution); assert.equal(t.check(s),true,t.skill) }
    run(s,'cd /tmp');
    const before=JSON.stringify(s);
    assert.deepEqual(results(s),ok);
    assert.equal(JSON.stringify(s),before);
    assert.deepEqual(results(JSON.parse(before)),ok);
    assert.equal(A.networkCheck(s,local).reachable,false);
    assert.equal(A.networkCheck(s,remote).reachable,true);
    assert.deepEqual(results(start()),Array(8).fill(false));
  });
  test(e.id+' drukčiji redoslijed, imena servisa, numerički prag i mješovite putanje',()=>{
    const s=start();
    run(s,loopback+' > lokalno.txt','sudo systemctl disable '+local,
      'sudo systemctl disable --now ssh','sudo systemctl enable --now '+remote,
      'sudo ufw allow '+remote,'sudo ufw delete deny '+remote,'klijent '+client+' > klijent.txt');
    assert.deepEqual(results(s),[false,false,false,true,false,false,true,true]);
    run(s,'sudo ufw delete allow ssh','sudo ufw delete allow '+local,'sudo ufw default deny incoming',
      'sha256sum '+home+doc2+' ./'+doc1+' > dokumenti.sha256',
      'logger -p user.notice -t potvrda '+ticket, 'journalctl -p 4 -t '+tag+' > upozorenja.log');
    assert.deepEqual(results(s),ok);
  });
  test(e.id+' običan ispis, pogrešan nalog, izvor ili prioritet ne donose bodove',()=>{
    const s=start();
    run(s,'echo warning > upozorenja.log','echo OK > dokumenti.sha256','echo OK > klijent.txt','echo OK > lokalno.txt',
      'logger -t potvrda -p warning '+ticket);
    assert.deepEqual(results(s),Array(8).fill(false));
    run(s,'journalctl -p warning > upozorenja.log','logger -t potvrda -p notice '+ticket);
    assert.equal(e.tasks[0].check(s),false);
    assert.equal(e.tasks[1].check(s),true);
    run(s,'logger -t potvrda -p notice '+(first?'K21':'M42'));
    assert.equal(e.tasks[1].check(s),false);
    run(s,'sudo logger -t potvrda -p notice '+ticket);
    assert.equal(e.tasks[1].check(s),false);
  });
  test(e.id+' sažeci moraju pripadati obama neizmijenjenim izvornicima',()=>{
    const s=start(), t=e.tasks[2];
    run(s,'sha256sum '+doc1+' ./'+doc1+' > dokumenti.sha256');
    assert.equal(t.check(s),false);
    run(s,...t.solution);
    assert.equal(t.check(s),true);
    run(s,'sha256sum '+doc2+' >> dokumenti.sha256');
    assert.equal(t.check(s),false);
    s.fs[home+doc2].text='Promjena\n';
    run(s,...t.solution);
    assert.equal(t.check(s),false);
  });
  test(e.id+' nekoć valjani dokazi ne nadomještaju ispravne trenutačne postavke',()=>{
    const s=start();
    run(s,...e.tasks.flatMap(t=>t.solution));
    for(const [command,lost] of [
      ['sudo systemctl start ssh',[3]],['sudo systemctl enable ssh',[3]],['sudo ufw disable',[4]],
      ['sudo ufw allow ssh',[5]],['sudo ufw delete allow '+remote,[5,6]],
      ['sudo systemctl stop '+remote,[6]],['sudo systemctl disable '+remote,[6]],
      ['sudo systemctl stop '+local,[7]],['sudo systemctl enable '+local,[7]],
      ['echo OK > klijent.txt',[6]],['echo OK > lokalno.txt',[7]],['echo warning > upozorenja.log',[0]]
    ]){
      const copy=JSON.parse(JSON.stringify(s));
      run(copy,command);
      assert.deepEqual(results(copy),ok.map((_,i)=>!lost.includes(i)),command);
    }
  });
}
