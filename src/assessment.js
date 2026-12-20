/* Samostalne provjere. Boduje se stanje koje postoji pri zaključavanju. */
(() => {
 'use strict';
 const A=globalThis.LA;
 A.assessments=[];
 const groups=[
  {id:'OS1',subject:'OS',title:'Datoteke i obrada teksta',prep:['L02','L03','L04','L05','L06','L07','L08'],intro:'Pripremi radnu mapu, izdvoji tražene zapise i sastavi popis prema zadanim pravilima.'},
  {id:'OS2',subject:'OS',title:'Administracija sustava',prep:['OS02','OS03','OS04','OS05','OS06','OS07','OS11','OS12'],intro:'Pripremi računalo za rad, rasporedi resurse i provjeri je li sustav spreman za uporabu.'},
  {id:'SIS1',subject:'SIS',title:'Računi i pristup podacima',prep:['OS08','OS09','OS10','SIS02','SIS03','SIS04','SIS08','SIS09'],intro:'Dodijeli članovima tima samo pristup koji trebaju i provjeri ostaju li povjerljive datoteke zaštićene.'},
  {id:'SIS2',subject:'SIS',title:'Dnevnici i zaštita servisa',prep:['OS05','SIS05','SIS10','SIS11','SIS12','SIS13'],intro:'Istraži što piše u dnevniku, sačuvaj dokaze i provjeri koje usluge treba omogućiti na školskom poslužitelju.'}
 ];
 const short=A.challenges.map((l,i)=>({...l,short:true,set:l.id,variant:'',subject:['Osnove','OS','SIS'][i],questions:[l.quiz]}));
 const find=id=>A.assessments.find(l=>l.id===id)||short.find(l=>l.id===id);
 const points=l=>l.short?18:10;
 const validChoice=(q,v)=>Number.isInteger(v)&&v>=0&&v<q.options.length;
 const answered=(l,answers)=>Array.isArray(answers)&&answers.length===l.questions.length&&l.questions.every((q,i)=>validChoice(q,answers[i]));
 const grade=(l,s,answers)=>{
  if(!answered(l,answers))throw Error('Odgovori na sva pitanja prije završetka.');
  const tests=l.tasks.map(t=>{try{return Boolean(t.check(s))}catch{return false}});
  const mc=l.questions.map((q,i)=>q.answer===answers[i]);
  const practical=tests.filter(Boolean).length*points(l),theory=10*mc.filter(Boolean).length;
  return {tests,mc,quiz:mc.every(Boolean),practical,theory,score:practical+theory};
 };
 function read(l,r){
  const valid=Array.isArray(r?.log)&&r.log.length<=450&&r.log.every(e=>Array.isArray(e)&&
   typeof e[0]==='string'&&e[0].trim()&&e[0].length<=2048&&Number.isInteger(e[1])&&e[1]>=3&&e[1]<=5&&
   (e.length===2||e.length===5&&e.slice(2).every(t=>typeof t==='string'&&t.length<=65536)&&e[0]==='nano '+e[2]))&&
   typeof r.note==='string'&&r.note.length<=1200&&Number.isInteger(r.resets)&&r.resets>=0&&r.resets<=1000000&&
   answered(l,r.examAnswers)&&Number.isInteger(r.attempt)&&r.attempt>0&&r.attempt<=1000000;
  if(!valid)throw Error('Provjeri zapis provjere i odgovore.');
  return {log:r.log,examAnswers:r.examAnswers.slice(),note:r.note,attempt:r.attempt,resets:r.resets};
 }
 function replay(l,rec,simulate){
  const s=A.create();l.setup?.(s);
  const trail=[];
  let editor,capacity=60000;
  for(const e of rec.log){
   if(e.length===5&&(editor?.path!==e[2]||editor?.user!==e[3]))throw Error('Spremanje bez odgovarajućeg uređivača.');
   const r=simulate(s,e);
   if(e.length===2)editor=r.editor;
   const edited=e.length===5;
   const content=edited?r.out+'Spremljeni tekst\n'+e[4]:r.out;
   const size=Math.min(edited?4096:800,capacity);
   const part=content.slice(0,size);
   capacity-=part.length;
   trail.push({cmd:e[0],user:r.user||s.user,code:r.code,out:part.trimEnd()+(part.length<content.length?' …':''),edited});
  }
  const result=grade(l,s,rec.examAnswers);
  return {lesson:l,trail,...result,i:result.tests.filter(Boolean).length};
 }
 const needs=(l,result)=>[...new Set([
  ...l.tasks.filter((_,i)=>!result.tests[i]).map(t=>t.review),
  ...l.questions.filter((_,i)=>!result.mc[i]).map(q=>q.review)
 ].filter(Boolean))];
 A.Exam={groups,short,find,points,grade,read,replay,needs,answered,validChoice};
})();
