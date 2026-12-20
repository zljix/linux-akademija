// End-to-end regressions for the generated document with a minimal in-memory view.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const modules=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
function build(){
 const els={}, storage=new Map();
 function $(k){return els[k]??={value:'',innerHTML:'',focus(){},scrollTop:0,showModal(){this.open=true},close(){this.open=false},setAttribute(){}}}
 const doc={querySelector:$,addEventListener(){}};
 const box=vm.createContext({document:doc,window:{innerWidth:1000},TextEncoder,TextDecoder,structuredClone,console,
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},scrollTo(){},clearTimeout(){},setTimeout(){}});
 modules.forEach((source,i)=>{
  if(i===modules.length-1)source=source.replace(/\}\)\(\);\s*$/, 'globalThis.ui={openLab,action,run,changeDepth,saveNano,load,validate,report,workUI,teacher,simulate,read:()=>({p,state,n,rec,ws})};})();');
  vm.runInContext(source,box);
 });
 return {...box,$};
}
test('Jedan HTML s 38 razina, 190 ciljeva i tri samostalna slučaja',()=>{
 const {LA}=build();
 assert.deepEqual(Array.from(['L','OS','SIS'],prefix=>LA.lessons.filter(l=>l.id.startsWith(prefix)).length),[8,15,15]);
 assert.equal(LA.challenges.length,3);assert.equal(LA.experiments.length,3);
 assert.equal(new Set([...LA.lessons,...LA.challenges].map(l=>l.id)).size,41);
 for(const l of [...LA.lessons,...LA.challenges]){
  assert.equal(l.tasks.length,5);assert.ok(l.quiz.options[l.quiz.answer]&&l.quiz.why);
  if(l.example){
   const s=LA.create();l.setup?.(s);
   for(const line of l.example.split('\n')){
    const r=LA.run(s,line);assert.equal(r.code,0,l.id+' '+line+' '+r.out);
   }
  }
 }
 assert.doesNotMatch(html,/<script\s+src=|<link[^>]*rel="stylesheet"/);
});
test('Svaki zadatak na sve tri težine, obnova rada i zajednički maksimum',()=>{
 const {ui,LA}=build();
 for(const l of LA.lessons){
  ui.openLab(l.id);
  for(const d of [3,4,5]){
   ui.changeDepth(d);
   const from=ui.read().n;
   for(let i=from;i<d;i++){
    for(const cmd of l.tasks[i].solution)ui.run(cmd);
    assert.equal(ui.read().n,i+1,l.id+' • '+l.tasks[i].goal);
   }
   ui.action('pick',(l.quiz.answer+1)%3);ui.action('answer');
   assert.ok(ui.read().rec.passed<d);
   ui.action('pick',l.quiz.answer);ui.action('answer');
   assert.equal(ui.read().rec.passed,d,l.id);
   ui.openLab(l.id);
   assert.equal(ui.read().n,d,l.id+' • obnova');
   assert.equal(ui.read().rec.max,d);
  }
  ui.changeDepth(3);
  assert.equal(ui.read().rec.max,5);
 }
 const restored=ui.validate(JSON.parse(JSON.stringify(ui.read().p)));
 assert.equal(Object.values(restored.levels).reduce((a,r)=>a+20*r.max,0),3800);
 ui.report();
});
test('Izazovi provjeravaju završno stanje i odvojeno bilježe pokušaje',()=>{
 const {ui,LA}=build();
 for(const l of LA.challenges){
  ui.openLab(l.id);
  assert.ok(l.tasks.every(t=>!t.check(ui.read().state)));
  for(const t of l.tasks)for(const cmd of t.solution)ui.run(cmd);
  ui.action('submitExam');ui.action('pick',l.quiz.answer);ui.action('grade');
  assert.equal(ui.read().rec.result.score,100,l.id);
  ui.action('reset');ui.action('confirm');
  ui.action('submitExam');ui.action('pick',(l.quiz.answer+1)%3);ui.action('grade');
  const r=ui.read().p.exams[l.id];
  assert.equal(r.best,100);assert.equal(r.last,0);assert.equal(r.count,2);
 }
});
test('Izolacija profila, obnova uređivača i prikaz teksta u terminalu',()=>{
 const {ui,$}=build();
 ui.openLab('L01');ui.run('whoami');ui.run('nano test.txt');
 $('#pad').value='<img src=x>Živio Linux!';ui.saveNano();ui.action('close');
 ui.openLab('L01');ui.run('cat test.txt');
 assert.ok($('#transcript').innerHTML.includes('&lt;img src=x&gt;Živio Linux!'));
 assert.equal(ui.read().n,1);
 ui.load('drugi','Drugi');ui.openLab('L01');assert.equal(ui.read().n,0);
 assert.ok(!ui.read().state.fs['/home/ucenik/test.txt']);
 ui.load('guest');ui.openLab('L01');assert.equal(ui.read().n,1);
 assert.throws(()=>ui.validate({format:'LA1',name:'Gost',levels:{test:{}}}));
});
test('OS09 ne prihvaća pogrešan objekt ili sintaksu umjesto odbijenog pisanja',()=>{
 const {ui,LA}=build();ui.openLab('OS09');ui.changeDepth(5);
 const l=LA.lessons.find(l=>l.id==='OS09');
 for(const t of l.tasks.slice(0,3))for(const cmd of t.solution)ui.run(cmd);
 ui.run('echo Probe su u 10 sati. | sudo -u marko cat');assert.equal(ui.read().n,3);
 ui.run('sudo -u marko cat /srv/plan.txt');assert.equal(ui.read().n,4);
 ui.run('sudo -u marko test -w /srv/plan.txt propust');assert.equal(ui.read().n,4);
 ui.run('sudo -u marko test -w /srv/plan.txt');assert.equal(ui.read().n,5);
});
test('SIS06 · nastavak i bodovi iz profila LA1 verzije 0.1.0 na sve tri težine',()=>{
 // The v0.1.0 export stores commands and depth, never an in-memory packet table.
 const commands=['cat poruka.txt','gpg --version','gpg --symmetric poruka.txt','cat poruka.txt',
    'gpg --output povrat.txt --decrypt poruka.txt.gpg','chmod 600 poruka.txt povrat.txt',
    'sha256sum poruka.txt povrat.txt'];
 for(const [depth,solved,length] of [[3,2,3],[3,3,4],[4,4,5],[5,5,7]]){
  const {ui,LA,localStorage}=build();
  const passed=solved===depth?depth:0;
  const previous={log:commands.slice(0,length).map(line=>[line,depth]),max:solved,solved,passed,
   helps:[],attempts:[1,2,1,1,2].slice(0,solved),answers:passed?[0]:[],resets:0};
  localStorage.setItem('linux-akademija.v1.guest',JSON.stringify({format:'LA1',name:'Gost',track:2,
    depth,levels:{SIS06:previous},last:[null,null,'SIS06'],exams:{}}));
  ui.load('guest');
  ui.openLab('SIS06');
  const {n,rec,state}=ui.read();
  assert.equal(n,solved);
  assert.equal(rec.solved,solved);
  assert.equal(rec.max,solved);
  assert.equal(rec.passed,passed);
  assert.equal(rec.log.length,length);
  assert.equal(LA.read(state,'poruka.txt'),'Radionica je u petak.\n');
  ui.changeDepth(5);
  for(const line of commands.slice(length))ui.run(line);
  assert.equal(ui.read().n,5);
  assert.equal(LA.read(ui.read().state,'povrat.txt'),'Radionica je u petak.\n');
  ui.load('guest');
  ui.openLab('SIS06');
  assert.equal(ui.read().n,5);
  assert.equal(ui.read().rec.passed,passed);
 }
});

