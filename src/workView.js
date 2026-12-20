/* Present the workshop evidence from the replayed session. No stored grades. */
(() => {
 'use strict';
 const A=globalThis.LA, W=A.Work;
 A.workView=({btn,rich,esc,icon,badge,bar,byId,quizHTML,demo})=>{
  const order=['W7','W11','W13','W8','W5','W1','W2','W15','W14','W9','W16','W3','W6','W17','W10','W4','W18','W12'];
  const catalog=(lookup,filter='all')=>{
   const available=A.workshops.map(l=>({l,z:lookup(l)}));
   const active=available.filter(({z})=>z&&W.gate(z)!=='complete');
   const visible=filter==='current'?active:available.filter(({l})=>filter==='all'||filter===l.subject);
   const card=({l,z})=>{
    const done=z&&W.gate(z)==='complete';
    return `<article class="sheet challenge practical">
    <div class="between"><span class="kicker">${l.id} · ${l.ref}</span><small>${done?'Završeno':z?z.i+' / 12 zadataka':'90 min · 12 zadataka'}</small></div>
    <h3>${esc(l.title)}</h3><p>${rich(l.intro)}</p>
    <div class="small">${z?bar(W.score(z),100)+W.score(z)+' / 100 bodova':'Priprema · '+l.prerequisites.join(' · ')}</div>
    ${btn('open:'+l.id,done?'Pregledaj rad':z?'Nastavi vježbu':'Započni vježbu',done?'file':'play',done?'secondary':'primary')}</article>`;
   };
   const group=(subject,index,title)=>{
    const cards=visible.filter(({l})=>l.subject===subject).sort((a,b)=>order.indexOf(a.l.id)-order.indexOf(b.l.id));
    return cards.length?`<div class="row bar">${badge(index)}<h2>${title}</h2></div><div class="three">${cards.map(card).join('')}</div>`:'';
   };
   return `<div class="between catalogHead"><div class="pagehead"><h1>Laboratorijske vježbe</h1>
   <p>Za svaki dvosat imaš vlastiti Ubuntu. Predvidi ishod, izvedi pokuse A i B, usporedi ispise pa riješi novi problem. U izvještaju možeš zapisati zaključak i preuzeti svoj rad.</p></div>${btn('teacher','Nastavnički pregled','chart')}</div>
   <div class="catalogTabs" role="group" aria-label="Prikaži vježbe">${[['all','Sve vježbe'],['OS','OS · 3. razred'],['SIS','SIS · 4. razred'],['current','U tijeku ('+active.length+')']].map(([key,label])=>`<button aria-pressed="${filter===key}" data-a="filterLab:${key}">${label}</button>`).join('')}</div>
   ${visible.length?'':'<p class="bar">Nema započetih vježbi. Odaberi predmet i otvori prvu vježbu.</p>'}
   ${group('OS',1,'Operacijski sustavi · 3. razred')}
   ${group('SIS',2,'Sigurnost informacijskih sustava · 4. razred')}`;
  };
  const phases=z=>{
   const l=z.lesson;
   return `<p>${rich(l.intro)}</p>
   <p class="small">Za pripremu ponovi ${l.prerequisites.map(key=>esc(key+' · '+byId(key).title)).join(', ')}.</p>
   ${l.phases.map((p,j)=>`<details ${W.phase(z.i)===j?'open':''}><summary>${rich(p.title)} · ${p.minutes} min</summary>
   ${p.tasks.map((t,i)=>{const num=[0,2,4,6,10][j]+i;return `<div class="req"><b class="${num<z.i?'ok':''}">${num<z.i?'✓':num+1}</b><span>${rich(t.goal)}</span></div>`}).join('')}</details>`).join('')}
   <h3>Bodovanje</h3><p>Za svaku provjerenu radnju dobivaš 5 bodova. Usporedba donosi 10, dvije provjere stanja po 10 i završno pitanje još 10 bodova. Predviđanje je bez bodova. Pomoć i ponavljanja vide se u izvještaju.</p>
   ${btn('close','Povratak u vježbu','term','primary')}`;
  };
  const evidence=e=>`<pre class="sample">${esc(e.user)} $ ${esc(e.line)}\n${esc(e.out.trimEnd()||'(bez ispisa)')}\n$? = ${e.code}</pre>`;
  const compare=z=>`<p>${rich(z.lesson.predict.q)}</p><p>Tvoje predviđanje · ${rich(z.lesson.predict.options[z.pred])}</p>
   <div class="arms">${[1,2].map(j=>`<div><h3>${rich(z.lesson.phases[j].title)}</h3>${z.trail.slice(2*j,2*j+2).map(evidence).join('')}</div>`).join('')}</div>
   ${z.compare.at(-1)===z.lesson.predict.answer?`<p>${rich(z.lesson.predict.why)}</p>`:''}
   ${btn('close','Natrag na zadatak','back')}`;
  const checks=z=>z.lesson.verify.map((v,i)=>`<div class="req"><b class="${z.i===12?z.final[i]?'ok':'bad':''}">${z.i<12?'–':z.final[i]?'✓':'×'}</b><span>${rich(v.label)}</span></div>`).join('');
  const guide=(z,rec,notice,tip,theory)=>{
   const l=z.lesson,n=z.i,k=W.phase(n),p=l.phases[k],g=W.gate(z);
   const more=`<div class="divider"></div><button class="read" data-a="theory" aria-expanded="${theory}">${icon('book')}Objašnjenje i primjer<span class="space"></span>${icon('down')}</button>
   ${theory?`<div class="theory"><p>${rich(p.theory)}</p>${p.example?.length?btn('workDemo','Pogledaj izvedbu','play'):''}<p>${rich(p.explain)}</p></div>`:''}`;
   let h=`<div class="between"><strong>${g==='task'?'Zadatak '+(n+1)+' od 12':g==='complete'?'Vježba završena':g==='compare'?'Usporedba A i B':g==='prediction'?'Predviđanje':'Završna provjera'}</strong><b class="points">${W.score(z)} / 100</b></div>
   <div class="steps">${Array.from({length:12},(_,i)=>`<b class="${i<n?'passed':i===n?'current':''}"></b>`).join('')}</div>`;
   if(notice)h+=`<div class="success">${icon('check')}${esc(notice)}</div>`;
   if(g==='prediction'||g==='compare'){
    h+=g==='prediction'?'<p>Prije pokusa odaberi očekivani ishod. Predviđanje se ne boduje.</p>':
     `<p>Tvoje predviđanje · ${rich(l.predict.options[z.pred])}</p>${btn('evidence','Usporedi svoje ispise','term')}`;
    return h+quizHTML(l.predict,'workAnswer');
   }
   if(n===12){
    h+=checks(z);
    if(g==='finish')h+=quizHTML(l.finish,'workAnswer');
    else if(g==='repair')h+='<p>Popravi označene uvjete u terminalu. Nakon svake naredbe ponovno se provjeravaju oba uvjeta.</p>';
    else h+=`<h2>Riješeno svih 12 zadataka!</h2><p>${rich(l.finish.why)}</p>
     <div class="stack">${btn('worksheet','Dovrši izvještaj','file','primary')}${btn('workshops','Sve vježbe','flask')}</div>`;
   }else{
    const t=W.problem(l,n);
    h+=`<div class="phase">${rich(p.title)} · ${p.minutes} min</div>
    ${n===0?`<p class="instruction">${rich(l.intro)}</p>`:''}
    ${n===6?`<p class="instruction">${rich(l.predict.why)}</p>`:''}
    <h2>${rich(t.goal)}</h2>
    <div class="row hints">${btn('whint','Natuknica','bulb')}${btn('wsolution','Postupak','list')}</div>
    ${tip===1?`<div class="panel">${rich(t.hint)}</div>`:tip===2?`<div class="panel"><small>Izvedi redak po redak.</small><pre>${esc(t.solution.join('\n'))}</pre></div>`:''}
    ${more}`;
   }
   if(g!=='complete'){
    h+='<div class="row hints">';
    if(n>=6)h+=btn('evidence','Ispisi A i B','term');
    if(rec.log.length>z.checkpoint)h+=btn('undoWork','Vrati zadnji korak','reset');
    h+='</div>';
   }
   return h;
  };
  function sample(z){
   const j=W.phase(z.i),p=z.lesson.phases[j];
   return `<p>${rich(p.theory)}</p>${demo(structuredClone(z.snapshots[j]),p.example)}
    <p>${rich(p.explain)}</p><p class="small">Ovo je kopija stanja s početka etape. Tvoj rad ostaje nepromijenjen.</p>
    ${btn('close','Vježbaj u terminalu','term','primary')}`;
  }
  function report(z,r,name,editable){
   const l=z.lesson,done=W.gate(z)==='complete',answers=(q,list)=>list.length?list.map(i=>rich(q.options[i])+(i===q.answer?' ✓':' ×')).join('<br>'):'Bez odgovora';
   const proof=i=>{
    const e=z.trail[i];
    return `<section><h4>${i+1}. ${rich(W.problem(l,i).goal)}</h4><p>${e?'Riješeno':'Nedovršeno'} · broj naredbi ${z.attempts[i]}${r.helps[i]&1?' · natuknica':''}${r.helps[i]&2?' · postupak':''}</p>
    ${e?evidence(e):''}</section>`;
   };
   return `<article class="proof"><div class="between"><b>${esc(name)} · ${l.subject} · ${l.id} · ${l.ref}</b><b>${W.score(z)} / 100</b></div>
    <h2>${esc(l.title)}</h2><p>${done?'Završeno':'U tijeku'} · ${z.i} / 12 zadataka · povrataka na korak ${r.backtracks} · ponovnih početaka ${r.resets}</p>
    <p>Zadaci ${5*z.i}/60 · usporedba ${z.compare.at(-1)===l.predict.answer?10:0}/10 · stanje ${10*z.final.filter(Boolean).length}/20 · završno pitanje ${done?10:0}/10</p>
    <h3>Zaključak učenika</h3>
    ${editable?'<label for="notes">Što se promijenilo u pokusu B? Kojim ispisom ili statusom to možeš dokazati?</label><textarea id="notes" rows="4" maxlength="1200"></textarea><p class="small">Bilješka se sprema uz profil. Nastavnik je pregledava zasebno. Koristi samo nastavne podatke.</p>'+`<section class="submission"><label for="studentMark">Oznaka učenika za predaju</label>
    <input id="studentMark" maxlength="54" autocomplete="off" placeholder="Oznaka koju ti je dodijelio nastavnik" value="${esc(name==='Gost'?'':name)}">
    <div class="row">${btn('saveForClass','Preuzmi rad za nastavnika (.json)','download','primary')}${btn('saveSheet','Preuzmi izvještaj (.html)','file')}</div>
    <p class="small">JSON sadrži oznaku, naredbe, spremljene izmjene iz uređivača, odgovore i bilješku samo ove vježbe. Preuzetu datoteku predaj prema uputama nastavnika. Simulator je nikome ne šalje.</p>
    <div id="saveResult" role="status"></div></section>`:`<p class="note">${esc(r.note||'Nije upisan.')}</p>`}
    <h3>Pokusi A i B</h3><p>${rich(l.predict.q)}</p><p>Predviđanje · ${z.pred===null?'Bez odgovora':rich(l.predict.options[z.pred])}</p>
    <p>Usporedba · ${answers(l.predict,z.compare)}</p>
    <h3>Provjera stanja</h3>${checks(z)}
    <h3>Primjena na novi slučaj</h3><p>${rich(l.finish.q)}</p><p>${answers(l.finish,z.finish)}</p>
    <h3>Dokazi iz terminala</h3><p class="small">Prikazuje se naredba koja je potvrdila svaki zadatak, njezin ispis do 1400 znakova i izlazni status. Broj naredbi uključuje pripremu i provjeru u zadržanom pokušaju. Rezultat prikazuje napredak uz dostupnu pomoć. Profil i datoteka mogu se mijenjati.</p>
    ${Array.from({length:12},(_,i)=>proof(i)).join('')}</article>`;
  }
  function documentFor(z,r,name,version){
   return `<!doctype html><html lang="hr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'"><title>${esc(z.lesson.title)} · Izvještaj</title>
   <style>body{max-width:48rem;margin:auto;padding:5%;font:16px/1.5 system-ui;color:#22243c;overflow-wrap:anywhere}h2,h3{color:#5233b5}header,section{border-bottom:1px solid #ddd;padding:12px 0}section,.req{break-inside:avoid}h4{margin:0}p{margin:.5em 0}.between,.req{display:flex;gap:12px}.between{justify-content:space-between}.note,pre{white-space:pre-wrap}pre{padding:10px;background:#f2f3f9;border-left:3px solid #6651bf}code,pre{font-size:.92em}.small{font-size:.87em}@media print{body{font-size:10pt;padding:0}}</style></head>
   <body><header>Linux Akademija · v${version} · Izvještaj o vježbi</header>${report(z,r,name,false)}</body></html>`;
  }
  return {catalog,phases,guide,compare,sample,report,documentFor};
 };
})();
