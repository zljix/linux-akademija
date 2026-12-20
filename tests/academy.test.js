// End-to-end regressions for the generated document with a minimal in-memory view.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const modules=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
function build(storage=new Map(),hash=''){
 const els={};
 function $(k){return els[k]??={value:'',innerHTML:'',focus(){},scrollTop:0,showModal(){this.open=true},close(){this.open=false},setAttribute(){}}}
 const downloads=[];
 const doc={querySelector:$,addEventListener(){},body:{append(){}},createElement(){return {click(){downloads.push({name:this.download,blob:this.href})},remove(){}}}};
 const location={hash,href:'https://zljix.github.io/linux-akademija/'+hash};
 const history={replaceState(_,title,url){location.href=url;location.hash=new URL(url).hash}};
 const box=vm.createContext({document:doc,window:{innerWidth:1000,location,history},Blob,URL:{createObjectURL:blob=>blob},TextEncoder,TextDecoder,structuredClone,console,
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},scrollTo(){},clearTimeout(){},setTimeout(){}});
 modules.forEach((source,i)=>{
  if(i===modules.length-1)source=source.replace(/\}\)\(\);\s*$/, 'globalThis.ui={openLab,action,run,changeDepth,saveNano,load,validate,report,workUI,teacher,simulate,selectionChanged,examUI,inspector,read:()=>({p,state,n,rec,ws,active,id,audit})};})();');
  vm.runInContext(source,box);
 });
 return {...box,$,downloads};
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

