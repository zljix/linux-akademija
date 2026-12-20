/* Dvosati. Napredak i dokazi izračunavaju se ponovnim izvođenjem zapisa. */
(() => {
 'use strict';
 const A=globalThis.LA;
 A.workshops=[];
 // Keep the W identifiers stable for saved sessions, submissions and old links.
 // Assign a number within each course before any view filters the list.
 const courses=[
  {subject:'OS',title:'3. razred · Operacijski sustavi',ids:['W7','W11','W13','W8','W5','W1','W2','W15','W14']},
  {subject:'SIS',title:'4. razred · Sigurnost informacijskih sustava',ids:['W9','W16','W3','W6','W17','W10','W4','W18','W12']}
 ];
 const codes=new Map(courses.flatMap(c=>c.ids.map((id,i)=>[id,c.subject+(i+1)])));
 const code=id=>codes.get(id)??id;
 const compare=(a,b)=>code(a.id).localeCompare(code(b.id),'hr',{numeric:true});
 const record=()=>({log:[],helps:[],note:'',resets:0,backtracks:0});
 const problem=(l,i)=>l.phases.flatMap(p=>p.tasks)[i];
 const phase=i=>i<2?0:i<4?1:i<6?2:i<10?3:4;
 const start=(l,s)=>({
  lesson:l,i:0,trail:[],checkpoint:0,snapshots:[structuredClone(s)],
  pred:null,compare:[],finish:[],attempts:Array(12).fill(0),final:[false,false]
 });
 const valid=(fn,...args)=>{try{return fn(...args)===true}catch{return false}};
 function gate(z){
  if(z.i===2&&z.pred===null)return 'prediction';
  if(z.i===6&&z.compare.at(-1)!==z.lesson.predict.answer)return 'compare';
  if(z.i===12){
   if(!z.final.every(Boolean))return 'repair';
   return z.finish.at(-1)===z.lesson.finish.answer?'complete':'finish';
  }
  return 'task';
 }
 function score(z){
  return z.i*5+10*Number(z.compare.at(-1)===z.lesson.predict.answer)
   +z.final.filter(Boolean).length*10+10*Number(gate(z)==='complete');
 }
 function quiz(z,event,place){
  const step=gate(z);
  if(!['prediction','compare','finish'].includes(step)||step!==event.step)throw Error('Redoslijed odgovora ne odgovara radnjama.');
  const q=step==='finish'?z.lesson.finish:z.lesson.predict;
  if(!Number.isInteger(event.choice)||!q.options[event.choice])throw Error('Odgovor nije prepoznat.');
  if(step==='prediction')z.pred=event.choice;
  else z[step].push(event.choice);
  z.checkpoint=place;
  return step==='prediction'||q.answer===event.choice;
 }
 function step(z,s,r,place){
  const mode=gate(z);
  if(!['task','repair','finish'].includes(mode))throw Error('Najprije odgovori na pitanje.');
  if(r.editor)return false;
  const i=z.i;
  if(i<12){
   z.attempts[i]++;
   if(valid(problem(z.lesson,i).check,s,r)){
    z.trail.push({line:r.line,code:r.code,user:r.user,out:r.out.slice(0,1400)+(r.out.length>1400?'…':''),place});
    z.i++;z.checkpoint=place;
    if(phase(i)!==phase(z.i))z.snapshots[phase(z.i)]=structuredClone(s);
   }
  }
  if(z.i===12)z.final=z.lesson.verify.map(v=>valid(v.check,s));
  return z.i!==i;
 }
 function replay(l,rec,simulate,visit){
  const s=A.create();l.setup?.(s);
  const z=start(l,s);
  for(const [j,e] of rec.log.entries()){
   if(!Array.isArray(e)){quiz(z,e,j+1);continue}
   const post=visit?.(s,e), r=simulate(s,e);
   post?.(r);
   step(z,s,r,j+1);
  }
  return {z,s};
 }
 function validate(rec,assert){
  const list=a=>Array.isArray(a)&&a.length<=12&&a.every(k=>k===null||Number.isInteger(k)&&k>=0&&k<=3);
  assert(rec&&list(rec.helps)&&typeof rec.note==='string'&&rec.note.length<=1200);
  assert([rec.resets,rec.backtracks].every(v=>Number.isSafeInteger(v)&&v>=0));
  assert(Array.isArray(rec.log)&&rec.log.length<=550);
  for(const e of rec.log){
   if(Array.isArray(e)){
    assert(typeof e[0]==='string'&&e[0].length<=2048&&e[1]===12);
    assert(e.length===2||e.length===5&&e.slice(2).every(t=>typeof t==='string'&&t.length<=65536)&&e[0]==='nano '+e[2]);
   }else assert(e&&['prediction','compare','finish'].includes(e.step)&&Number.isInteger(e.choice)&&e.choice>=0&&e.choice<3);
  }
 }
 A.Work={courses,code,compare,record,problem,phase,start,gate,score,quiz,step,replay,validate};
})();

