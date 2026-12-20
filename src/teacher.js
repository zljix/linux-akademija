/* Offline teacher review. No access to local profiles or browser storage. */
(() => {
 'use strict';
 const A=globalThis.LA,W=A.Work,E=A.Exam,S=A.Submissions;
 A.teacherView=({main,$,esc,btn,sq,icon,workUI,examUI,simulate,version,popup,ask,download,toast})=>{
  const limit=120,bytes=30000000;
  let rows=[],failures=[],workshop='',status='',demo=false,token=0,busy=false,repeated=0;
  const clear=()=>{token++;rows=[];failures=[];workshop='';status='';demo=false;busy=false;repeated=0};
  const overview=()=>S.overview(rows,workshop,status);
  const title=l=>(l.phases?'Vježba '+W.code(l.id):l.subject+' · '+l.id)+' · '+l.title;
  const option=(id,t,selected)=>`<option value="${id}" ${selected===id?'selected':''}>${esc(t)}</option>`;
  const stat=(v,t)=>`<div><b>${v}</b><span>${t}</span></div>`;
  const files=()=>`<input type="file" id="classFiles" multiple hidden accept=".json,application/json">
    ${btn('readFiles',rows.length?'Dodaj radove':'Učitaj radove','upload','primary')}`;
  const notes=()=>`<details class="instructions"><summary>Kako zadati rad i prikupiti predaje</summary>
   <ol><li>Otvori dvosat ili inačicu provjere i podijeli poveznicu s učenicima. Za provjeru svakom učeniku zadaj samo jednu inačicu, A ili B. Svaki učenik na zajedničkom računalu treba odabrati svoju oznaku profila.</li>
   <li>Učenik nakon završetka rada otvara <b>Izvještaj</b> i odabire <b>Preuzmi rad za nastavnika</b>. Spremljenu datoteku, primjerice <code>Rad_OS1_3A07.json</code>, predaje dogovorenim putem, primjerice u Loomenu.</li>
   <li>Spremi predaje na računalo i po potrebi raspakiraj ZIP. Odaberi više JSON datoteka odjednom. Svaki se rad ponovno izvodi na zasebnom virtualnom računalu. Kopije cijelog profila i HTML izvještaji ne uvoze se u ovaj pregled.</li>
   <li>Otvori pojedini rad za provjeru naredbi i obrazloženja. Po potrebi izvezi sažetak u CSV. Učitavaj jedan razred odjednom.</li></ol>
   <p>Za pregled vrijedi ograničenje od ${limit} radova, najviše 5 MB po datoteci i 30 MB ukupno. Za lokalne datoteke možeš učenicima zadati oznaku vježbe iz popisa umjesto poveznice.</p></details>`;
  const empty=()=>`<section class="sheet intake">
    <div class="intakeicon">${icon('upload')}</div><h2>Učitaj predaje jednog razreda</h2>
    <p>Odaberi učeničke radove u formatu JSON. Možeš kombinirati dvosate, provjere i kratke izazove. Pregledat ćeš zadatke, korištenu pomoć i zaključke, a bodovi će se izračunati ponovnim izvođenjem svakog rada.</p>
    <div class="row">${files()}${btn('sampleClass','Primjer dvosata','play')}${btn('sampleTest','Primjer provjere A i B','play')}</div>
    <small>Datoteke se obrađuju samo u ovoj kartici. Ne mijenjaju učeničke profile.</small></section>`;
  const summary=(d)=>{
   const len=d.accepted.length;
   return `<div class="classStats">
    ${stat(len,'U sažetku') }${stat(d.done+' / '+len,'Završeno')}
    ${stat(len?d.average.toLocaleString('hr',{maximumFractionDigits:1})+' / 100':'—','Prosjek bodova')}
    ${stat(d.accepted.filter(r=>!r.z.lesson.short&&!r.note).length,'Bez osvrta')}</div>`;
  };
  const diagnostics=d=>{
   if(!workshop||!d.accepted.length)return '';
   if(d.accepted[0].kind==='exam')return examUI.diagnostics(d.accepted);
   const l=A.workshops.find(l=>l.id===workshop);
   const detail=(a,b)=>a+' / '+b;
   const compare=d.accepted.filter(r=>r.z.compare.length);
   const last=d.accepted.filter(r=>r.z.finish.length);
   const attempts=d.accepted.map(r=>r.z);
   return `<details class="sheet diagnostic"><summary>Pregled po zadacima · ${esc(l.title)}</summary>
    <p>Točna prva usporedba <b>${detail(compare.filter(r=>r.z.compare[0]===l.predict.answer).length,compare.length)}</b> · Točan prvi završni odgovor <b>${detail(last.filter(r=>r.z.finish[0]===l.finish.answer).length,last.length)}</b>. Uključeni su samo radovi s odgovorom na to pitanje.</p>
    ${d.pending.size?`<p>Posljednji otvoreni koraci u nedovršenim radovima</p><div class="stoplist">${[...d.pending.entries()].map(([k,v])=>`<span>${esc(k)} · ${v}</span>`).join('')}</div>`:''}
    <p class="small">Brojčani pregled prikazuje radove iz odabranog sažetka. Jedan rad može uključivati i natuknicu i postupak za isti zadatak.</p>
    <div class="tablebox"><table><thead><tr><th>Zadatak</th><th>Riješeno</th><th>Natuknica</th><th>Postupak</th></tr></thead><tbody>
    ${Array.from({length:12},(_,i)=>`<tr><th scope="row">${i+1}. ${esc(W.problem(l,i).goal).replaceAll(String.fromCharCode(96),'')}</th>
      <td>${attempts.filter(z=>z.i>i).length} / ${attempts.length}</td>
      <td>${d.accepted.filter(r=>r.rec.helps[i]&1).length}</td>
      <td>${d.accepted.filter(r=>r.rec.helps[i]&2).length}</td></tr>`).join('')}
    </tbody></table></div></details>`;
  };
  const table=d=>`<div class="sheet results"><div class="filters">
   <label>Vrsta rada<select id="chooseLab">${option('','Svi radovi',workshop)}
    ${demo&&rows.some(r=>r.kind==='exam')?option('DEMO','Primjer · A i B · Priprema poziva',workshop)+['A','B'].map(v=>option('DEMO'+v,'Primjer · '+v,workshop)).join(''):''}
    ${E.groups.filter(g=>rows.some(r=>r.z.lesson.set===g.id)).map(g=>option(g.id,g.id+' · A i B · '+g.title,workshop)).join('')}
    ${[...A.assessments,...E.short,...A.workshops].filter(l=>rows.some(r=>r.id===l.id)).map(l=>option(l.id,title(l),workshop)).join('')}</select></label>
   <label>Prikaz<select id="chooseStatus">${[['','Svi radovi'],['partial','U tijeku'],['complete','Završeni'],['noNote','Bez osvrta'],['conflict','Više verzija']].map(([id,t])=>option(id,t,status)).join('')}</select></label>
   <button class="secondary" data-a="classCsv" ${d.accepted.length?'':'disabled'}>${icon('download')}Izvezi CSV (${d.accepted.length})</button></div>
   ${d.conflicts?`<div class="warning">Više verzija za istog učenika i rad, uključujući inačice A i B · ${d.conflicts}. Izostavljene su iz sažetka i CSV-a. Prikaži sve radove, usporedi ih i ukloni višak iz prikaza. Izvorne datoteke ostaju sačuvane.</div>`:''}
   ${d.visible.length?`<div class="tablebox"><table aria-label="Učitani radovi"><thead><tr><th>Oznaka učenika</th><th>Rad</th><th>Zadaci</th><th>Bodovi</th><th>Pomoć</th><th>Osvrt</th><th>Detalji</th></tr></thead>
    <tbody>${d.visible.map(r=>{
     const i=rows.indexOf(r);
     return `<tr><th scope="row">${esc(r.student)}${d.conflict(r)?'<span class="duplicate">Više verzija</span>':''}<small>${esc(r.file)}</small></th>
      <td><b>${r.kind==='exam'?r.id+' · '+r.z.lesson.subject:'Vježba '+W.code(r.id)}</b><small>${esc(r.z.lesson.title)}</small></td>
      <td>${r.z.i} / ${r.kind==='exam'?r.z.tests.length:12}<small class="${r.done?'ok':''}">${r.done?'Završeno':'U tijeku'}</small></td><td><b class="points">${r.score} / 100</b></td>
      <td>${r.kind==='exam'?'—':'N '+r.hints+' · P '+r.solutions}</td><td>${r.z.lesson.short?'—':r.note?'Upisan':'Nedostaje'}</td>
      <td><div class="row">${btn('inspect:'+i,'Pregledaj','','quiet')}${sq('dismiss:'+i,'cross','Ukloni rad iz prikaza')}</div></td></tr>`;
     }).join('')}</tbody></table></div>`:'<p>Nema radova za odabrane filtre.</p>'}
   <p class="small">N označava broj zadataka s natuknicom, P broj zadataka s prikazanim postupkom. Provjere i izazovi nemaju natuknice ni postupke. Osvrt pregledava nastavnik. Kratki izazovi nemaju polje za osvrt.</p></div>`;
  function render(){
   const d=overview();
   main.innerHTML=`<div class="teacher">
    <div class="between classTop"><div><div class="kicker">Linux Akademija · ${version}</div><h1>Nastavnički pregled</h1></div>
    ${rows.length?`<div class="row">${demo?'':files()}${btn('clearClass',demo?'Zatvori primjer':'Očisti pregled','reset')}</div>`:''}</div>
    ${demo?'<div class="success">Primjer s izmišljenim podacima. Zatvori primjer prije učitavanja učeničkih radova.</div>':''}
    ${failures.length?`<details class="warning" open><summary>Neučitane datoteke · ${failures.length}</summary>${failures.map(v=>`<div>${esc(v)}</div>`).join('')}</details>`:''}
    ${repeated?`<p class="small">Preskočene istovjetne kopije · ${repeated}</p>`:''}
    ${rows.length?summary(d)+table(d)+diagnostics(d)+`<p class="small">${workshop?'':'Odaberi rad ili par inačica A i B za analizu po zadacima. '}CSV obuhvaća odabrane radove iz sažetka. Rezultati uključuju i nedovršene radove ako ih prikazuješ.</p>`:empty()}
    ${notes()}<p class="small">Zapisi se mogu uređivati. Provjeri učenikovo obrazloženje i izvođenje prije ocjenjivanja. Odlaskom iz pregleda briše se ovaj popis iz memorije kartice. Datoteke ostaju na računalu.</p>
    </div>`;
   if(rows.length){
    $('#chooseLab').onchange=e=>{workshop=e.target.value;render()};
    $('#chooseStatus').onchange=e=>{status=e.target.value;render()};
   }
   if(!demo)$('#classFiles').onchange=e=>read(Array.from(e.target.files));
  }
  function insert(text,file,size){
   const row=S.evaluate(text,simulate);row.file=file;row.size=size;
   if(!S.ingest(rows,row)){repeated++;return false}
   return true;
  }
  async function read(files){
   if(busy||demo||!files.length)return;
   failures=[];repeated=0;
   if(files.length>limit){failures.push('Odaberi najviše '+limit+' datoteka odjednom.');render();return}
   const mark=++token;
   busy=true;
   // Hide prior controls during reads. Leaving the page invalidates mark.
   main.innerHTML='<section class="sheet intake"><h2>Provjera predaja</h2><p id="classLoading" role="status"></p></section>';
   let used=rows.reduce((n,r)=>n+r.size,0);
   for(const [i,f] of files.entries()){
    if(token!==mark)return;
    $('#classLoading').textContent='Provjeravam rad '+(i+1)+' od '+files.length;
    try{
     if(!/\.json$/i.test(f.name))throw Error('Odaberi JSON rad.');
     if(f.size>S.maxSize)throw Error('Datoteka je veća od 5 MB.');
     if(rows.length>=limit||f.size+used>bytes)throw Error('Ograničenje pregleda je 120 radova i 30 MB ukupno.');
     const raw=await f.text();
     if(token!==mark)return;
     if(insert(raw,f.name,f.size))used+=f.size;
    }catch(err){
     if(token!==mark)return;
     failures.push(f.name+' · '+err.message);
    }
   }
   if(token!==mark)return;
   workshop='';status='';busy=false;render();
  }
  // The public demo uses a separate exercise so it never reveals an exam solution.
  function sampleTest(){
   clear();demo=true;workshop='DEMO';
   for(const [j,end] of [5,7,8,6].entries()){
    const variant=j%2?'B':'A',dept=j%2?'Glazba':'Sport',id='DEMO'+variant;
    const commands=['mkdir '+dept,'mkdir '+dept+'/Foto','mkdir '+dept+'/Tekst','touch '+dept+'/Foto/popratno.txt',
     'echo '+dept+' > '+dept+'/naslov.txt','cp '+dept+'/naslov.txt '+dept+'/Tekst/kopija.txt',
     'echo Petak > '+dept+'/dan.txt','cat '+dept+'/naslov.txt '+dept+'/dan.txt > '+dept+'/poziv.txt'];
    const tasks=[
     ['Radna mapa',dept],['Mapa za fotografije',dept+'/Foto'],['Mapa za tekst',dept+'/Tekst'],
     ['Prazna datoteka',dept+'/Foto/popratno.txt',''],['Naslov',dept+'/naslov.txt',dept+'\n'],
     ['Kopija naslova',dept+'/Tekst/kopija.txt',dept+'\n'],['Dan održavanja',dept+'/dan.txt','Petak\n'],
     ['Sastavljanje poziva',dept+'/poziv.txt',dept+'\nPetak\n']
    ].map(([skill,key,value])=>({skill,goal:value===undefined?'Izradi mapu `'+key+'`.':value?'U `'+key+'` spremi tekst\n'+value.trim():'Izradi praznu datoteku `'+key+'`.',
     check:s=>{const f=s.fs['/home/ucenik/'+key];return value===undefined?f?.type==='dir':f?.type==='file'&&f.text===value}}));
    const questions=[
     {q:'Čime provjeravaš sadašnji direktorij?',options:['pwd','whoami','date'],answer:0,why:'pwd ispisuje apsolutnu putanju radnog direktorija.'},
     {q:'Što radi naredba mkdir?',options:['Briše datoteku','Stvara direktorij','Čita tekst'],answer:1,why:'mkdir stvara direktorij na zadanoj putanji.'}
    ];
    const lesson={title:'Priprema poziva · '+dept,id,subject:'OS',set:workshop,variant,tasks,questions,reflect:'Kako provjeravaš redoslijed redaka u pozivu?'};
    const rec={log:commands.slice(0,end).map(cmd=>[cmd,3]),examAnswers:[j===0?2:0,j===3?0:1],attempt:1,resets:0,note:j===2?'Naredbom cat pročitam datoteku poziv.txt i provjerim je li naslov prije dana održavanja.':''};
    const z=E.replay(lesson,rec,simulate),student='Primjer '+(j+1);
    rows.push({student,version,id,kind:'exam',z,rec,key:workshop+' '+student,score:z.score,done:true,hints:0,solutions:0,note:!!rec.note,commands:end,file:'Rad_'+id+'_Primjer_'+(j+1)+'.json',size:0});
   }
   render();
  }
  function samples(){
   const l=A.workshops.find(l=>l.id==='W7');
   clear();demo=true;workshop=l.id;
   for(const [j,end] of [12,6,9].entries()){
    const r=W.record(),name='Primjer '+(j+1);
    const pick=(step,choice)=>r.log.push({step,choice});
    for(let i=0;i<end;i++){
     if(i===2)pick('prediction',(l.predict.answer+1)%3);
     if(i===6){
      if(j===2)pick('compare',(l.predict.answer+1)%3);
      pick('compare',l.predict.answer);
     }
     if(j===2&&i===4){r.log.push(['pwd',12]);r.helps[i]=3}
     for(const s of W.problem(l,i).solution)r.log.push([s,12]);
    }
    if(end===12){
     pick('finish',l.finish.answer);
     r.note='Nakon promjene mape naredba cat najava.txt prikazala je 11 umjesto 10 sati. Apsolutna putanja do odobrene najave u oba je pokusa dala 11 sati.';
    }
    insert(S.serialize(l.id,r,name,version),'Rad_'+W.code(l.id)+'_Primjer_'+(j+1)+'.json',0);
   }
   render();
  }
  function inspect(row){
   if(row.kind==='exam'){
    popup('Pregled rada · '+W.code(row.id),examUI.report(row.z,row.rec,row.student,false,row.version),true);
    $('[data-a="teacherHtml"]').onclick=e=>{
     e.preventDefault();e.stopPropagation();
     download('Izvjestaj_'+W.code(row.id)+'_'+row.student.replace(/[^\p{L}\d_-]/gu,'_')+'.html',examUI.documentFor(row.z,row.rec,row.student,row.version),'text/html;charset=utf-8');
    };
    return;
   }
   const all=row.rec.log.map((e,i)=>{
    const line=Array.isArray(e)?e[0]+(e.length===5?' [spremljeno]':''):
     ({prediction:'Predviđanje',compare:'Usporedba',finish:'Završno pitanje'})[e.step]+' · odgovor '+(e.choice+1);
    return (i+1)+'. '+line;
   }).join('\n');
   popup('Pregled rada · '+W.code(row.id),`<div class="row btns">${btn('teacherHtml','Preuzmi izvještaj','download')}<small>Predaja iz verzije ${esc(row.version)}</small></div>
    ${workUI.report(row.z,row.rec,row.student,false)}
    <details><summary>Redoslijed naredbi i odgovora</summary><pre>${esc(all)}</pre></details>`,true);
   $('[data-a="teacherHtml"]').onclick=e=>{
    e.preventDefault();e.stopPropagation();
    download('Izvjestaj_'+W.code(row.id)+'_'+row.student.replace(/[^\p{L}\d_-]/gu,'_')+'.html',workUI.documentFor(row.z,row.rec,row.student,version),'text/html;charset=utf-8');
   };
  }
  function action(a,k){
   if(busy)return;
   switch(a){
   case 'sampleTest':sampleTest();break;
   case 'sampleClass':samples();break;
   case 'readFiles':$('#classFiles').click();break;
   case 'clearClass':
    if(demo){clear();render();break}
    ask('Očisti pregled?','Popis će se ukloniti iz memorije. Datoteke ostaju na računalu.',()=>{clear();render()},'Očisti pregled');break;
   case 'dismiss':{
    const row=rows[+k];
    ask('Ukloni rad iz prikaza?',esc(row.student+' · '+W.code(row.id)+' · '+row.file)+'<br>Ostale predaje i izvorne datoteke ostaju sačuvane.',()=>{
     rows=rows.filter(v=>v!==row);
     if(!rows.length)clear();
     else{if(!rows.some(v=>v.id===workshop||v.z.lesson.set===workshop))workshop='';if(!overview().visible.length)status=''}
     render();
    },'Ukloni iz prikaza');break}
   case 'inspect':inspect(rows[+k]);break;
   case 'classCsv':{
    const d=overview();
    if(!d.accepted.length){toast('Odaberi radove za izvoz.');break}
    download((demo?'Primjer_':'')+'Linux_Akademija_'+(workshop.startsWith('W')?'Vjezba_'+W.code(workshop):workshop||'Radovi')+'.csv',S.csv(d.accepted),'text/csv;charset=utf-8');break}
   }
  }
  return {render,read,clear,action,overview};
 };
})();
