/* Linux Akademija · local classroom UI. Session data never leaves this document. */
(() => {
'use strict';
const A=globalThis.LA, {lessons, challenges,workshops}=A, W=A.Work, E=A.Exam, $=q=>document.querySelector(q);
workshops.sort(W.compare);
const tracks=['Osnove Linuxa','Administracija sustava','Sigurnost sustava'];
const groups=[/^L/,/^OS/,/^SIS/].map(p=>lessons.filter(l=>p.test(l.id)));
const all=[...lessons,...challenges,...workshops,...A.assessments], byId=id=>all.find(l=>l.id===id);
const version='0.5.1', profiles='linux-akademija.v1.', fileName='Linux_Akademija';
const section=lesson=>Math.max(0,groups.findIndex(g=>g.includes(lesson)));
const esc=t=>String(t??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const rich=t=>esc(t).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\n/g,'<br>');
const icons={
 changes:'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4',
 search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 6 5 5',
 link:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5m2 6a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19',
 flask:'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
 shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z M8 12l3 3 5-6',
 book:'M12 6C8 3 4 4 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7 0-10 2Zm0 0v14',
 term:'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM6 9l3 3-3 3m6 0h5',
 cup:'M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 2v5m-4 2h8m-7 0 3-3 3 3',
 chart:'M3 3v17h18M8 15V9m5 6V5m5 10v-4',bolt:'M14 2 3 14h8l-1 8 11-13h-8Z',play:'M5 4c0-1 .9-1.6 1.8-1l13 8c.8.4.8 1.6 0 2l-13 8c-.9.5-1.8 0-1.8-1Z',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
 down:'m6 9 6 6 6-6',chev:'m9 6 6 6-6 6',back:'m15 6-6 6 6 6',
 download:'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',upload:'M4 15v5h16v-5M12 15V3m-5 5 5-5 5 5',
 check:'m4 12 5 5L20 6',cross:'m6 6 12 12M6 18 18 6',
 bulb:'M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8ZM10 21h4',
 reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 shrink:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
 folder:'M2 7V5a1 1 0 0 1 1-1h6l3 3h9a1 1 0 0 1 1 1v11H2Zm0 3h20',
 file:'M5 3h10l4 4v14H5zM14 3v5h5m-10 5h6m-6 4h4',
 enter:'M20 5v10H4m5 5-5-5 5-5',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.4',
 print:'M6 9V3h12v6M6 17H2V9h20v8h-4M6 14h12v7H6Z',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1',
 save:'M4 3h13l4 4v14H3V3ZM8 3v5h8V3M7 21v-8h10v8',
 settings:'M3 6h4m4 0h10M3 18h10m4 0h4M7 4h4v4H7Zm6 12h4v4h-4Z',
 keyboard:'M2 5h20v14H2Zm4 4h.3m3.7 0h.3m3.7 0h.3m3.7 0h.3M7 14h10',
};
const icon=k=>`<svg class="ico ${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const xp=n=>`<span class="xp">${icon('bolt')}${n} XP</span>`;
const btn=(a,t,i='',cls='secondary')=>`<button ${a==='report'?'aria-label="Moj rad"':''} class="${cls}" data-a="${a}">${i?icon(i):''}${t}</button>`;
const sq=(a,i,t)=>`<button class="square" title="${t}" aria-label="${t}" data-a="${a}">${icon(i)}</button>`;
const badge=i=>`<span class="track-art t${i}">${Art.tracks[i]}</span>`;
const bar=(n,m)=>`<span class="meter"><i style="width:${Math.round(100*n/m)}%"></i></span>`;
const modal=$('#modal'), main=$('#main');
const inspector=A.inspectorView({btn,esc,icon,$,popup});
const workUI=A.workView({btn,rich,esc,icon,badge,bar,byId,quizHTML,demo});
const examUI=A.examView({btn,sq,badge,esc,rich,byId,icon});
const teacher=A.teacherView({examUI,main,$,esc,btn,sq,icon,workUI,simulate,version,popup,ask,download,toast});
let audit=[],filter='all',teacherBack='workshops';
let p, ws, screen='home', id='', lesson, state, rec, n=0, lines=[], history=[], histIndex=0, draft='', tip=0, theory=false, view='files', folder, selected, editing, notice, toastTimer, waiting, confirmAction, choice=-1, wrong=false, expanded=false;
let active='guest', storageOK=true;
const blank=name=>({format:'LA1',name,track:0,depth:3,levels:{},last:[],exams:{},work:{}});
const empty=()=>({log:[],max:0,solved:0,passed:0,helps:[],attempts:[],answers:[],resets:0});
function toast(t){
 const b=$('#toast');b.textContent=t;b.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>b.hidden=true,3200);
}
function get(key){try{return localStorage.getItem(profiles+key)}catch{return null}}
let lastStored=null;
function remember(){try{sessionStorage.setItem(profiles+'active',active)}catch{}}
function save(){
 try{
  let value=JSON.stringify(p);
  const latest=localStorage.getItem(profiles+active);
  const conflict=latest!==lastStored&&latest!==value;
  if(conflict){
   const base=p.name.slice(0,37).trimEnd();
   let index=2,name;
   do{name=base+' (kopija '+(index++)+')'}while(get(profileKey(name))!==null);
   p.name=name;active=profileKey(name);lastStored=null;value=JSON.stringify(p);
  }
  localStorage.setItem(profiles+active,value);lastStored=value;storageOK=true;remember();
  if(conflict){
   if(screen!=='teacher')header();
   const footer=$('.foot>span');if(footer)footer.textContent='Linux Akademija · v'+version+' · '+p.name;
   toast('Druga je kartica promijenila profil. Tvoj je rad sačuvan kao '+p.name+'.');
  }
 }catch{storageOK=false;toast('Spremanje u pregledniku nije uspjelo. Izvezi JSON u odjeljku Moj rad.')}
}
function load(key,name='Gost'){
 active=key;lastStored=get(key);
 if(lastStored!==null){
  try{p=validate(JSON.parse(lastStored),false)}catch{
   p=blank('Oporavak '+Date.now());active=profileKey(p.name);lastStored=null;
   toast('Prethodna kopija nije čitljiva. Sačuvana je zasebno.');
  }
 }else p=blank(name);
 save();
}
function levelScore(l){return (p.levels[l.id]?.max||0)*20}
const finished=l=>(p.levels[l.id]?.passed||0)>=p.depth;
const sum=g=>g.reduce((n,l)=>n+levelScore(l),0);
const completed=g=>g.filter(finished).length;
const modeSelect=()=>`<label class="row small">Težina <span class="drop"><select aria-label="Težina" id="depth">${['Easy','Moderate','Hard'].map((m,i)=>`<option value="${i+3}" ${p.depth===i+3?'selected':''}>${m}</option>`).join('')}</select>${icon('down')}</span></label>`;
const initials=()=>p.name==='Gost'?icon('user'):esc(p.name.split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase());
function header(){
 if(screen==='teacher'){
  $('#top').innerHTML=`<div class="wrap teacherNav"><button data-a="home" class="wordmark">${Art.logo}Linux Akademija</button>${btn(teacherBack,teacherBack==='exams'?'Provjere':'Vježbe','back','quiet')}</div>`;
  return;
 }
 teacher.clear();
 const at=screen==='lab'?('free'===id?'free':isExam()?'exams':isWork()?'workshops':'home'):screen;
 $('#top').innerHTML=`<div class="wrap nav"><button data-a="home" class="wordmark">${Art.logo}Linux Akademija</button>
 <nav aria-label="Glavni izbornik">${[['home','Učenje','book'],['workshops','Vježbe','flask'],['free','<span><span class="longname">Slobodni </span>terminal</span>','term'],['exams','Provjere','cup']].map(([a,t,i])=>btn(a,t,i,at===a?'active':'')).join('')}</nav>
 <div class="actions">${xp(sum(lessons))}${btn('report','<span>Moj rad</span>','chart','report')}<button class="avatar" aria-label="Profil učenika" title="${esc(p.name)}" data-a="profile">${initials()}</button></div></div>`;
}
const foot=()=>`<footer class="foot"><span>Linux Akademija · v${version} · ${esc(p.name)} ${storageOK?'':'· Spremanje nedostupno'}</span><div class="row">${screen==='lab'?'':btn('help','Priručnik','book','')}${btn('about','O simulatoru','info','') }${btn('offline','Preuzmi za offline rad','download','')}</div></footer>`;
function tags(l){
 const commands=[...new Set(l.tasks.flatMap(t=>t.solution.map(x=>x.replace(/^sudo (?:-u \S+ )?/,'').split(' ')[0])))].slice(0,5);
 return commands.map(k=>`<code>${esc(k)}</code>`).join('');
}
function home(keep=false){
 setHash('');screen='home'; id=''; header();document.title='Linux Akademija';
 const g=groups[p.track], last=byId(p.last[p.track]), current=(g.includes(last)&&!finished(last))?last:g.find(l=>!finished(l))||g[0];
 const idx=g.indexOf(current), next=p.levels[current.id], begun=next?.log.length, complete=finished(current);
 main.className='wrap';
 main.innerHTML=`<section class="hero"><div class="land">${Art.banner}</div><div class="hero-content">
 <div class="kicker">${tracks[p.track]} <i></i> Razina ${String(idx+1).padStart(2,'0')}</div>
 <h1>${esc(current.title)}</h1><p>${rich(current.intro)}</p>
 <div class="hero-actions">${btn('open:'+current.id,complete?'Ponovi razinu':begun?'Nastavi razinu':'Započni razinu','play','primary')}
 <span class="hero-info">${p.depth} ${p.depth===5?'zadataka':'zadatka'} · ${p.depth*20} XP</span></div></div></section>
 <div class="between bar"><h2>Putanje učenja</h2><span class="small">${completed(lessons)} / ${lessons.length} završenih razina</span></div>
 <div class="tracks">${groups.map((set,i)=>`<button class="track" data-a="track:${i}" aria-pressed="${p.track===i}">${badge(i)}<span class="space"><span class="track-name">${tracks[i]}</span>
 <span class="between"><span>${completed(set)} / ${set.length} razina</span><span>${Math.round(100*completed(set)/set.length)}%</span></span>${bar(completed(set),set.length)}</span></button>`).join('')}</div>
 <div class="between bar"><h2>Razine</h2><div class="row">${btn('experiment','Pokus A/B','settings','quiet')}${modeSelect()}</div></div><div class="list">
 ${g.map((l,i)=>`<button data-a="open:${l.id}" class="lesson"><span class="num ${finished(l)?'done':''}">${finished(l)?icon('check'):String(i+1).padStart(2,'0')}</span>
 <span class="space"><span class="lesson-title">${esc(l.title)}</span><span class="tags">${tags(l)}</span></span>
 ${xp(levelScore(l)?levelScore(l)+' / '+Math.max(p.depth*20,levelScore(l)):p.depth*20)}${icon('chev')}</button>`).join('')}</div>${foot()}`;
 if(!keep)scrollTo(0,0);
}
function exams(){
 setHash('provjere');screen='exams';id='';header();main.className='wrap';document.title='Provjere · Linux Akademija';
 main.innerHTML=examUI.catalog(p)+`<div class="pagehead"><h2>Kratki izazovi</h2><p>Riješi pet povezanih zadataka bez natuknica. Pri zaključavanju provjeravaju se završno stanje sustava i odgovor na pitanje. Rezultat se vodi zasebno od XP-a.</p></div><div class="three">${challenges.map((l,i)=>{
 const r=p.exams[l.id];
 return `<article class="sheet challenge">${badge(i)}<div class="kicker">${tracks[i]}</div><h2>${esc(l.title)}</h2><p>${rich(l.intro)}</p><span class="small">${r?'Najbolji rezultat '+r.best+' / 100 · pokušaja '+r.count:'5 zadataka i pitanje za zaključak'}</span>${btn('open:'+l.id,r?'Otvori izazov':'Započni izazov','play','primary')}</article>`
 }).join('')}</div>${foot()}`;scrollTo(0,0);
}
const isPaper=()=>A.assessments.includes(lesson)&&lesson.id===id;
const isExam=()=>id.startsWith('P')||isPaper();
const isWork=()=>id.startsWith('W');
const isLab=()=>!!lesson&&!isExam()&&!isWork();
function fresh(l){
 const s=A.create(); l?.setup?.(s);return s;
}
function prompt(s){
 const dir=s.users[s.user].home;
 return s.user+'@ubuntu:'+(s.cwd===dir||s.cwd.startsWith(dir+'/')?'~'+s.cwd.slice(dir.length):s.cwd)+(s.user==='root'?'#':'$');
}
function log(line,r,pre){
 if(r.clear)lines=[];
 else lines.push({line,pre,out:r.out?.slice(0,12000)+(r.out?.length>12000?'\n[Ispis je skraćen]':''),code:r.code});
 if(lines.length>100)lines.shift();
}
function simulate(s,e,flow){
 if(e.length===2)return A.run(s,e[0],undefined,flow);
 const path=e[2],user=e[3];
 if(!Object.hasOwn(s.users,user)||!path.startsWith('/')||A.path(s,path)!==path)throw Error('Neispravan zapis.');
 A.write(s,path,e[4],false,user);s.status=0;
 return {cmd:'nano',code:0,user,path,args:[path],saved:true,line:e[0],out:'Spremljeno u '+path+'\n'};
}
function observe(s,e){
 const before=structuredClone(s),flow=[],r=simulate(s,e,flow);
 audit.push(A.Inspector.measure(before,s,r,flow));
 if(audit.length>A.Inspector.limit)audit.shift();
 return r;
}
function correct(l,i,s,r){
 try{return !!l.tasks[i].check(s,r)}catch{return false}
}
function restore(){
 state=fresh(lesson);n=0;lines=[];history=[];audit=[];
 const tracked=new Set(rec.log.filter(Array.isArray).slice(-A.Inspector.limit));
 const replayAction=(s,e)=>tracked.has(e)?observe(s,e):simulate(s,e);
 if(isWork()){
  const {s,z}=W.replay(lesson,rec,replayAction,(s,e)=>{
   const pre=prompt(s);
   if(e.length===2)history.push(e[0]);
   return r=>log(e[0],r,pre);
  });
  ws=z;state=s;n=z.i;histIndex=history.length;draft='';return;
 }
 for(const e of rec.log){
  const pre=prompt(state),r=replayAction(state,e);
  if(e.length===2)history.push(e[0]);
  log(e[0],r,pre);
  if(isLab()&&!r.editor&&n<e[1]&&correct(lesson,n,state,r))n++;
 }
 rec.solved=n;histIndex=history.length;draft='';
}
function openLab(key){
 id=key;lesson=byId(key);screen='lab';ws=null;
 rec=isWork()?(p.work[id]??=W.record()):(p.levels[id]??=empty());
 setHash(isWork()||isExam()?W.code(id):'');
 if(isExam()){
  const l=E.find(id);
  if(!rec.result){
   rec.examAnswers??=l.questions.map(()=>null);
   rec.note??='';rec.marks??=l.tasks.map(()=>false);
  }
 }
 if(isLab()){p.track=section(lesson);p.last[p.track]=id}
 try{
  restore();
  if(isExam()&&rec.result&&rec.attempt)rec.result=E.grade(E.find(id),state,rec.examAnswers);
 }catch{
  if(isExam()){
   const key=id;exams();ask('Pokušaj se ne može obnoviti','Zapis je sačuvan. U izborniku Moj rad možeš ga izvesti u JSON. Želiš li izbrisati samo taj pokušaj i početi iznova?',()=>{delete p.levels[key];openLab(key)},'Izbriši i kreni iznova');return;
  }
  if(isWork()){
   const key=id;workList();ask('Vježba se ne može obnoviti','Zapis je sačuvan. U izborniku Moj rad možeš ga izvesti u JSON. Želiš li izbrisati samo tu vježbu i početi iznova?',()=>{delete p.work[key];openLab(key)},'Izbriši i kreni iznova');return;
  }
  state=fresh(lesson);rec.log=[];n=rec.solved=0;lines=[];history=[];audit=[];toast('Prethodnu sesiju nije moguće obnoviti. Osvojeni bodovi ostaju.')}
 selected='';folder=state.cwd;view=defaultView();tip=0;choice=-1;wrong=false;notice='';expanded=false;
 theory=(isLab()&&!n||isWork()&&[0,2,4,6,10].includes(n))&&window.innerWidth>940;save();
 document.title=(isWork()?W.code(id)+' · ':'')+(lesson?.title||'Slobodni terminal')+' · Linux Akademija';
 header();main.className='labWrap';renderLab();scrollTo(0,0);
}
function defaultView(){
 if(isWork()||isPaper())return lesson.view;
 if(/^SIS1[1-3]$/.test(id))return 'network';
 return /^(OS0[1-5]|SIS(08|1[0-4]))$/.test(id)?'system':/^(OS0[67])$/.test(id)?'disk':'files';
}
function renderLab(){
 const exam=isExam();
 main.innerHTML=`<div class="between labtop"><div class="row">${sq(exam?'exams':isWork()?'workshops':'home','back',exam?'Provjere':isWork()?'Sve vježbe':'Povratak na razine')}<div><div class="kicker">${isWork()?W.code(id)+' · '+lesson.ref+' · 90 min':isPaper()?id+' · 45 min':lesson?(exam?'Praktični izazov':tracks[p.track])+' · '+id:'Vježbalište'}</div>
 <h1>${esc(lesson?.title||'Slobodni terminal')}</h1></div></div><div class="row">${isLab()?modeSelect():isWork()?btn('phases','Tijek vježbe','list')+btn('worksheet','Izvještaj','file'):exam&&rec.result&&rec.attempt?btn('worksheet','Izvještaj','file'):isPaper()?btn('paperQuestions','Pitanja i predaja','file'):''}${sq('reset','reset','Vrati početno stanje')}</div></div>
 <div class="lab ${!lesson?'free':''} ${expanded?'expanded':''}">
 ${lesson?'<section class="sheet guide" id="guide"></section>':''}
 <section class="console"><div class="between terminaltop"><div class="row"><i></i><i></i><i></i> <b>Ubuntu · Bash</b><span id="status" title="Izlazni status zadnje naredbe"></span></div><div class="row">${btn('help','Priručnik','book','termHelp')}${sq('expand',expanded?'shrink':'expand',expanded?'Smanji terminal':'Proširi terminal')}</div></div>
 <div class="output" id="out" tabindex="0" aria-label="Ispis terminala"><div id="transcript" aria-live="polite"></div><form id="command">
 <span id="prompt"></span><input aria-label="Naredba" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="2048" id="line" enterkeyhint="send">
 <button aria-label="Izvrši naredbu" title="Izvrši naredbu">${icon('enter')}</button></form></div>
 <div class="termfoot"><div class="between">${btn('changes','Promjene <span id="delta"></span>','changes','auditOpen')}<span class="shortcuts">Tab · dopuna &nbsp; ↑ ↓ · povijest</span>${btn('keys','Tipke','keyboard','')}</div><div id="keys" hidden></div></div></section>
 <section class="sheet explorer" id="explorer"></section></div>${foot()}`;
 drawGuide();drawConsole();drawView();
 $('#command').onsubmit=e=>{e.preventDefault();run($('#line').value)};
 $('#line').onkeydown=keyDown;
 $('#out').onclick=()=>{if(!getSelection().toString())focusLine()};
 if(rec.result)$('#line').disabled=true;else if(window.innerWidth>830)focusLine();
}
function focusLine(){if($('#line'))$('#line').focus({preventScroll:true})}
function drawConsole(){
 $('#line').disabled=!!rec.result||isWork()&&W.gate(ws)==='complete';
 $('#prompt').textContent=prompt(state);
 const last=audit.at(-1);
 $('#delta').textContent=last?.count?String(last.count):last?.flow.length>1?'|':'';
 $('#status').textContent=history.length?'$? = '+state.status:'';
 $('#transcript').innerHTML=`<div class="welcome">Simulirani Ubuntu · <b>help</b> za popis naredbi · <b>man ls</b> za primjer<br>Ne unosi lozinke ni osobne podatke.</div>`+lines.map(r=>`<div><span class="prompt">${esc(r.pre)}</span> ${esc(r.line)}</div><pre class="${r.code?'err':''}">${esc(r.out)}</pre>`).join('');
 $('#out').scrollTop=$('#out').scrollHeight;
}


function drawGuide(){
 const el=$('#guide');if(!lesson||!el)return;
 if(isWork()){el.innerHTML=workUI.guide(ws,rec,notice,tip,theory);return}
 if(isPaper()){el.innerHTML=examUI.guide(lesson,rec);return}
 if(isExam()){
  const scored=rec.result;
  el.innerHTML=`<h2>${scored?'Rezultat '+scored.score+' / 100':'Zadatci za predaju'}</h2><p>${rich(lesson.intro)}</p>
  ${lesson.tasks.map((t,i)=>`<div class="req"><b class="${scored?(scored.tests[i]?'ok':'bad'):''}">${scored?(scored.tests[i]?'✓':'×'):i+1}</b><span>${rich(t.goal)}</span></div>`).join('')}
  ${scored?`${rec.attempt?btn('worksheet','Preuzmi rad','download'):'<p class="small">Ovaj je rezultat iz starije verzije. Za izvoz rada potreban je novi pokušaj.</p>'}<h3>${scored.quiz?'Točan zaključak':'Provjeri zaključak'}</h3><p>${rich(lesson.quiz.why)}</p>${btn('reset','Novi pokušaj','reset','primary')}`:btn('submitExam','Zaključi i predaj','check','primary')}`;
  return;
 }
 const current=lesson.tasks[n],total=p.depth,complete=rec.passed>=total&&n>=total;
 let html=`<div class="between"><strong>${n>=total?'Završna provjera':'Zadatak '+(n+1)+' od '+total}</strong>${xp(20*Math.min(n,total)+' / '+20*total)}</div>
 <div class="steps">${lesson.tasks.slice(0,total).map((_,i)=>`<b class="${i<n?'passed':i===n?'current':''}"></b>`).join('')}</div>`;
 if(notice)html+=`<div class="success">${icon('check')}${esc(notice)}</div>`;
 if(n>=total){
  const next=groups[p.track][groups[p.track].indexOf(lesson)+1];
  html+=complete?`<h2>Razina završena!</h2><p>${rich(lesson.quiz.why)}</p><div class="stack">${next?btn('open:'+next.id,'Sljedeća razina','play','primary'):btn('exams','Praktični izazovi','cup','primary')}${total<5?btn('harder','Dodaj zadatak','bolt'):''}${btn('reset','Ponovi razinu','reset')}</div>`:quizHTML(lesson.quiz,'answer');
 }else{
  const blocked=total===5&&!rec.attempts[n];
  html+=`<h2>${rich(current.goal)}</h2>
  ${total===3?`<p class="instruction">${rich(current.hint)}</p>`:''}
  <div class="row hints">${total===3?'':btn('hint','Natuknica','bulb') }${btn('solution','Postupak','list')}</div>
  ${blocked?'<small>Pomoć možeš otvoriti nakon prvog pokušaja.</small>':''}
  ${tip===1?`<div class="panel">${rich(current.hint)}</div>`:tip===2?`<div class="panel"><small>Izvedi redak po redak.</small><pre>${esc(current.solution.join('\n'))}</pre></div>`:''}`;
 }
 el.innerHTML=html+`<div class="divider"></div><button class="read" data-a="theory" aria-expanded="${theory}">${icon('book')}Objašnjenje i primjer<span class="space"></span>${icon('down')}</button>
 ${theory?`<div class="theory"><p>${rich(lesson.theory)}</p><pre>${esc(lesson.example)}</pre><p>${rich(lesson.explain)}</p>${btn('demo','Pogledaj izvedbu','play')}</div>`:''}
 <details class="previous"><summary>Cilj i zadatci</summary><p>${rich(lesson.intro)}</p><ol>${lesson.tasks.slice(0,total).map((t,i)=>`<li class="${i<n?'ok':''}">${rich(t.goal)}</li>`).join('')}</ol></details>`;
}
function quizHTML(q,action){
 return `<h3>${rich(q.q)}</h3><div class="quiz">${q.options.map((o,i)=>`<button class="secondary ${choice===i?(wrong?'miss':'chosen'):''}" data-a="pick:${i}" aria-pressed="${choice===i}">${rich(o)}</button>`).join('')}</div>
 ${wrong?'<p class="bad">Pokušaj ponovno. Pregledaj objašnjenje i usporedi ga s ispisom.</p>':''}
 <button class="primary" data-a="${action}" ${choice<0?'disabled':''}>${action==='workAnswer'&&W.gate(ws)==='prediction'?'Zabilježi predviđanje':action==='answer'?'Provjeri odgovor':action==='grade'?'Predaj izazov':action==='predict'?'Izvedi pokuse':'Provjeri zaključak'}</button>`;
}
function demo(s,commands){
 return `<pre class="sample">${commands.map(l=>{let pre=prompt(s),r=A.run(s,l);return `<span>${esc(pre)}</span> ${esc(l)}\n${esc(r.out)}`}).join('')}</pre>`;
}
function run(raw,edit=null){
 if(!raw.trim())return;
 if(rec.result){toast('Pokušaj je zaključen. Za nove naredbe pokreni novi pokušaj.');return}
 if(isWork()&&['prediction','compare','complete'].includes(W.gate(ws))){
  if(expanded)action('expand');
  const msg=W.gate(ws)==='complete'?'Vježba je završena.':'Odaberi odgovor u uputama za vježbu.';
  if(edit)throw Error(msg);toast(msg);$('#guide').scrollTop=0;return;
 }
 if(isWork()&&rec.log.length>=500){toast('Dostignuta je granica naredbi za vježbu. Vrati zadnji korak ili spremi izvještaj.');return}
 if(isExam()&&rec.log.length>=450){toast('Dosegnuto je 450 radnji. Odgovori na pitanja i zaključi pokušaj.');return}
 if(!isWork()&&rec.log.length>=450){toast('Dostignuto je 450 radnji. Pokreni razinu iznova.');return}
 const event=[raw,isWork()?12:p.depth,...(edit||[])], pre=prompt(state);
 const r=observe(state,event);
 rec.log.push(event);log(raw,r,pre);
 if(!edit){history.push(raw);histIndex=history.length;$('#line').value='';draft=''}
 notice='';
 if(isWork()){
  const was=W.gate(ws);
  if(W.step(ws,state,r,rec.log.length)){
   n=ws.i;tip=0;choice=-1;wrong=false;
   theory=[2,4,6,10].includes(n)&&window.innerWidth>940;
   notice='Zadatak '+n+' riješen! +5 bodova';
   $('#guide').scrollTop=0;
   if(window.innerWidth<=820)toast(notice);
  }
  if(was!==W.gate(ws)){
   choice=-1;wrong=false;$('#guide').scrollTop=0;
   if(expanded){expanded=false;renderLab()}
  }
 }
 if(isLab()&&n<p.depth&&!r.editor){
  rec.attempts[n]=(rec.attempts[n]||0)+1;
  if(p.depth===3)(rec.auto??=[])[n]=true;
  if(correct(lesson,n,state,r)){
   n++;tip=0;choice=-1;wrong=false;
   notice=n>rec.max?'Zadatak riješen! +20 XP':'Zadatak ponovno riješen.';
   rec.max=Math.max(rec.max,n);rec.solved=n;theory=false;$('#guide').scrollTop=0;
   if(window.innerWidth<=820)toast(notice);
  }
 }
 if(!r.code&&!r.editor){
  if(['cd','exit','su'].includes(r.cmd)){folder=state.cwd;selected='';view='files'}
  const candidate=r.redirect||r.path||[...r.args].reverse().map(v=>{try{return A.path(state,v)}catch{return ''}}).find(v=>state.fs[v]);
  if(candidate&&A.can(state,candidate,0)&&state.fs[candidate]&&!['cd','exit','su'].includes(r.cmd)){
   selected=candidate;folder=A.parent(selected);view='files';
  }else if(['ps','free','htop','kill','renice','apt','systemctl','ss','ufw','journalctl','logger'].includes(r.cmd))view='system';
  else if(['lsblk','df','mount','mkfs.ext4','umount','parted','findmnt'].includes(r.cmd))view='disk';
  else if(['groupadd','useradd','usermod','groups','id'].includes(r.cmd))view='users';
 }
 if(['klijent','curl','ssh','smbclient','ufw','ss','ip','ping'].includes(r.cmd)||r.cmd==='systemctl'&&lesson?.view==='network'||r.cmd==='getent'&&r.args[0]==='hosts')view='network';
 if(isWork()&&['lsblk','df','mount','mkfs.ext4','umount','parted','findmnt'].includes(r.cmd))view='disk';
 save();header();drawConsole();if(!isPaper())drawGuide();drawView();
 if(r.editor)nano(r.editor);else if(!edit)focusLine();
}
function keyDown(e){
 const input=e.target,key=e.key;
 if(key==='ArrowUp'||key==='ArrowDown'){
  e.preventDefault();
  if(histIndex===history.length)draft=input.value;
  histIndex=Math.max(0,Math.min(history.length,histIndex+(key==='ArrowUp'?-1:1)));
  input.value=history[histIndex]??draft;
  input.setSelectionRange(input.value.length,input.value.length);
 }else if(key==='Tab'&&!e.shiftKey&&input.value.length){e.preventDefault();completeLine()}
 else if(e.ctrlKey&&key==='l'){e.preventDefault();run('clear')}
 else if(e.ctrlKey&&key==='c'&&!getSelection().toString()){input.value='';histIndex=history.length}
}
function completeLine(){
 const el=$('#line'), end=el.selectionStart, left=el.value.slice(0,end),part=left.split(/[\s|<>]/).pop();
 const before=left.slice(0,left.length-part.length);
 let items=[];
 const isCommand=/(^|\|)\s*(sudo\s+(-u\s+\S+\s+)?)?$/.test(before);
 if(isCommand||/(^|\|)\s*man\s+$/.test(before))items=Object.keys(A.commands).filter(k=>k.startsWith(part)).sort();
 else try{
  const prefix=part.slice(0,part.lastIndexOf('/')+1),f=A.path(state,prefix||'.');
  if(A.can(state,f,5))items=children(f).map(k=>prefix+A.base(k)+(state.fs[k].type==='dir'?'/':'')).filter(k=>k.startsWith(part));
 }catch{}
 if(!items.length){toast('Nema prijedloga za dopunu.');return}
 let prefix=items[0];
 while(!items.every(i=>i.startsWith(prefix)))prefix=prefix.slice(0,-1);
 if(items.length>1)toast(items.slice(0,9).join('  ·  '));
 const suffix=items.length===1&&!prefix.endsWith('/')&&end===el.value.length?' ':'';
 el.setRangeText(prefix.replaceAll(' ','\\ ')+suffix,before.length,end,'end');
}
function children(dir){return Object.keys(state.fs).filter(k=>k!=='/'&&A.parent(k)===dir).sort((a,b)=>state.fs[a].type.localeCompare(state.fs[b].type)||a.localeCompare(b,'hr'))}
const val=(k,v)=>`<div class="between stat"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
const bits=(u,path)=>[4,2,1].map((x,i)=>A.can(state,path,x,u)?'rwx'[i]:'–').join('');
let nodes=[];
function drawView(){
 const s=state;
 let html=`<div class="between"><h3>Stanje sustava</h3></div><div class="tabs">${[['files','Datoteke'],['users','Računi'],['system','Sustav'],['disk','Disk'],['network','Mreža']].map(([a,t])=>btn('view:'+a,t,'',a===view?'sel':'')).join('')}</div>`;
 if(view==='files'){
  if(!s.fs[folder]||s.fs[folder].type!=='dir')folder=s.cwd;
  const visible=A.can(s,folder,4), traversable=A.can(s,folder,1);
  nodes=visible?children(folder):[];
  html+=`<div class="row path">${folder!=='/'?sq('parent','back','Nadređeni direktorij'):icon('folder')}<code>${esc(folder)}</code></div>
  <div class="nodes">${nodes.map((k,i)=>`<button data-a="node:${i}" class="node ${selected===k?'focus':''}">${icon(traversable?(s.fs[k].type==='dir'?'folder':'file'):'info')}${esc(A.base(k))}${traversable&&s.fs[k].type==='dir'?icon('chev'):''}</button>`).join('')||`<p class="small">${visible?'Direktorij je prazan.':'Nema dozvole za pregled.'}</p>`}</div>`;
  if(!s.fs[selected]||!A.can(s,selected,0))selected='';
  const path=selected||folder,n=s.fs[path];
  if(n&&A.can(s,path,0)){
   html+=`<div class="meta"><div class="between"><b>${esc(A.base(path))}</b><code>${A.mode(n)}${Object.keys(n.acl||{}).length?'+':''}</code></div>
   ${val('Vlasnik',n.owner)}${val('Grupa',n.group)}${val('Dozvole',n.mode.toString(8).padStart(3,'0'))}
   <details open><summary>Pristup kroz putanju</summary>
   ${[...new Set([s.user,n.owner,'ana','marko','iva',...Object.keys(s.users)])].filter(u=>u!=='root'||s.user==='root').map(u=>`<div class="between rights"><span>${esc(u)}</span><code>${bits(u,path)}</code></div>`).join('')}
   <small>${n.type==='dir'?'r popis · w upis · x prolazak':'r čitanje · w pisanje · x izvršavanje'}</small></details>
   ${n.type==='file'&&A.can(s,path,4)?`<details><summary>Sadržaj</summary><pre>${esc(n.text?.slice(0,4096)||'(prazno)')}</pre></details>`:''}</div>`;
  }
 }else if(view==='network'){
  html+=networkPanel(s);
 }else if(view==='users'){
  html+=`<h4>Trenutačni korisnik</h4>${val(s.user,'UID '+s.users[s.user].uid)}${val('umask',s.umask.toString(8).padStart(4,'0'))}<h4>Članstvo u grupama</h4>${Object.entries(s.users).map(([k,u])=>val(k,u.groups.join(', '))).join('')}<h4>Grupe sustava</h4><p>${esc(s.groups.join(', '))}</p>`
 }else if(view==='system'){
  html+=`<h4>Servisi</h4>${Object.entries(s.services).map(([k,v])=>val(k,(v.active?'radi':'zaustavljen')+' · '+(v.enabled?'auto':'ručno'))).join('')}${val('UFW',s.ufw.active?'aktivan':'neaktivan')}${s.ufw.rules.map(r=>val(r.port+'/tcp',r.action)).join('')}<h4>Procesi</h4>
  ${A.processList(s).map(o=>val(o.pid+' '+o.name,o.ram+' MiB · NI '+o.ni)).join('')}<h4>Paketi</h4><p>${esc(s.packages.join(', '))}</p>`;
 }else{
  html+=`<h4>Blokovski uređaji</h4><pre>${esc(A.run(structuredClone(s),'lsblk').out)}</pre><h4>Dodatni disk</h4>
  ${val('Tablica particija',s.disk.table||'nema') }${val('Particija',s.disk.part?'postoji':'nema') }${val('Datotečni sustav',s.disk.fs||'nema') }${val('Montirano na',s.disk.mount||'nije montirano')}`;
 }
 $('#explorer').innerHTML=html;
}
function popup(title,body,wide=false){
 modal.className=wide?'wide':'';
 modal.innerHTML=`<div class="between dialoghead"><h2 id="modalTitle">${esc(title)}</h2>${sq('close','cross','Zatvori')}</div><div class="inside">${body}</div>`;
 modal.setAttribute('aria-labelledby','modalTitle');
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function closePopup(keepHash=false){
 if(editing&&editing.text!==$('#pad')?.value&&!confirm('Zatvoriti uređivač i odbaciti nespremljene promjene?'))return;
 if(!keepHash&&screen==='home'&&(window.location?.hash==='#prirucnik'||window.location?.hash.startsWith('#man/')))setHash('');
 inspector.release();editing=null;waiting=null;confirmAction=null;modal.close();modal.innerHTML="";if(screen==='lab')focusLine();
}
modal.oncancel=e=>{e.preventDefault();closePopup()};
function ask(title,body,fn,label='Potvrdi'){
 confirmAction=fn;
 popup(title,`<p>${body}</p><div class="row">${btn('confirm',label,'','primary')}${btn('close','Odustani')}</div>`);
}
function nano(editor){
 editing=editor;
 popup('nano · '+editor.path,`<textarea id="pad" aria-label="Uređivanje datoteke" maxlength="65536" spellcheck="false" autocorrect="off" autocapitalize="none"></textarea>
 <span id="nanoStatus" role="status"></span><div class="row">${btn('saveNano','Spremi (Ctrl+O)','save','primary')}${btn('close','Zatvori (Ctrl+X)')}</div>`,true);
 const pad=$('#pad');pad.value=editor.text;pad.focus();
 pad.onkeydown=e=>{if(e.ctrlKey&&['o','x'].includes(e.key)){e.preventDefault();if(e.key==='o')saveNano();else closePopup()}};
}
function saveNano(){
 const raw=$('#pad').value;
 if(raw.length===65536&&!raw.endsWith('\n')){$('#nanoStatus').textContent='Ostavi jedno mjesto za kraj retka.';return}
 const val=raw&&!raw.endsWith('\n')?raw+'\n':raw;
 if(rec.log.length>=(isWork()?500:450)){$('#nanoStatus').textContent='Dosegnuta je granica radnji.';return}
 try{run('nano '+editing.path,[editing.path,editing.user,val]);editing.text=val;$('#pad').value=val;$('#nanoStatus').textContent='Datoteka je spremljena.'}catch(e){$('#nanoStatus').textContent=e.message}
}
function grade(){
 if(rec.result)return;
 const l=E.find(id);
 if(!isPaper())rec.examAnswers=[choice];
 if(!E.answered(l,rec.examAnswers))return;
 const prev=p.exams[id];
 rec.attempt=(prev?.count||0)+1;
 rec.result=E.grade(l,state,rec.examAnswers);
 const score=rec.result.score;
 p.exams[id]={count:rec.attempt,best:Math.max(score,prev?.best||0),last:score,first:prev?.first??score};
 save();closePopup();expanded=false;renderLab();$('#guide').scrollTop=0;
}
function finalQuestion(){
 waiting='grade';
 popup('Predaja izazova',`<p>Za svako ispunjeno pravilo dobivaš 18 bodova, a za zaključak još 10. Nakon predaje zaključava se ovaj pokušaj.</p>${quizHTML(lesson.quiz,'grade')}`);
}
let ex, prediction;
function experiment(phase){
 const l=ex;
 waiting=phase;
 const compared=phase!=='predict',done=phase==='conclusion';
 const arm=x=>{const s=fresh(l);return demo(s,l[x])};
 popup(l.title,`<p>${rich(l.intro)}</p>${compared?`<div class="arms"><div><h3>Pokus A</h3>${arm('a')}</div><div><h3>Pokus B</h3>${arm('b')}</div></div><p>Tvoje predviđanje · ${rich(l.options[prediction])}</p>`:'<p class="small">Prvo predvidi rezultat. Predviđanje se ne boduje.</p>'}
 ${done?`<h3>${choice===l.answer?'Točan zaključak':'Usporedi rezultate još jednom'}</h3><p>${rich(l.why)}</p>${btn('experiment','Ponovi pokus','reset')}`:quizHTML({...l,q:l.predict},phase)}`,true)
}


function download(name,content,type){
 const url=URL.createObjectURL(new Blob([content],{type}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),12000);
}
function offline(){
 const clean=document.documentElement.cloneNode(true);
 for(const key of ['#top','#main','#modal','#toast']){const el=clean.querySelector(key);el.replaceChildren();el.removeAttribute('open')}
 clean.querySelector('#toast').hidden=true;clean.querySelector('title').textContent='Linux Akademija';
 download(fileName+'.html','<!doctype html>\n'+clean.outerHTML,'text/html;charset=utf-8');
 toast('Preuzimanje je pokrenuto. Za prijenos rezultata izvezi i svoj JSON.');
}
function report(){
 const total=lessons.filter(l=>p.levels[l.id]);
 const summary=l=>{
  const r=p.levels[l.id];
  const hints=r.helps.filter(x=>x&1).length,sols=r.helps.filter(x=>x&2).length;
  return `<details><summary>${esc(l.id+' · '+l.title)} <b>${levelScore(l)} XP</b></summary>
  <p>Najviše riješenih zadataka ${r.max} / 5 · vođenje na Easy ${r.auto?.filter(Boolean).length||0} · natuknice ${hints} · postupci ${sols} · ponavljanja ${r.resets}</p>
  <p>Odgovori na pitanje ${r.answers.length}, prvi odgovor ${r.answers.length?r.answers[0]===l.quiz.answer?'točan':'netočan':'nije predan'}. ${r.passed?'Završeno na težini '+['Easy','Moderate','Hard'][r.passed-3]+'.':''}</p>
  <p>${l.tasks.map((t,i)=>r.attempts[i]?'Z'+(i+1)+' · '+r.attempts[i]+' naredbi':'').filter(Boolean).join(' / ')}</p>
  <pre>${esc(r.log.map(e=>e[0]).join('\n'))}</pre></details>`;
 };
 popup('Moj rad',`<div class="between"><b>${esc(p.name)}</b>${xp(sum(lessons)+' / 3800')}</div>
 <div class="reportgrid">${groups.map((g,i)=>`<div><b>${tracks[i]}</b><span>${completed(g)} / ${g.length} razina</span>${bar(completed(g),g.length)}${xp(sum(g))}</div>`).join('')}</div>
 <p class="small">Završene razine prate trenutačnu težinu. XP ostaje nakon ponavljanja i promjene težine. Bodovi prikazuju napredak uz dostupnu pomoć. Nisu školska ocjena ni potvrda samostalnog rada.</p>
 <div class="row btns">${btn('export','Izvezi JSON','download','primary')}${btn('import','Uvezi JSON','upload')}${btn('print','Ispis / PDF','print')}${btn('profile','Promijeni profil','user')}</div><input hidden type="file" id="importfile" accept=".json,application/json">
 <p class="small">Na zajedničkom računalu odaberi svoj profil prije rada. JSON profila uključuje sav rad i tekst iz uređivača. Za predaju pojedine vježbe ili provjere otvori njezin izvještaj. Koristi samo nastavne podatke.</p>
 <h3>Laboratorijske vježbe</h3>${W.courses.map(c=>`<h4>${c.title}</h4>`+workshops.filter(l=>l.subject===c.subject).map(l=>{
  const z=workSummary(l);
  return val(W.code(l.id)+' · '+l.ref+' · '+l.title,z?z.i+'/12 · '+W.score(z)+' / 100':p.work[l.id]?'Provjeri zapis':'Bez pokušaja');
 }).join('')).join('')}
 <h3>Provjere i izazovi</h3>${[...A.assessments,...challenges].map(l=>{const r=p.exams[l.id];return val(l.id+' · '+l.title,r?'Prvi '+r.first+' · zadnji '+r.last+' · najbolji '+r.best+' / 100 · pokušaja '+r.count:'Bez predaje')}).join('')}
 <h3>Rad po razinama</h3>${total.length?total.map(summary).join(''):'<p>Pokreni prvu razinu da se ovdje prikaže napredak.</p>'}
 <div class="row btns">${btn('offline','Preuzmi simulator za offline rad','download')}</div>`,true);
 $('#importfile').onchange=importWork;
}
function profile(){
 popup('Profil učenika',`<p>Trenutačni profil · <b>${esc(p.name)}</b></p><p>Za odvojeni rad upiši svoje ime ili oznaku koju ti je dao nastavnik. Istom oznakom možeš nastaviti u ovom pregledniku.</p>
 <form id="userform"><label>Ime i prezime ili oznaka<input required maxlength="54" id="username" autocomplete="off" placeholder="Oznaka učenika"></label>
 <div class="row btns"><button class="primary">Otvori profil</button>${btn('guest','Radi kao gost')}</div></form>
 <p class="small">Podaci se spremaju na ovom uređaju. Profil nema lozinku i dostupan je drugim korisnicima istog preglednika koji znaju oznaku. Gost je zajednički. Prije promjene računala izvezi JSON kroz Moj rad.</p>`);
 $('#userform').onsubmit=e=>{
  e.preventDefault();const name=$('#username').value.trim().replace(/\s+/g,' ');
  if(!name||name.toLowerCase()==='gost'){const field=$('#username');field.setCustomValidity('Upiši vlastitu oznaku ili odaberi rad kao gost.');field.reportValidity();field.oninput=()=>field.setCustomValidity('');return}
  switchTo(profileKey(name),name);
 };
 $('#username').focus();
}
const profileKey=name=>'user-'+name.toLocaleLowerCase('hr').normalize('NFC');
function switchTo(k,name){
 closePopup();load(k,name);showProfileWork();toast('Aktivni profil · '+p.name);
}
function showProfileWork(){
 if(screen==='lab'&&(isWork()||isExam()))openLab(id);
 else if(screen==='exams')exams();
 else if(screen==='workshops')workList();
 else home();
}
function validate(data,replayWork=true){
 const assert=c=>{if(!c)throw Error('Neispravna kopija')};
 const num=(x,min=0,max=1000000)=>Number.isInteger(x)&&x>=min&&x<=max;
 const array=(xs,fn,lim=5)=>Array.isArray(xs)&&xs.length<=lim&&xs.every(x=>x===null||fn(x));
 assert(data.format==='LA1'&&typeof data.name==='string'&&data.name.trim()&&data.name.length<=54&&num(data.track,0,2)&&num(data.depth,3,5));
 assert(array(data.last,x=>!!byId(x),3));
 const copy=blank(data.name);copy.last=data.last;copy.depth=data.depth;copy.track=data.track;
 for(const [k,r] of Object.entries(data.levels)){
  assert((k==='free'||byId(k)&&!k.startsWith('W'))&&num(r.max,0,5)&&num(r.passed,0,r.max)&&(!r.passed||r.passed>=3)&&num(r.resets)&&Array.isArray(r.log)&&r.log.length<=450);
  assert(array(r.helps,x=>num(x,0,3))&&array(r.attempts,x=>num(x))&&array(r.answers,x=>num(x,0,5),1000)&&(!r.auto||array(r.auto,x=>typeof x==='boolean')));
  for(const e of r.log)assert(Array.isArray(e)&&typeof e[0]==='string'&&e[0].length<=2048&&num(e[1],3,5)&&(e.length===2||e.length===5&&e.slice(2).every(t=>typeof t==='string'&&t.length<=65536)&&e[0]==='nano '+e[2]));
  const exam=E.find(k);
  if(exam){
   if(r.examAnswers!==undefined)assert(Array.isArray(r.examAnswers)&&r.examAnswers.length===exam.questions.length&&exam.questions.every((q,i)=>r.examAnswers[i]===null||E.validChoice(q,r.examAnswers[i])));
   if(r.marks!==undefined)assert(Array.isArray(r.marks)&&r.marks.length===exam.tasks.length&&r.marks.every(x=>typeof x==='boolean'));
   if(r.note!==undefined)assert(typeof r.note==='string'&&r.note.length<=1200);
   if(r.result){
    assert(num(r.result.score,0,100)&&Array.isArray(r.result.tests)&&r.result.tests.length===exam.tasks.length&&r.result.tests.every(v=>typeof v==='boolean')&&typeof r.result.quiz==='boolean');
    if(!exam.short||r.attempt!==undefined){
     const verified=E.read(exam,r);
     if(replayWork){
      const {trail,lesson,i,...result}=E.replay(exam,verified,simulate);
      r.result=result;
     }
    }
   }else assert(r.attempt===undefined);
  }else assert(!r.result);
  copy.levels[k]=r;
 }
 for(const [k,t] of Object.entries(data.exams)){
  assert(E.find(k)&&num(t.count)&&[t.first,t.last,t.best].every(x=>num(x,0,100)));
  copy.exams[k]=t;
 }
 for(const [k,r] of Object.entries(data.work||{})){
  const l=workshops.find(l=>l.id===k);assert(l);W.validate(r,assert);
  if(replayWork)W.replay(l,r,simulate);
  copy.work[k]={log:r.log,helps:r.helps,note:r.note,resets:r.resets,backtracks:r.backtracks};
 }
 return copy;
}
async function importWork(e){
 const f=e.target.files[0];if(!f)return;
 try{
  if(f.size>30000000)throw Error();
  const data=validate(JSON.parse(await f.text()));
  if(data.name.toLowerCase()!==p.name.toLowerCase()){popup('Drugi profil',`<p>Otvori profil pod kojim je kopija izvezena pa ponovno odaberi datoteku.</p>${btn('profile','Otvori profil','user')}`);return}
  ask('Učitaj kopiju?','Kopija za profil '+esc(data.name)+' zamijenit će njegov sadašnji rad na ovom uređaju.',()=>{p=data;save();showProfileWork();toast('Kopija je učitana.')},'Učitaj');
 }catch{popup('Uvoz nije uspio','<p>Odaberi valjanu JSON kopiju Linux Akademije do 30 MB. Postojeći rad ostao je sačuvan.</p>'+btn('report','Moj rad','chart'))}
}
function changeDepth(d){
 p.depth=d;save();
 if(screen==='lab'){tip=0;notice='';wrong=false;choice=-1;renderLab()}else home(true);
}
function help(name){
 inspector.manual(typeof name==='string'&&A.manual[name]?name:'');
}
function about(){
 popup('O Linux Akademiji',`<p>Od prve naredbe do sigurnosti sustava. Svaka razina ima vlastiti simulirani Ubuntu. Slobodni terminal čuva zaseban radni prostor.</p>
 <h3>Kako učiti</h3><p>Pročitaj cilj i pogledaj primjer u zasebnoj simulaciji. Zatim samostalno upiši naredbe. Stanje datoteka, računa, procesa i diskova možeš pratiti uz terminal. Za usporedbu na početnoj stranici pokreni pokus A/B za svaku putanju.</p>
 <p>Easy daje tri zadatka uz vođenje. Moderate dodaje četvrti zadatak i nudi pomoć na zahtjev. Hard dodaje peti zadatak i pomoć nakon prve naredbe. Svaki zadatak donosi 20 XP samo jednom. Točan završni odgovor potvrđuje razinu.</p>
 <h3>Što se promijenilo?</h3><p>Vježbe su poredane po razredima. U 3. razredu kreni od OS1, a u 4. od SIS1. Stare poveznice i spremljeni radovi i dalje vrijede.</p><p>Gumb Promjene prikazuje posljednjih 25 radnji u odabranom terminalu. Usporedi stanje prije i poslije naredbe te pogledaj međuispise cjevovoda. U Priručniku možeš isprobati svaku naredbu u zasebnoj simulaciji.</p>
 <h3>Vježbe za dvosat</h3><p>Izvedi oba pokusa u vlastitom terminalu. Usporedi dokaze, primijeni postupak na novom primjeru i pronađi kvar. U izborniku Izvještaj dodaj zaključak i preuzmi rad za nastavnika u JSON obliku. Nastavnički pregled dostupan je na popisu vježbi. Bodovi za vježbe vode se odvojeno od XP-a.</p>
 <h3>Provjere</h3><p>Za jedan školski sat odaberi zadanu inačicu A ili B. Ponuđene oznake uz zadatke služe samo za praćenje. Zaključi pokušaj, pregledaj rezultat i preuzmi rad za nastavnika. Vrijeme predaje dogovaraš s nastavnikom. U terminalu možeš otvoriti priručnik naredbom <code>man ls</code>.</p>
 <h3>Granice simulacije</h3><p>Naredbe rade samo nad nastavnim podacima u pregledniku. Ovdje su prijave bez lozinke, promjene grupa vrijede odmah i dio se neuspjelih radnji poništava. Podržane su odabrane opcije, obične tekstualne datoteke i ograničene skripte. Mreža, servisi, arhive i šifriranje samo su modeli. Rezultati se mogu lokalno mijenjati.</p>
 <p>Za rad bez mreže spremi HTML i otvori ga u pregledniku. Rezultate zasebno prenesi kroz Moj rad.</p>${btn('offline','Preuzmi HTML','download','primary')}`);
}
function keys(){
 const k=$('#keys');k.hidden=!k.hidden;
 if(!k.hidden)k.innerHTML=['Tab','↑','↓','/','~','-','_','|','>','<','*','$',"'",'"','?'].map((v,i)=>btn('key:'+i,esc(v),'','')).join('');
}
function setHash(key){
 try{
  if(!window.location||window.location.hash===(key?'#'+key:''))return;
  window.history.replaceState(null,'',window.location.href.split('#')[0]+(key?'#'+key:''));
 }catch{/* An offline document may disallow URL changes. */}
}
function workSummary(l){
 if(!p.work[l.id])return null;
 try{return W.replay(l,p.work[l.id],simulate).z}catch{return null}
}
function workList(){
 screen='workshops';id='';setHash('vjezbe');header();
 document.title='Laboratorijske vježbe · Linux Akademija';main.className='wrap';
 main.innerHTML=workUI.catalog(workSummary,filter)+foot();scrollTo(0,0);
}
function showTeacher(){
 teacherBack=screen==='exams'?'exams':'workshops';
 screen='teacher';id='';setHash('nastavnik');header();teacher.clear();
 document.title='Nastavnički pregled · Linux Akademija';main.className='wrap';
 teacher.render();scrollTo(0,0);
}
function submitCopy(){
 const entry=$('#studentMark'),feedback=$('#saveResult');
 try{
  const json=A.Submissions.serialize(id,rec,entry.value,version);
  const pkg=JSON.parse(json);
  const name='Rad_'+W.code(id)+'_'+pkg.student.replace(/[^\p{L}\d_-]/gu,'_')+'.json';
  download(name,json,'application/json');
  feedback.className='ok';feedback.textContent='Preuzimanje je pokrenuto. Za predaju priloži datoteku '+name+'.';
 }catch(e){feedback.className='bad';feedback.textContent=e.message;entry.focus()}
}
function workAnswer(){
 const step=W.gate(ws);
 if(choice<0||!['prediction','compare','finish'].includes(step))return;
 if(rec.log.length>=550){toast('Dosegnuta je granica radnji. Preuzmi izvještaj.');return}
 const event={step,choice};
 const ok=W.quiz(ws,event,rec.log.length+1);
 rec.log.push(event);wrong=!ok;choice=-1;tip=0;
 notice=!ok?'':step==='prediction'?'Predviđanje je spremljeno.':step==='compare'?'Točan zaključak! +10 bodova':'Točan odgovor! +10 bodova';
 save();drawGuide();drawConsole();$('#guide').scrollTop=0;
 if(ok&&W.gate(ws)==='task'&&window.innerWidth>830)focusLine();
}
function networkPanel(s){
 let hosts=[];
 try{hosts=A.hostRows(s,s.user)}catch{}
 const hostTable=`<details ${id==='W14'||['getent','ping','ip'].includes(audit.at(-1)?.cmd)?'open':''}><summary>Imena na poslužitelju</summary>
 <p>Za naredbe <code>getent hosts</code> i <code>ping</code> poslužitelj traži ime u <code>/etc/hosts</code>. Ako se ime ponavlja, model uzima prvi zapis.</p>
 ${hosts.slice(0,20).map(h=>val(h.address,h.names.join(' · '))).join('')||'<small>Nema dostupnih zapisa.</small>'}
 ${hosts.length>20?'<small>Prvih 20 zapisa. U terminalu pročitaj cijelu datoteku.</small>':''}
 <p>Usporedi s očekivanim adresama. Lokalna povratna adresa je <code>127.0.0.1</code>, poslužitelj je na <code>192.168.56.20</code>, a pristupnik na <code>192.168.56.1</code>. Virtualni klijent ima zasebno zadano ime poslužitelja.</p></details>`;
 const service=(name,label)=>{
  const t=A.networkCheck(s,name);
  return `<section class="port">
   <div class="between"><b>${label} · ${t.port}/tcp</b><span class="${t.reachable?'ok':'bad'}">${t.reachable?'Dostupno':!t.allowed?'Blokirano':'Odbijeno'}</span></div>
   <div>${name} ${t.active?'radi':'ne radi'}. ${esc(t.reason)}</div>
  </section>`;
 };
 return `<div class="lan"><span>${icon('term')}Klijent<small>192.168.56.10</small></span><i></i><span>${icon('shield')}UFW</span><i></i><span>${icon('term')}Ubuntu<small>192.168.56.20</small></span></div>
 ${hostTable}<h4>Pristup s klijenta</h4>
 ${service('apache2','HTTP')}${service('ssh','SSH')}${service('smbd','SMB')}
 <details open><summary>Provjera veze</summary><p>Usporedi što vidi sam poslužitelj i što vidi klijent s druge strane vatrozida.</p>
 <pre>curl http://localhost\nklijent curl http://ubuntu</pre>
 <small>Oznaka <code>klijent</code> postoji samo u simulatoru. Oba su računala virtualna.</small></details>`;
}

function action(a,k){
 switch(a){
 case 'home':home();break;
 case 'workshops':filter='all';workList();break;
 case 'teacher':showTeacher();break;
 case 'filterLab':filter=k;workList();break;
 case 'saveForClass':submitCopy();break;
 case 'phases':popup('Tijek vježbe',workUI.phases(ws),true);break;
 case 'evidence':popup('Ispisi iz tvojih pokusa',workUI.compare(ws),true);break;
 case 'workDemo':popup('Primjer u zasebnoj simulaciji',workUI.sample(ws),true);break;
 case 'workAnswer':workAnswer();break;
 case 'whint':case 'wsolution':{
  if(a==='wsolution'&&!ws.attempts[n]){toast('Prvo samostalno pokušaj ili pogledaj natuknicu.');break}
  const index=a==='whint'?1:2;tip=tip===index?0:index;rec.helps[n]=(rec.helps[n]||0)|index;save();drawGuide();break}
 case 'undoWork':ask('Vrati zadnji potvrđeni korak?','Odbacit ćeš samo radnje nakon zadnje potvrde. Već riješeni zadaci, bilješka i podaci o pomoći ostaju.',()=>{rec.log.length=ws.checkpoint;rec.backtracks++;openLab(id)},'Vrati korak');break;
 case 'prepareExam':{
  const group=E.groups.find(g=>g.id===k);
  popup('Priprema za provjeru · '+k,`<p>Za obje inačice vrijede isti ishodi. Otvori razinu za uvježbavanje. Za povratak odaberi Provjere.</p><div class="stack">${group.prep.map(key=>btn('study:'+key,key+' · '+esc(byId(key).title),'book')).join('')}</div>`);break}
 case 'study':closePopup();openLab(k);break;
 case 'shareExam':{
  const url='https://zljix.github.io/linux-akademija/#'+k;
  popup('Poveznica na '+k,`<p>Ova poveznica otvara odabranu inačicu u profilu učenika. Kopiraj je u upute za provjeru.</p><input readonly id="examURL" aria-label="Poveznica" value="${esc(url)}">${btn('close','Zatvori')}`);
  $('#examURL').select?.();break}
 case 'paperQuestions':{
  if(rec.result)break;
  popup(id+' · Pitanja i predaja',examUI.questions(lesson,rec),true);
  const el=$('#notes');el.value=rec.note;
  el.oninput=()=>{rec.note=el.value;save()};break}
 case 'lockExam':
  if(!rec.result&&E.answered(lesson,rec.examAnswers))
   ask('Zaključi pokušaj?','Nakon zaključavanja više ne možeš mijenjati naredbe, odgovore ni osvrt u ovom pokušaju. Za predaju nastavniku preuzmi JSON i predaj ga prema uputama.',grade,'Zaključi');
  break;
 case 'worksheet':{
  if(isExam()){
   if(!rec.attempt||!rec.result)break;
   const z=E.replay(E.find(id),rec,simulate);
   popup('Izvještaj o provjeri',examUI.report(z,rec,p.name,true,version),true);break
  }
  popup('Izvještaj o vježbi',workUI.report(ws,rec,p.name,true),true);
  const el=$('#notes');el.value=rec.note;
  el.oninput=()=>{rec.note=el.value;save()};break}
 case 'saveSheet':{
  const name=$('#studentMark')?.value?.trim().replace(/\s+/g,' ')||p.name;
  const html=isExam()?examUI.documentFor(E.replay(E.find(id),rec,simulate),rec,name,version):workUI.documentFor(ws,rec,name,version);
  download(fileName+'_'+W.code(id)+'_'+name.replace(/[^\p{L}\d_-]/gu,'_')+'.html',html,'text/html;charset=utf-8');break}
 case 'free':openLab('free');break;
 case 'exams':exams();break;
 case 'profile':profile();break;
 case 'guest':switchTo('guest','Gost');break;
 case 'open':openLab(k);break;
 case 'close':closePopup();break;
 case 'confirm':{const fn=confirmAction;closePopup();fn?.();break}
 case 'report':report();break;
 case 'about':about();break;
 case 'offline':offline();break;
 case 'track':p.track=+k;save();home(true);break;
 case 'print':window.print();break;
 case 'export':if(new Blob([JSON.stringify(p)]).size>30000000)toast('Kopija prelazi 30 MB i prevelika je za uvoz. Preuzmi i pojedinačne radove.');download(fileName+'_'+p.name.replace(/[^\p{L}\d_-]/gu,'_')+'.json',JSON.stringify(p),'application/json');break;
 case 'import':$('#importfile').click();break;
 case 'theory':theory=!theory;drawGuide();break;
 case 'demo':popup('Riješeni primjer',`<p>${rich(lesson.intro)}</p>${demo(fresh(lesson),lesson.example.split('\n'))}<p>${rich(lesson.explain)}</p><p class="small">Primjer se izvodi odvojeno od tvog rada.</p>${btn('close','Vježbaj u terminalu','term','primary')}`);break;
 case 'hint':case 'solution':{
  if(p.depth===5&&!rec.attempts[n]){toast('Prvo pokušaj samostalno.');return}
  const index=a==='hint'?1:2;tip=tip===index?0:index;rec.helps[n]=(rec.helps[n]||0)|index;save();drawGuide();break}
 case 'reset':
  if(isWork()){
   ask('Ponovi vježbu?','Brišu se bodovi, bilješka i radnje samo ove vježbe. Ako ih želiš sačuvati, najprije preuzmi izvještaj ili izvezi JSON.',()=>{p.work[id]={...W.record(),resets:rec.resets+1};openLab(id)},'Počni iznova');break;
  }
  ask('Vrati početno stanje?',isExam()?'Naredbe, odgovori i osvrt iz ovog pokušaja bit će uklonjeni. Ostaju sažeti rezultati. Za predaju najprije preuzmi rad.':'Naredbe i promjene u ovoj simulaciji bit će uklonjene. Osvojeni XP i prijašnji uspjesi ostaju.',()=>{
  rec.log=[];rec.solved=0;rec.resets++;delete rec.result;
  if(isExam()){delete rec.examAnswers;delete rec.attempt;delete rec.marks;rec.note=''}
  openLab(id)
 },'Počni iznova');break;
 case 'pick':choice=+k;wrong=false;
  if(waiting==='grade')finalQuestion();else if(waiting)experiment(waiting);else drawGuide();
  break;
 case 'answer':
  if(rec.answers.length<1000)rec.answers.push(choice);
  wrong=choice!==lesson.quiz.answer;
  if(!wrong)rec.passed=Math.max(rec.passed,p.depth);
  notice='';save();drawGuide();$('#guide').scrollTop=0;break;
 case 'harder':changeDepth(p.depth+1);break;
 case 'submitExam':choice=-1;wrong=false;finalQuestion();break;
 case 'grade':grade();break;
 case 'experiment':ex=A.experiments[p.track];choice=-1;wrong=false;experiment('predict');break;
 case 'predict':prediction=choice;choice=-1;experiment('compare');break;
 case 'compare':experiment('conclusion');break;
 case 'view':view=k;drawView();break;
 case 'parent':folder=A.parent(folder);selected='';drawView();break;
 case 'node':if(!A.can(state,folder,1)){toast('Za prolazak kroz direktorij potrebna je dozvola x.');break}selected=nodes[+k];if(state.fs[selected].type==='dir')folder=selected;drawView();break;
 case 'changes':inspector.history(audit);break;
 case 'help':help();break;
 case 'manualPick':inspector.select(k);break;
 case 'manualDemo':inspector.runExample();break;
 case 'showChange':inspector.show(+k);break;
 case 'expand':{const text=$('#line').value;expanded=!expanded;renderLab();$('#line').value=text;focusLine();break}
 case 'saveNano':saveNano();break;
 case 'keys':keys();break;
 case 'key':{
  const el=$('#line');focusLine();
  if(k==='0')completeLine();
  else if(+k<3)keyDown({key:k==='1'?'ArrowUp':'ArrowDown',preventDefault(){},target:el});
  else el.setRangeText($('#keys').children[+k].textContent,el.selectionStart,el.selectionEnd,'end');
  break}
 default:if(screen==='teacher')teacher.action(a,k);
 }
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-a]');
 if(!button)return;
 e.preventDefault();action(...button.dataset.a.split(':'));
});
function selectionChanged(e){
 const t=e.target;
 if(t.id==='depth'){changeDepth(+t.value);return}
 if(!isPaper()||rec.result)return;
 if(t.dataset.mark!==undefined){
  rec.marks[+t.dataset.mark]=t.checked;
  $('#markCount').textContent=rec.marks.filter(Boolean).length+' / '+lesson.tasks.length;save();
 }else if(t.dataset.question!==undefined){
  rec.examAnswers[+t.dataset.question]=+t.value;
  $('#lockExam').disabled=!E.answered(lesson,rec.examAnswers);save();
 }
}
document.addEventListener('change',selectionChanged);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded&&!modal.open&&screen==='lab')action('expand')});
let resumed='guest';
try{const key=sessionStorage.getItem(profiles+'active');if(key&&get(key))resumed=key}catch{}
load(resumed);
function route(){
 const key=window.location?.hash.slice(1);
 if(key==='vjezbe'){filter='all';workList()}
 else if(key==='nastavnik')showTeacher();
 else if(key==='prirucnik'||key?.startsWith('man/')){
  const name=key.startsWith('man/')?key.slice(4):'';
  home();setHash(key);help(name);
 }
 else if(key==='provjere')exams();
 else if(E.find(key))openLab(key);
 else{
  const lab=workshops.find(l=>l.id===key||W.code(l.id)===key);
  if(lab)openLab(lab.id);
  else home();
 }
}
window.addEventListener?.('hashchange',()=>{
 if(modal.open){
  closePopup(true);
  if(modal.open){setHash(isWork()||isExam()?W.code(id):'');return}
 }
 route();
});
route();
})();
