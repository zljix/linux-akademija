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
  if(i===modules.length-1)source=source.replace(/\}\)\(\);\s*$/, 'globalThis.ui={openLab,action,run,changeDepth,saveNano,load,validate,report,read:()=>({p,state,n,rec})};})();');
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