test('Dvanaest dvosata od prve naredbe do izvještaja, bez dvostrukog bodovanja',()=>{
 const {ui,LA,$}=build(), W=LA.Work;
 assert.equal(LA.workshops.length,12);
 ui.action('workshops');
 for(const l of LA.workshops){
  assert.match($('#main').innerHTML,new RegExp('open:'+l.id));
 }
 const answer=idx=>{ui.action('pick',idx);ui.action('workAnswer')};
 const wrong=q=>(q.answer+1)%q.options.length;
 for(const l of LA.workshops){
  assert.deepEqual(Array.from(l.phases,p=>p.minutes),[15,15,15,25,20]);
  assert.deepEqual(Array.from(l.phases,p=>p.tasks.length),[2,2,2,4,2]);
  ui.openLab(l.id);
  ui.action('phases');ui.action('close');
  assert.equal(W.score(ui.read().ws),0);
  ui.run('echo zabuna > zabuna.txt');ui.action('whint');ui.action('wsolution');
  assert.equal(ui.read().rec.helps[0],3);
  ui.action('undoWork');ui.action('confirm');
  assert.equal(ui.read().state.fs['/home/ucenik/zabuna.txt'],undefined);
  assert.equal(ui.read().rec.backtracks,1);
  for(let i=0;i<12;i++){
   if(i===2||i===6){
    const len=ui.read().rec.log.length;ui.run('pwd');
    assert.equal(ui.read().rec.log.length,len);
    answer(wrong(l.predict));
    if(i===2)assert.equal(W.score(ui.read().ws),10);
    if(i===6){
     assert.equal(W.gate(ui.read().ws),'compare');
     ui.action('evidence');assert.match($('#modal').innerHTML,/\$\? = /);ui.action('close');
     answer(l.predict.answer);assert.equal(W.score(ui.read().ws),40);
    }
   }
   if(l.phases[W.phase(i)].example?.length){
    const before=JSON.stringify(ui.read().state);ui.action('workDemo');ui.action('close');
    assert.equal(JSON.stringify(ui.read().state),before);
   }
   assert.equal(W.gate(ui.read().ws),'task');
   for(const cmd of W.problem(l,i).solution)ui.run(cmd);
   assert.equal(ui.read().n,i+1,l.id+' '+i);
   ui.load('guest');ui.openLab(l.id);assert.equal(ui.read().n,i+1,l.id+' obnova');
  }
  assert.equal(W.score(ui.read().ws),90);
  answer(wrong(l.finish));assert.equal(W.gate(ui.read().ws),'finish');
  answer(l.finish.answer);
  const {rec,ws}=ui.read();assert.equal(W.score(ws),100);
  const checked=LA.Submissions.evaluate(LA.Submissions.serialize(l.id,rec,'OS-2','0.3.0'),ui.simulate);assert.equal(checked.score,100);assert.equal(checked.z.trail.length,12);
  const count=rec.log.length;ui.run('echo ponavljanje');assert.equal(rec.log.length,count);
  assert.ok($('#line').disabled);
  ui.action('worksheet');$('#notes').value='<img src=x> moj zaključak';$('#notes').oninput();ui.action('close');
  const doc=ui.workUI.documentFor(ws,rec,'</h1><script>x','0.3.0');
  assert.doesNotMatch(doc,/<script|<img|<textarea|<button/);
  assert.match(doc,/moj zaključak/);assert.match(doc,/100 \/ 100/);
  assert.equal(doc.match(/<section>/g).length,12);
  ui.report();assert.match($('#modal').innerHTML,/12\/12/);ui.action('close');
  ui.action('workshops');
 }
 const saved=ui.validate(JSON.parse(JSON.stringify(ui.read().p)));
 assert.equal(Object.keys(saved.work).length,12);
 assert.equal(Object.keys(saved.levels).length,0);
 ui.openLab('W4');ui.action('reset');ui.action('confirm');assert.equal(ui.read().n,0);
 assert.equal(ui.read().rec.resets,1);
 ui.openLab('W3');assert.equal(W.score(ui.read().ws),100);
 ui.openLab('L01');assert.equal($('#line').disabled,false);
});
test('Uvoz odbija neispravan tijek, tuđu vježbu i nevaljanu bilješku',()=>{
 const {ui}=build();ui.openLab('W1');
 const copy=()=>JSON.parse(JSON.stringify(ui.read().p));
 const a=copy();a.work.W1.log=[{step:'finish',choice:0}];assert.throws(()=>ui.validate(a));
 const b=copy();b.work.W1.note='x'.repeat(1201);assert.throws(()=>ui.validate(b));
 const c=copy();c.work.W99=c.work.W1;assert.throws(()=>ui.validate(c));
 const d=copy();delete d.work;assert.equal(Object.keys(ui.validate(d).work).length,0);
});
test('Poveznica na dvosat ostaje aktivna nakon odabira profila, bez prijenosa tuđih podataka',()=>{
 const {ui,$,LA}=build();
 ui.openLab('W4');
 ui.run('sudo ss -ltnp');
 ui.action('worksheet');$('#notes').value='Rad gosta';$('#notes').oninput();ui.action('close');
 ui.action('profile');$('#username').value='Skupina 7';$('#userform').onsubmit({preventDefault(){}});
 assert.equal(ui.read().ws.lesson.id,'W4');assert.equal(ui.read().n,0);
 assert.equal(ui.read().rec.note,'');assert.equal(ui.read().p.name,'Skupina 7');
 ui.run('echo test > skolska.txt');
 ui.action('guest');assert.equal(ui.read().n,1);
 assert.equal(ui.read().rec.note,'Rad gosta');
 assert.ok(!ui.read().state.fs['/home/ucenik/skolska.txt']);
 assert.equal(LA.Work.score(ui.read().ws),5);
});

