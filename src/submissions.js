/* One-workshop submissions. A teacher opens an isolated replay, never a profile.
 * The record is evidence for review, not proof of identity. */
(() => {
 'use strict';
 const A=globalThis.LA, W=A.Work, FORMAT='LA-RAD-1', maxSize=5000000;
 const nameKey=s=>s.trim().replace(/\s+/g,' ').normalize('NFC').toLocaleLowerCase('hr');
 const ensure=(ok,msg='Neispravan zapis vježbe.')=>{if(!ok)throw Error(msg)};
 const cleanName=s=>{
  ensure(typeof s==='string'&&s.trim()&&s.length<=54&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s),'Provjeri oznaku učenika (1–54 znaka).');
  ensure(nameKey(s)!=='gost','Umjesto oznake Gost upiši svoju školsku oznaku.');
  return s.trim().replace(/\s+/g,' ').normalize('NFC');
 };
 const item=id=>A.workshops.find(l=>l.id===id);
 function payload(id,rec,student,version){
  ensure(item(id),'Nepoznata vježba. Provjeri verziju simulatora.');
  W.validate(rec,ensure);
  ensure(typeof version==='string'&&/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(version),'Nepoznata verzija zapisa.');
  const {log,helps,note,resets,backtracks}=rec;
  ensure(log.length>0,'Prvo izvedi barem jednu naredbu u vježbi.');
  const record={log:log.map((e,i)=>{
   if(Array.isArray(e)){
    ensure(i<500&&e[0].trim()&&!e[0].includes('\0'));
    return e.slice();
   }
   return {step:e.step,choice:e.choice};
  }),helps:Array.from(helps,v=>v||0),note,resets,backtracks};
  return {format:FORMAT,version,student:cleanName(student),workshop:id,record};
 }
 function serialize(id,rec,name,version){
  const text=JSON.stringify(payload(id,rec,name,version));
  ensure(A.size(text)<=maxSize,'Rad je veći od 5 MB. Preuzmi izvještaj u HTML-u.');
  return text;
 }
 function evaluate(text,simulate){
  ensure(typeof text==='string'&&A.size(text)<=maxSize,'Datoteka je veća od 5 MB.');
  let obj;
  try{obj=JSON.parse(text.replace(/^\uFEFF/,''))}catch{throw Error('Nije čitljiva JSON datoteka.')}
  ensure(obj?.format!=='LA1','To je kopija profila. Učenik treba odabrati Izvještaj → Preuzmi rad za nastavnika.');
  ensure(obj?.format===FORMAT,'Očekujem rad iz izbornika Izvještaj (.json).');
  const data=payload(obj.workshop,obj.record,obj.student,obj.version);
  const rec=data.record,lesson=item(data.workshop);
  // A save can only follow the corresponding simulated editor. A subsequent
  // save to that same file is possible while the dialog remains open.
  let editor,z;
  try{
   ({z}=W.replay(lesson,rec,(s,e)=>{
    if(e.length===5)ensure(editor?.path===e[2]&&editor?.user===e[3]);
    const r=simulate(s,e);
    if(e.length===2)editor=r.editor;
    return r;
   }));
  }catch{throw Error('Tijek rada nije moguće ponoviti. Provjeri datoteku i verziju simulatora.')}
  z.snapshots=[];
  const id=data.workshop,student=data.student;
  return {student,version:data.version,id,z,rec,key:id+' '+nameKey(student),
   score:W.score(z),done:W.gate(z)==='complete',hints:rec.helps.filter(m=>m&1).length,
   solutions:rec.helps.filter(m=>m&2).length,note:!!rec.note.trim(),commands:rec.log.filter(Array.isArray).length};
 }
 function ingest(rows,row){
  const same=rows.filter(r=>r.key===row.key);
  if(same.some(r=>JSON.stringify(r.rec)===JSON.stringify(row.rec)))return false;
  rows.push(row);
  return true;
 }
 function overview(rows,workshop='',status=''){
  const group=rows.filter(r=>!workshop||r.id===workshop);
  const counts=new Map();
  for(const r of group)counts.set(r.key,1+(counts.get(r.key)||0));
  const conflict=r=>counts.get(r.key)>1;
  const visible=group.filter(r=>!status||(status==='conflict'?conflict(r):status==='complete'?r.done:status==='partial'?!r.done:!r.note))
   .sort((a,b)=>a.student.localeCompare(b.student,'hr',{numeric:true})||a.id.localeCompare(b.id,'hr',{numeric:true}));
  const accepted=visible.filter(r=>!conflict(r));
  const done=accepted.filter(r=>r.done).length;
  const average=accepted.length?accepted.reduce((t,r)=>t+r.score,0)/accepted.length:null;
  const conflicts=[...counts.values()].filter(n=>n>1).length;
  const pending=new Map();
  for(const row of accepted.filter(r=>!r.done)){
   const g=W.gate(row.z),i=row.z.i;
   const label=g==='task'?'Zadatak '+(i+1):({prediction:'Predviđanje',compare:'Usporedba A i B',repair:'Popravak stanja',finish:'Završno pitanje'})[g];
   pending.set(label,(pending.get(label)||0)+1);
  }
  return {visible,accepted,conflicts,conflict,done,average,pending};
 }
 const firstAnswer=(list,q)=>list.length?list[0]===q.answer?'točno':'netočno':'bez odgovora';
 // Quoting handles delimiters. Prefix formula-like text before spreadsheet import.
 const cell=value=>{
  let s=String(value).replace(/[\r\n\t\u0000]/g,' ');
  if(/^[\s\u200B-\u200F\uFEFF]*[=+\-@＝＋－＠]/u.test(s)||/^0\d/.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
 };
 function csv(rows){
  const header=['Oznaka učenika','Predmet','Vježba','Naziv','Stanje','Zadaci od 12','Bodovi za zadatke','Usporedba','Provjera stanja','Završno pitanje','Ukupno od 100','Prva usporedba','Prvi završni odgovor','Zadaci s natuknicom','Zadaci s postupkom','Broj naredbi','Vraćanja','Ponovni počeci','Upisan zaključak','Verzija'];
  const body=rows.map(({student,id,z,rec,score,done,hints,solutions,commands,note,version})=>{
   const l=z.lesson;
   return [student,l.subject,id,l.title,done?'Završeno':'U tijeku',z.i,5*z.i,
    z.compare.at(-1)===l.predict.answer?10:0,z.final.filter(Boolean).length*10,done?10:0,score,
    firstAnswer(z.compare,l.predict),firstAnswer(z.finish,l.finish),hints,solutions,commands,rec.backtracks,rec.resets,note?'da':'ne',version];
  });
  return '\uFEFF'+[header,...body].map(a=>a.map(cell).join(';')).join('\r\n')+'\r\n';
 }
 A.Submissions={serialize,evaluate,ingest,overview,csv,maxSize};
})();
