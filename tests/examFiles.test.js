const test=require('node:test');
const assert=require('node:assert/strict');
for(const m of ['shell','access','system','security','scripts','network','envelope','basics','os','sis']){
  require('../src/'+m+'.js');
}
const A=globalThis.LA;
A.assessments=[];
require('../src/examFiles.js');
const [race,fair]=A.assessments;
const start=l=>{const s=A.create();l.setup(s);return s};
const run=(s,...commands)=>{
  for(const cmd of commands){
    const r=A.run(s,cmd);
    assert.equal(r.code,0,cmd+' · '+r.out);
  }
};
const grades=(l,s)=>l.tasks.map(t=>t.check(s));
const solve=(l,s)=>l.tasks.forEach(t=>run(s,...t.solution));
const mask=failed=>Array.from({length:8},(_,i)=>!failed.includes(i));

test('OS1 · A i B mjere istih osam vještina i imaju jednoznačne završne odgovore',()=>{
  assert.equal(A.assessments.length,2);
  assert.deepEqual([race.id,fair.id],['OS1A','OS1B']);
  assert.deepEqual(race.tasks.map(t=>t.skill),fair.tasks.map(t=>t.skill));
  assert.deepEqual(race.tasks.map(t=>t.review),fair.tasks.map(t=>t.review));
  for(const l of [race,fair]){
    assert.equal(l.tasks.length,8);assert.equal(l.questions.length,2);
    assert.ok(l.reflect.length>40);
    for(const entry of [...l.tasks,...l.questions]){
      assert.ok(A.lessons.some(r=>r.id===entry.review&&/^L0[1-8]$/.test(r.id)));
    }
    const [path,count]=l.questions;
    assert.equal(path.options[path.answer],l===race?'`../Crtezi/letak.txt`':'`../Slike/sajam.txt`');
    assert.match(count.options[count.answer],/^`cat (boce|prodaja)\.txt \| wc -l`$/);
    for(const q of l.questions)assert.equal(new Set(q.options).size,3);
  }
});

test('OS1 · svaki zadatak daje bodove neovisno o drugima, u proizvoljnom redoslijedu',()=>{
  for(const l of [race,fair]){
    const s=start(l),root=s.cwd;
    assert.deepEqual(grades(l,s),Array(8).fill(false));
    const passed=Array(8).fill(false);
    for(const i of [6,4,0,7,5,3,2,1]){
      const t=l.tasks[i];
      run(s,...t.solution);passed[i]=true;
      assert.deepEqual(grades(l,s),passed,t.goal);
    }
    run(s,'cd ~');assert.deepEqual(grades(l,s),mask([]));
    const replay=start(l);solve(l,replay);
    assert.equal(replay.cwd,root);
    assert.deepEqual(grades(l,replay),mask([]));
  }
});

test('OS1 · alternativni cjevovodi, drugo sortiranje kazala i apsolutni put do kopije',()=>{
  for(const l of [race,fair]){
    const s=start(l),p=s.cwd,sites=l===race?'Postaje':'Stolovi';
    run(s,'find '+p+'/'+sites+' -name "*.txt" | sort -r > kazalo.txt',
      'cat "Novi plan/oprema.txt" > '+p+'/za_nabavu.txt',
      'cat prvi.txt drugi.txt | sort > zbirno.txt',
      'cat zahtjevi.txt | grep -i '+(l===race?'voda':'menta')+' | wc -l > broj.txt',
      'cat biljeska.txt dopuna.txt > zajedno.txt','mv zajedno.txt biljeska.txt');
    assert.deepEqual(grades(l,s),mask([0,3,4]));
    run(s,'cd '+sites,'find . -name "*.txt" > ../kazalo.txt');
    assert.equal(l.tasks[1].check(s),false,'relativne putanje nisu apsolutne');
    run(s,'find '+p+'/'+sites+'/. -name "*.txt" > ../kazalo.txt');
    assert.equal(l.tasks[1].check(s),true);
  }
});

test('OS1 · ispis bez datoteke, pogrešan plan i premješten probni sadržaj ne prolaze',()=>{
  for(const l of [race,fair]){
    const s=start(l),form=l===race?'staza.txt':'cjenik.txt';
    run(s,'echo '+(l===race?'4':'3'),'touch kriva.txt',
      'cp "Stari plan/oprema.txt" za_nabavu.txt','mv Ulaz/'+form+' .','mv Ulaz Staro',
      'cat dopuna.txt > biljeska.txt','sort prvi.txt drugi.txt | uniq > zbirno.txt');
    assert.deepEqual(grades(l,s),Array(8).fill(false));
    run(s,'rm Staro/.proba');
    assert.deepEqual(grades(l,s),mask([0,1,2,4,5,6,7]));
  }
});

test('OS1 · gubitak izvornika ili promjena već točnog rezultata ukida samo pripadni bod',()=>{
  for(const l of [race,fair]){
    const s=start(l);solve(l,s);
    const dir=l===race?'Druga smjena':'Jutarnja grupa';
    const breakage=[
      'echo x > "Smjene/'+dir+'/zamjene.txt"',
      'cat kazalo.txt > kopija.txt',
      'rm "Novi plan/oprema.txt"',
      'mkdir Ulaz',
      'echo x >> satnica.txt',
      'rm dopuna.txt',
      'chmod 000 broj.txt',
      'echo x >> drugi.txt'
    ];
    for(const [i,cmd] of breakage.entries()){
      const changed=structuredClone(s);
      run(changed,cmd);
      if(i===1)run(changed,'cat kopija.txt >> kazalo.txt');
      assert.deepEqual(grades(l,changed),mask([i]));
    }
  }
});