function upload(text,name='Rad_W7_XX.json'){
 return {name,size:Buffer.byteLength(text),text:async()=>text};
}
test('Predaja šalje samo jedan dvosat, provjerava nano i ponovno izračunava rezultat',()=>{
 const {ui,LA,$}=build(),S=LA.Submissions;
 ui.openLab('W4');ui.run('echo drugi-rad');
 ui.openLab('W7');ui.run('pwd');ui.run('nano proba.txt');
 $('#pad').value='Školski radio';ui.saveNano();$('#pad').value='Program';ui.saveNano();ui.action('close');
 const r=ui.read().rec;
 assert.throws(()=>S.serialize('W7',r,' Gost ','0.3.0'),/oznaku/);
 const source=S.serialize('W7',r,'  skupina  2 ','0.3.0');
 assert.doesNotMatch(source,/drugi-rad|levels|profile|work":|W4|score|Gost/);
 assert.equal(JSON.parse(source).student,'skupina 2');
 const fake=JSON.parse(source);
 fake.score=100;fake.record.score=100;fake.record.solved=12;
 const checked=S.evaluate(JSON.stringify(fake),ui.simulate);
 assert.equal(checked.score,5);assert.equal(checked.done,false);assert.equal(checked.z.i,1);
 fake.record.log[2][3]='root';
 assert.throws(()=>S.evaluate(JSON.stringify(fake),ui.simulate));
 fake.record.log.splice(1,1);
 assert.throws(()=>S.evaluate(JSON.stringify(fake),ui.simulate));
 assert.throws(()=>S.evaluate('{"format":"LA1"}',ui.simulate),/kopija profila/);
 assert.throws(()=>S.evaluate('{"format":"LA-RAD-1","workshop":"X"}',ui.simulate),/Nepoznata vježba/);
});
test('Nastavnički pregled radi bez promjene profila i skriva duplikate iz sažetka i CSV-a',async()=>{
 const {ui,LA,$}=build(),S=LA.Submissions;
 ui.openLab('W7');ui.run('pwd');
 const r=ui.read().rec, one=S.serialize('W7',r,'Razred 1','0.3.0');
 ui.run('cd Radio');ui.run('ls');r.note='Usporedba <img src=x>';
 const two=S.serialize('W7',r,'razred   1','0.3.0');
 const other=S.serialize('W7',r,'Razred 2','0.3.0');
 const local=JSON.stringify(ui.read().p);
 ui.action('teacher');
 await ui.teacher.read([upload(one),upload(one),upload(two),upload(other),upload('nečitljivo'),upload(local),upload('<img src=x>','<img src=x>.txt')]);
 const d=ui.teacher.overview();
 assert.equal(d.conflicts,1);assert.equal(d.visible.length,3);assert.equal(d.accepted.length,1);assert.equal(d.average,10);
 assert.match($('#main').innerHTML,/Neučitane datoteke · 3/);assert.match($('#main').innerHTML,/istovjetne kopije · 1/);
 assert.doesNotMatch($('#main').innerHTML,/<img|<script/);
 assert.doesNotMatch(S.csv(d.accepted),/Razred 1|razred 1|<img|Radio/);
 ui.action('inspect','1');assert.match($('#modal').innerHTML,/&lt;img/);ui.action('close');
 $('#chooseStatus').onchange({target:{value:'conflict'}});
 assert.equal(ui.teacher.overview().visible.length,2);
 ui.action('dismiss','0');ui.action('confirm');
 assert.equal(ui.teacher.overview().conflicts,0);assert.equal(ui.teacher.overview().accepted.length,2);
 assert.equal(JSON.stringify(ui.read().p),local);
 ui.action('workshops');assert.equal(ui.teacher.overview().visible.length,0);
 ui.openLab('W7');assert.equal(ui.read().n,2);
});
test('Ogledni razred, filtri i prekid čitanja pri odlasku iz pregleda',async()=>{
 const {ui,$}=build();
 ui.action('teacher');ui.action('sampleClass');
 const summary=ui.teacher.overview();
 assert.equal(summary.done,1);assert.equal(summary.accepted.length,3);
 assert.deepEqual(Array.from(summary.accepted,r=>r.score),[100,30,55]);
 assert.match($('#main').innerHTML,/Pregled po zadacima/);
 $('#chooseStatus').onchange({target:{value:'complete'}});
 assert.equal(ui.teacher.overview().average,100);
 ui.action('clearClass');assert.equal(ui.teacher.overview().accepted.length,0);
 let finish;
 const wait=new Promise(resolve=>finish=resolve);
 const request=ui.teacher.read([{name:'Rad.json',size:10,text:()=>wait}]);
 ui.action('home');finish('nije rad');await request;
 assert.match($('#main').innerHTML,/Putanje učenja/);
 assert.equal(ui.teacher.overview().visible.length,0);
});
test('CSV čuva hrvatske znakove, razdjelnike i doslovne oznake učenika',()=>{
 const {LA,ui}=build(),S=LA.Submissions;
 ui.openLab('W7');ui.run('pwd');
 const rows=['Željka "Č"; 1','=1+1','+1','-1','@SIS','007'].map(n=>S.evaluate(S.serialize('W7',ui.read().rec,n,'0.3.0'),ui.simulate));
 const csv=S.csv(rows);
 assert.equal(csv[0],'\uFEFF');
 assert.match(csv,/"Željka ""Č""; 1";/);
 assert.equal(csv.split('\r\n').length,8);
 for(const n of ["'=1+1","'+1","'-1","'@SIS","'007"])assert.ok(csv.includes('"'+n+'";'));
});
test('Filtri prikazuju šest vježbi po predmetu i odvajaju nedovršene radove',()=>{
 const {ui,$}=build();
 ui.action('workshops');const count=()=>($('#main').innerHTML.match(/data-a="open:W/g)||[]).length;
 assert.equal(count(),12);
 ui.action('filterLab','OS');assert.equal(count(),6);assert.match($('#main').innerHTML,/open:W7/);
 ui.action('filterLab','SIS');assert.equal(count(),6);assert.doesNotMatch($('#main').innerHTML,/open:W7/);
 ui.openLab('W10');ui.run('pwd');ui.action('workshops');ui.action('filterLab','current');
 assert.equal(count(),1);assert.match($('#main').innerHTML,/open:W10/);
});