test('Osamnaest dvosata od prve naredbe do izvještaja, bez dvostrukog bodovanja',()=>{
 const {ui,LA,$}=build(), W=LA.Work;
 assert.equal(LA.workshops.length,18);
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
 assert.equal(Object.keys(saved.work).length,18);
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
test('Vježbe i Moj rad prate redoslijed od OS1 do SIS9, neovisno o redoslijedu otvaranja',()=>{
 const {ui,$,LA}=build(new Map(),'#vjezbe');
 const codes=['OS','SIS'].flatMap(subject=>Array.from({length:9},(_,i)=>subject+(i+1)));
 const cards=()=>Array.from($('#main').innerHTML.matchAll(/<b>((?:OS|SIS)\d+)<\/b>/g),m=>m[1]);
 assert.deepEqual(cards(),codes);
 assert.match($('#main').innerHTML,/3\. razred · Operacijski sustavi[\s\S]*4\. razred · Sigurnost informacijskih sustava/);
 assert.deepEqual(Array.from(LA.workshops,l=>l.subject),codes.map(c=>c.replace(/\d+$/,'')));
 const rows=['W12','W1','W9','W7'].map(id=>{
  ui.openLab(id);ui.run('pwd');
  return LA.Submissions.evaluate(LA.Submissions.serialize(id,ui.read().rec,'U1','0.5.0'),ui.simulate);
 });
 ui.action('workshops');ui.action('filterLab','current');
 assert.deepEqual(cards(),['OS1','OS6','SIS1','SIS9']);
 const csv=LA.Submissions.csv(LA.Submissions.overview(rows).accepted);
 assert.deepEqual(Array.from(csv.matchAll(/"((?:OS|SIS)\d+)";/g),m=>m[1]),cards());
 ui.report();
 assert.deepEqual(Array.from($('#modal').innerHTML.matchAll(/<span>((?:OS|SIS)\d+) · /g),m=>m[1]),codes);
});
test('Stare i nove poveznice učitavaju isti dvosat i isti rad, odvojeno od razina i provjera',()=>{
 const ids=[7,11,13,8,5,1,2,15,14,9,16,3,6,17,10,4,18,12];
 const storage=new Map();
 for(const [i,num] of ids.entries()){
  const id='W'+num,code=(i<9?'OS':'SIS')+(i%9+1);
  const old=build(storage,'#'+id);
  assert.equal(old.ui.read().id,id);assert.equal(old.window.location.hash,'#'+code);
  old.ui.run('pwd');
  const current=build(storage,'#'+code);
  assert.equal(current.ui.read().id,id);
  assert.equal(current.ui.read().rec.log.length,1);
  assert.ok(current.document.title.startsWith(code+' · '));
  assert.equal(Object.keys(current.ui.read().p.work).length,i+1);
  assert.equal(Object.keys(current.ui.read().p.levels).length,0);
 }
 const {ui}=build(storage,'#OS1A');
 assert.equal(ui.read().id,'OS1A');
 ui.openLab('OS01');assert.equal(ui.read().id,'OS01');assert.equal(ui.read().rec.log.length,0);
});
test('Filtri prikazuju devet vježbi po predmetu i odvajaju nedovršene radove',()=>{
 const {ui,$}=build();
 ui.action('workshops');const count=()=>($('#main').innerHTML.match(/data-a="open:W/g)||[]).length;
 assert.equal(count(),18);
 ui.action('filterLab','OS');assert.equal(count(),9);assert.match($('#main').innerHTML,/open:W7/);
 ui.action('filterLab','SIS');assert.equal(count(),9);assert.doesNotMatch($('#main').innerHTML,/open:W7/);
 ui.openLab('W10');ui.run('pwd');ui.action('workshops');ui.action('filterLab','current');
 assert.equal(count(),1);assert.match($('#main').innerHTML,/open:W10/);
});

const answerPaper=(ui,i,v)=>ui.selectionChanged({target:{dataset:{question:String(i)},value:String(v)}});
function finishPaper(ui,l,answers=l.questions.map(q=>q.answer)){
 ui.action('paperQuestions');
 answers.forEach((v,i)=>answerPaper(ui,i,v));
 ui.action('lockExam');ui.action('confirm');
}
test('Osam inačica od pripreme do predaje, zaključavanje, preporuke i povrat iz kopije',()=>{
 const {ui,LA,$}=build(),S=LA.Submissions,E=LA.Exam;
 assert.equal(LA.assessments.length,8);
 ui.action('exams');
 assert.equal(($('#main').innerHTML.match(/data-a="shareExam:/g)||[]).length,8);
 for(const g of E.groups){
  ui.action('prepareExam',g.id);
  for(const key of g.prep)assert.ok($('#modal').innerHTML.includes('study:'+key));
  ui.action('close');
  const a=E.find(g.id+'A'),b=E.find(g.id+'B');
  assert.equal(a.tasks.length,8);assert.equal(b.tasks.length,8);
  assert.deepEqual(a.tasks.map(t=>t.skill),b.tasks.map(t=>t.skill));
  for(const l of [a,b]){
   assert.equal(l.questions.length,2);
   for(const e of [...l.tasks,...l.questions])assert.ok(g.prep.includes(e.review),e.review);
   ui.action('shareExam',l.id);assert.ok($('#modal').innerHTML.includes('/#'+l.id));ui.action('close');
   ui.openLab(l.id);
   assert.equal(($('#guide').innerHTML.match(/data-mark=/g)||[]).length,8);
   assert.throws(()=>S.serialize(l.id,ui.read().rec,'U1','0.4.0'));
   for(let i=0;i<8;i++)ui.selectionChanged({target:{dataset:{mark:i},checked:true}});
   ui.action('paperQuestions');assert.match($('#modal').innerHTML,/id="lockExam" disabled/);
   answerPaper(ui,0,l.questions[0].answer);
   assert.ok($('#lockExam').disabled);
   $('#notes').value='<img src=x> moj osvrt';$('#notes').oninput();ui.action('close');
   ui.load('guest');ui.openLab(l.id);
   assert.equal(ui.read().rec.marks.filter(Boolean).length,8);
   assert.equal(ui.read().rec.examAnswers[0],l.questions[0].answer);
   assert.equal(ui.read().rec.examAnswers[1],null);
   assert.match(ui.read().rec.note,/moj osvrt/);
   ui.action('paperQuestions');answerPaper(ui,1,l.questions[1].answer);
   assert.equal($('#lockExam').disabled,false);
   ui.action('lockExam');ui.action('close');
   assert.equal(ui.read().rec.result,undefined);
   for(const t of l.tasks)for(const cmd of t.solution)ui.run(cmd);
   ui.action('paperQuestions');ui.action('lockExam');ui.action('confirm');
   const {rec}=ui.read();
   assert.equal(rec.result.score,100,l.id);assert.equal(rec.result.practical,80);
   assert.equal(rec.attempt,1);assert.equal(rec.max,0);
   const length=rec.log.length;ui.run('pwd');assert.equal(rec.log.length,length);
   assert.equal($('#line').disabled,true);
   ui.action('worksheet');assert.match($('#modal').innerHTML,/&lt;img/);ui.action('close');
   const json=S.serialize(l.id,rec,' Grupa   Ž ','0.4.0');
   const pkg=JSON.parse(json);
   assert.deepEqual(Object.keys(pkg.record).sort(),['attempt','examAnswers','log','note','resets']);
   assert.equal(pkg.student,'Grupa Ž');
   const row=S.evaluate(json,ui.simulate);assert.equal(row.score,100);
   const html=ui.examUI.documentFor(row.z,row.rec,'<X>','0.4.0');
   assert.match(html,/&lt;X&gt;/);assert.doesNotMatch(html,/<script|<img|<button|<input/);
   ui.load('guest');ui.openLab(l.id);assert.equal(ui.read().rec.result.score,100);
   ui.action('reset');ui.action('confirm');
   assert.equal($('#line').disabled,false);assert.equal(ui.read().rec.marks.filter(Boolean).length,0);
   assert.equal(ui.read().rec.note,'');
   finishPaper(ui,l,l.questions.map(q=>(q.answer+1)%3));
   assert.equal(ui.read().rec.result.score,0);assert.equal(ui.read().rec.attempt,2);
   assert.equal(ui.read().p.exams[l.id].best,100);assert.match($('#guide').innerHTML,/Preporuke za ponavljanje/);
  }
 }
 const profile=ui.validate(JSON.parse(JSON.stringify(ui.read().p)));
 assert.equal(Object.keys(profile.exams).length,8);
});
test('Provjera se vrednuje po stanju, svaki kriterij zasebno. Ne prihvaćaju se podmetnuti bodovi, strani zapisi i nevaljan nano',()=>{
 const {ui,LA,$}=build(),l=LA.Exam.find('OS1A'),S=LA.Submissions;
 ui.openLab(l.id);
 ui.run('clear');ui.run('man -k dozvole');ui.run('xyz');
 ui.run('nano proba.txt');$('#pad').value='Dva retka\nu datoteci';ui.saveNano();ui.action('close');
 for(const i of [7,5])for(const cmd of l.tasks[i].solution)ui.run(cmd);
 finishPaper(ui,l,[l.questions[0].answer,(l.questions[1].answer+1)%3]);
 const {rec}=ui.read();assert.equal(rec.result.score,30);
 const pkg=JSON.parse(S.serialize(l.id,rec,'U1','0.4.0'));
 pkg.record.result={score:100};pkg.score=100;pkg.record.marks=Array(8).fill(true);
 const read=()=>S.evaluate(JSON.stringify(pkg),ui.simulate);
 assert.equal(read().score,30);assert.equal(read().z.i,2);
 assert.match(read().z.trail.find(e=>e.edited).out,/Dva retka\nu datoteci/);
 pkg.record.log=pkg.record.log.filter(e=>e[0]!=='nano proba.txt');
 assert.throws(read);
 pkg.record.log=[];assert.equal(read().score,10);
 pkg.record.examAnswers=[null,2];assert.throws(read);
 pkg.record.examAnswers=[30,1];assert.throws(read);
 pkg.record.examAnswers=rec.examAnswers;pkg.record.attempt=-1;assert.throws(read);
 pkg.record.attempt=1;pkg.exam='W3';assert.throws(read);
 const bad=JSON.parse(JSON.stringify(ui.read().p));
 bad.levels.OS1A.examAnswers=[0];assert.throws(()=>ui.validate(bad));
});
test('Predaje A i B, duplikati, razredna analiza i CSV s dvosatom te provjerom',async()=>{
 const {ui,LA,$,downloads}=build(),S=LA.Submissions;
 const exam=(id,person,full)=>{
  const l=LA.Exam.find(id);
  ui.openLab(id);
  if(!ui.read().rec.result){
   if(full)for(const t of l.tasks)for(const cmd of t.solution)ui.run(cmd);
   finishPaper(ui,l);
  }
  return S.serialize(id,ui.read().rec,person,'0.4.0');
 };
 const a=exam('OS1A','U1',true),b=exam('OS1B','u1',false),c=exam('OS1B','U2',false);
 ui.openLab('W7');ui.run('pwd');const lab=S.serialize('W7',ui.read().rec,'U2','0.3.0');
 ui.action('teacher');
 await ui.teacher.read([a,b,c,a,lab].map((s,i)=>upload(s,i+'.json')));
 let d=ui.teacher.overview();assert.equal(d.conflicts,1);assert.equal(d.visible.length,4);assert.equal(d.accepted.length,2);
 const filter=value=>$('#chooseLab').onchange({target:{value}});
 filter('OS1A');assert.equal(ui.teacher.overview().accepted.length,0);
 filter('OS1');assert.equal(ui.teacher.overview().average,20);
 ui.action('inspect','0');assert.match($('#modal').innerHTML,/Zapis terminala/);ui.action('close');
 ui.action('dismiss','1');ui.action('confirm');
 d=ui.teacher.overview();assert.equal(d.conflicts,0);assert.equal(d.average,60);
 assert.match($('#main').innerHTML,/Pregled po zadacima/);assert.match($('#main').innerHTML,/<th>A<\/th><th>B<\/th>/);
 filter('');const csv=S.csv(ui.teacher.overview().accepted);
 const table=csv.trim().split('\r\n').map(l=>l.split(';'));
 assert.equal(table.length,4);assert.ok(table.every(r=>r.length===39));assert.match(csv,/OS1A/);assert.match(csv,/OS1B/);assert.match(csv,/"OS";"OS1";/);assert.doesNotMatch(csv,/"W7"/);
 filter('W7');assert.equal(ui.teacher.overview().accepted.length,1);
 assert.match($('#main').innerHTML,/Vježba OS1 · Koja najava ide u eter/);
 assert.equal(ui.teacher.overview().accepted[0].id,'W7');
 ui.action('classCsv');assert.equal(downloads.at(-1).name,'Linux_Akademija_Vjezba_OS1.csv');
});
test('Nove predaje kratkih izazova imaju zapis. Starije zadržavaju bodove i traže novi pokušaj za izvoz.',()=>{
 const {LA,ui,$}=build();
 for(const l of LA.challenges){
  ui.openLab(l.id);
  for(const t of l.tasks)for(const cmd of t.solution)ui.run(cmd);
  ui.action('submitExam');ui.action('pick',l.quiz.answer);ui.action('grade');
  const r=ui.read().rec;
  const row=LA.Submissions.evaluate(LA.Submissions.serialize(l.id,r,'U1','0.4.0'),ui.simulate);
  assert.equal(row.score,100);assert.equal(row.z.practical,90);
  assert.equal(LA.Submissions.overview([row],'','noNote').visible.length,0);
  ui.action('worksheet');assert.match($('#modal').innerHTML,/90 \/ 90/);ui.action('close');
  delete r.examAnswers;delete r.attempt;delete r.note;delete r.marks;
  r.result={score:100,tests:Array(5).fill(true),quiz:true};
  const old=ui.validate(JSON.parse(JSON.stringify(ui.read().p)));
  assert.equal(old.levels[l.id].result.score,100);
  ui.openLab(l.id);assert.match($('#guide').innerHTML,/starije verzije/);
  assert.throws(()=>LA.Submissions.serialize(l.id,ui.read().rec,'U1','0.4.0'));
 }
});
test('Dvije kartice u istom profilu sačuvaju oba rada u odvojenim kopijama',()=>{
 const storage=new Map(),a=build(storage).ui,b=build(storage).ui;
 a.openLab('OS1A');a.run('pwd');
 b.openLab('SIS2B');b.run('ls');
 assert.equal(a.read().p.name,'Gost');assert.equal(b.read().p.name,'Gost (kopija 2)');
 const read=key=>JSON.parse(storage.get('linux-akademija.v1.'+key));
 assert.equal(read('guest').levels.OS1A.log[0][0],'pwd');
 assert.equal(read(b.read().active).levels.SIS2B.log[0][0],'ls');
 const c=build(storage).ui;c.load(b.read().active);c.openLab('SIS2B');assert.equal(c.read().rec.log.length,1);
});

test('Primjer provjere A i B ima zasebne zadatke i ne otkriva rješenja stvarnih provjera',()=>{
 const {ui,LA,$}=build();
 ui.action('teacher');ui.action('sampleTest');
 const d=ui.teacher.overview();
 assert.equal(d.done,4);assert.deepEqual(Array.from(d.accepted,r=>r.score),[60,90,100,70]);
 for(const r of d.accepted)assert.equal(LA.Exam.find(r.id),undefined);
 assert.match($('#main').innerHTML,/Priprema poziva/);
 $('#chooseLab').onchange({target:{value:'DEMOB'}});
 assert.equal(ui.teacher.overview().visible.length,2);
 ui.action('inspect','2');assert.match($('#modal').innerHTML,/Ogledna provjera/);
 ui.action('close');ui.action('clearClass');assert.equal(ui.teacher.overview().visible.length,0);
});
test('JSON za predaju i zaseban HTML koriste školsku oznaku iz polja. Profil ostaje nepromijenjen.',async()=>{
 const {ui,LA,$,downloads}=build();
 for(const id of ['W7','OS1A']){
  ui.openLab(id);ui.run('pwd');
  if(id==='OS1A')finishPaper(ui,LA.Exam.find(id));
  ui.action('worksheet');$('#studentMark').value=' 3A  07 ';
  ui.action('saveForClass');ui.action('saveSheet');ui.action('close');
  const [json,html]=downloads.splice(0,2);
  const label=id==='W7'?'OS1':id;
  assert.equal(json.name,'Rad_'+label+'_3A_07.json');
  assert.equal(html.name,'Linux_Akademija_'+label+'_3A_07.html');
  if(id==='W7'){
   assert.equal(JSON.parse(await json.blob.text()).workshop,'W7');
   assert.match(await html.blob.text(),/OS1 · Terminal/);
  }
  assert.equal(LA.Submissions.evaluate(await json.blob.text(),ui.simulate).student,'3A 07');
  assert.match(await html.blob.text(),/3A 07/);
  assert.equal(ui.read().p.name,'Gost');
 }
 ui.action('export');
 const profile=ui.validate(JSON.parse(await downloads[0].blob.text()));
 assert.equal(profile.levels.OS1A.result.score,20);assert.equal(profile.work.W7.log.length,1);
});
test('Promjena profila uz izravnu poveznicu zadržava inačicu i izolira zadatke i odgovore',()=>{
 const {ui,$}=build();
 ui.openLab('SIS2A');ui.run('pwd');ui.action('paperQuestions');answerPaper(ui,0,2);ui.action('close');
 ui.action('profile');$('#username').value='4F-04';$('#userform').onsubmit({preventDefault(){}});
 assert.equal(ui.read().id,'SIS2A');assert.equal(ui.read().rec.examAnswers[0],null);
 assert.equal(ui.read().rec.log.length,0);
 ui.action('guest');assert.equal(ui.read().rec.examAnswers[0],2);assert.equal(ui.read().rec.log.length,1);
});
test('Promjene · zadržava zadnjih 25 radnji nakon obnove i razdvaja prostore, čak i uz clear',()=>{
 const {ui,$}=build();
 ui.openLab('free');ui.action('changes');assert.match($('#modal').innerHTML,/Nakon prve naredbe/);ui.action('close');
 for(let i=0;i<27;i++)ui.run('echo '+i);
 ui.run('clear');ui.run('cat pozdrav.txt | wc -l > broj.txt');
 const before=ui.read().audit;
 assert.equal(before.length,25);assert.equal(before[0].line,'echo 4');
 assert.equal(before.at(-1).flow.length,2);
 assert.equal(before.at(-1).count,1);
 ui.action('changes');assert.match($('#changeDetails').innerHTML,/Izlaz postaje ulaz/);
 ui.action('showChange',23);assert.match($('#changeDetails').innerHTML,/očišćen/);
 $('#historyChoice').onchange({target:{value:'0'}});assert.match($('#changeDetails').innerHTML,/echo 4/);
 ui.action('close');ui.load('guest');ui.openLab('free');
 assert.deepEqual(ui.read().audit,before);
 ui.openLab('W13');assert.equal(ui.read().audit.length,0);
 ui.run('nano poruka.txt');$('#pad').value='Proba';ui.saveNano();ui.action('close');
 assert.ok(ui.read().audit.at(-1).saved);
 const last=ui.read().audit;ui.openLab('W13');assert.deepEqual(ui.read().audit,last);
 ui.action('undoWork');ui.action('confirm');assert.equal(ui.read().audit.length,0);
 ui.openLab('free');assert.equal(ui.read().audit.length,25);
 ui.action('reset');ui.action('confirm');assert.equal(ui.read().audit.length,0);
});
test('Priručnik i pregled promjena ne diraju profile, predaje, bodove ni nacrt naredbe',()=>{
 const {ui,LA,$}=build();
 for(const id of ['W14','OS1A','L03','free']){
  ui.openLab(id);ui.run('pwd');$('#line').value='još pišem';
  const before=JSON.stringify(ui.read());
  ui.action('help');assert.match($('#manualCount').textContent,/75/);
  $('#manualQuery').value='dozvole';$('#manualQuery').oninput();
  assert.match($('#manualList').innerHTML,/manualPick:chmod/);
  ui.action('manualPick','chmod');ui.action('manualDemo');
  assert.match($('#manualOutput').innerHTML,/640/);
  $('#manualTopic').value='Diskovi i arhive';$('#manualTopic').onchange();
  assert.doesNotMatch($('#manualList').innerHTML,/manualPick:chmod/);
  $('#manualQuery').value='';$('#manualQuery').oninput();
  ui.action('manualPick','umount');ui.action('manualDemo');assert.match($('#manualOutput').innerHTML,/Točka montiranja/);
  ui.action('close');ui.action('changes');ui.action('close');
  assert.equal($('#line').value,'još pišem');
  assert.equal(JSON.stringify(ui.read()),before);
 }
 assert.equal(LA.Handbook.search('').length,75);
});
test('Međuispisi i pogreške u pregledu su običan tekst, bez HTML oznaka iz unosa',()=>{
 const {ui,LA,$}=build();ui.openLab('W17');
 ui.run("echo '<img src=x>' | wc -l > '<b>rezultat</b>'.txt");
 ui.action('changes');assert.doesNotMatch($('#changeDetails').innerHTML,/<img|<b>rezultat/);ui.action('close');
 ui.run("echo '<img src=x>' | wc -l > broj.txt");
 ui.action('changes');assert.match($('#changeDetails').innerHTML,/&lt;img/);assert.doesNotMatch($('#changeDetails').innerHTML,/<img/);ui.action('close');
 ui.run('nemaNaredbe');ui.action('changes');assert.match($('#changeDetails').innerHTML,/command not found/);ui.action('close');
 const json=LA.Submissions.serialize('W17',ui.read().rec,'Proba','0.5.0');
 assert.doesNotMatch(json,/"flow"|"audit"|"rows"|"description"/);
 assert.equal(LA.Submissions.evaluate(json,ui.simulate).score,0);
});
test('Mrežni prikaz prati promjenu /etc/hosts i poštuje zabranu čitanja',()=>{
 const {ui,$}=build();
 ui.openLab('W14');ui.run('getent hosts izlaz');
 assert.match($('#explorer').innerHTML,/izlaz/);
 ui.run('sudo nano /etc/hosts');$('#pad').value='192.168.56.1 ispitna\n';ui.saveNano();ui.action('close');
 ui.action('view','network');assert.match($('#explorer').innerHTML,/ispitna/);
 ui.run('sudo chmod 600 /etc/hosts');ui.action('view','network');
 assert.doesNotMatch($('#explorer').innerHTML,/ispitna/);
});
