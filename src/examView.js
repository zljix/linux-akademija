/* UI for the paired practicals and their offline evidence. */
(() => {
 'use strict';
 const A=globalThis.LA,E=A.Exam;
 A.examView=({btn,sq,badge,esc,rich,byId,icon})=>{
  const label=l=>l.short?'Kratki izazov':l.set==='DEMO'?'Ogledna provjera · Inačica '+l.variant:l.subject+' · '+l.set.slice(-1)+'. provjera · Inačica '+l.variant;
  function catalog(profile){
   const variant=(id,v)=>{
    const l=E.find(id+v),r=profile.levels[l.id],previous=profile.exams[l.id];
    const state=r?.result?'Rezultat '+r.result.score+' / 100':r?.log.length||r?.marks?.some(Boolean)||r?.examAnswers?.some(x=>x!=null)||r?.note?'Nastavi rad':'Otvori provjeru';
    return `<div class="paperRow">
     <button data-a="open:${l.id}" class="paperChoice">
     <span class="variant">${v}</span><span class="space"><b>${esc(l.title)}</b>
     <small>${l.id} · ${state}${previous?' · Pokušaj&nbsp;'+previous.count:''}</small></span>${icon('chev')}</button>
     ${sq('shareExam:'+l.id,'link','Poveznica na '+l.id)}</div>`;
   };
   return `<div class="between catalogHead"><div class="pagehead">
    <h1>Praktične provjere</h1><p>Odaberi inačicu koju je zadao nastavnik. Imaš osam zadataka na istom računalu i dva pitanja. Možeš raditi bilo kojim redom. Pri zaključavanju provjerava se završno stanje sustava.</p>
    </div>${btn('teacher','Nastavnički pregled','chart')}</div>
    <div class="paperGrid">${E.groups.map(g=>`<article class="sheet paperCard">
     <div class="row">${badge(g.subject==='OS'?1:2)}<div><div class="kicker">${g.subject} · ${g.subject==='OS'?'3.':'4.'} razred · 45 min</div>
      <h2>${esc(g.title)}</h2></div></div><p>${esc(g.intro)}</p>
     <div class="pairs">${variant(g.id,'A')}${variant(g.id,'B')}</div>
     ${btn('prepareExam:'+g.id,'Razine za pripremu','book','prepare')}
    </article>`).join('')}</div>
    <p class="small timing">Planirano trajanje je jedan školski sat. Nastavnik određuje vrijeme predaje. Pokraj svake inačice možeš otvoriti poveznicu za dijeljenje.</p>`;
  }
  function guide(l,r){
   const result=r.result, marked=(r.marks||[]).filter(Boolean).length;
   const requirements=l.tasks.map((t,i)=>result?
    `<div class="req"><b class="${result.tests[i]?'ok':'bad'}">${result.tests[i]?'✓':'×'}</b><span>${rich(t.goal)}</span></div>`:
    `<label class="paperTask"><input type="checkbox" data-mark="${i}" ${r.marks?.[i]?'checked':''}><span><b>${i+1}.</b> ${rich(t.goal)}</span></label>`).join('');
   if(!result)return `<div class="between"><strong>Moji zadaci</strong><span class="points" id="markCount">${marked} / 8</span></div>
    <p>${rich(l.intro)}</p>
    <small>Označi što si provjerio. Oznake služe za praćenje i ne donose bodove.</small>
    <div class="paperTasks">${requirements}</div>${btn('paperQuestions','Pitanja i predaja','check','primary')}`;
   const needs=E.needs(l,result);
   return `<div class="kicker">Zaključano · pokušaj ${r.attempt}</div>
    <h2>Rezultat ${result.score} / 100</h2><p>Praktični dio ${result.practical} / 80 · pitanja ${result.theory} / 20</p>
    <div class="stack">${btn('worksheet','Preuzmi rad','download','primary')}</div>
    ${needs.length?`<h3>Preporuke za ponavljanje</h3><div class="stack">${needs.map(k=>btn('open:'+k,esc(k+' · '+byId(k).title),'book')).join('')}</div>`:'<p class="success">Svi su zadaci i odgovori točni.</p>'}
    <details><summary>Rezultati po zadacima</summary>${requirements}</details>
    <p class="small">Pregledaj obrazloženja u izvještaju. Prije novog pokušaja preuzmi svoj rad.</p>
    ${btn('reset','Novi pokušaj','reset')}`;
  }
  function questions(l,r){
   return `<p>Svaki zadatak i svaki točan odgovor donose po 10 bodova. Odgovore možeš mijenjati dok ne zaključiš pokušaj.</p>
    ${l.questions.map((q,i)=>`<fieldset class="paperQuestion"><legend>${i+1}. ${rich(q.q)}</legend>
     ${q.options.map((o,j)=>`<label><input type="radio" name="p${i}" data-question="${i}" value="${j}" ${r.examAnswers[i]===j?'checked':''}><span>${rich(o)}</span></label>`).join('')}
    </fieldset>`).join('')}
    <label for="notes"><b>Osvrt</b> · ${rich(l.reflect)}</label>
    <textarea id="notes" rows="3" maxlength="1200"></textarea><p class="small">Osvrt čita nastavnik i ne boduje se automatski. Odgovori i osvrt spremaju se uz tvoj profil.</p>
    <div class="row btns">${btn('close','Povratak u terminal','back')}
    <button class="primary" data-a="lockExam" id="lockExam" ${E.answered(l,r.examAnswers)?'':'disabled'}>${icon('check')}Zaključi pokušaj</button></div>`;
  }
  const exportBox=name=>`<section class="submission">
   <label for="studentMark">Oznaka učenika za predaju</label>
   <input id="studentMark" maxlength="54" autocomplete="off" placeholder="Oznaka koju ti je dodijelio nastavnik" value="${esc(name==='Gost'?'':name)}">
   <div class="row">${btn('saveForClass','Preuzmi rad za nastavnika (.json)','download','primary')}${btn('saveSheet','Preuzmi izvještaj (.html)','file')}</div>
   <p class="small">JSON sadrži oznaku, naredbe, spremljene izmjene iz uređivača i odgovore samo ovog pokušaja. Preuzetu datoteku predaj prema uputama nastavnika. Simulator je nikome ne šalje.</p>
   <div id="saveResult" role="status"></div></section>`;
  function report(z,r,name,student,version,staticFile=false){
   const l=z.lesson;
   return `<article class="proof">
   <div class="between"><b>${esc(name)} · ${l.id}</b><b class="points">${z.score} / 100</b></div>
   <h2>${esc(l.title)}</h2>
   <p>${label(l)} · pokušaj ${r.attempt} · ponovnih početaka ${r.resets} · v${esc(version)}</p>
   <p>Praktični dio ${z.practical} / ${l.tasks.length*E.points(l)} · pitanja ${z.theory} / ${10*l.questions.length}</p>
   ${staticFile?'':student?exportBox(name):btn('teacherHtml','Preuzmi izvještaj','download')}
   ${l.short?'':`<h3>Osvrt učenika</h3><p>${rich(l.reflect)}</p><p class="note">${esc(r.note||'Osvrt nije upisan.')}</p>`}
   <h3>Završno stanje</h3>
   ${l.tasks.map((t,i)=>`<div class="req"><b class="${z.tests[i]?'ok':'bad'}">${z.tests[i]?'✓':'×'}</b><span><b>${i+1}. ${esc(t.skill||'Zadatak')} · ${z.tests[i]?E.points(l):0} / ${E.points(l)}</b><br>${rich(t.goal)}</span></div>`).join('')}
   <h3>Pitanja</h3>
   ${l.questions.map((q,i)=>`<section><b>${i+1}. ${rich(q.q)}</b>
    <p class="${z.mc[i]?'ok':'bad'}">${z.mc[i]?'✓ 10 / 10':'× 0 / 10'} · ${rich(q.options[r.examAnswers[i]])}</p>
    <p>${rich(q.why)}</p></section>`).join('')}
   <h3>Zapis terminala · ${r.log.length} radnji</h3>
   <p class="small">Prikaz sadrži naredbe, izlazne statuse i dio ispisa i teksta iz uređivača. Bodovi ovise o završnom stanju i odgovorima. Lokalni zapisi mogu se mijenjati pa ne potvrđuju samostalnost rada.</p>
   ${z.trail.map((e,i)=>`<pre class="sample">${i+1}. ${esc(e.user)} $ ${esc(e.cmd)}${e.edited?' [spremljeno]':''}\n${e.out?esc(e.out)+'\n':''}$? = ${e.code}</pre>`).join('')||'<p>Nema naredbi.</p>'}
   </article>`;
  }
  function documentFor(z,r,name,version){
   return `<!doctype html><html lang="hr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'"><title>${esc(z.lesson.title)} · Izvještaj</title>
   <style>body{max-width:48rem;margin:auto;padding:5%;font:16px/1.5 system-ui;color:#22243c;overflow-wrap:anywhere}h2,h3{color:#5233b5}header,section,.req{border-bottom:1px solid #ddd;padding:12px 0}section,.req,pre{break-inside:avoid}p{margin:.5em 0}.between,.req{display:flex;gap:12px}.between{justify-content:space-between}.note,pre{white-space:pre-wrap}pre{padding:10px;background:#f2f3f9;border-left:3px solid #6651bf}code,pre{font-size:.92em}.ok{color:#106447}.bad{color:#952e1a}.small{font-size:.87em}@media print{body{font-size:10pt;padding:0}}</style></head>
   <body><header>Linux Akademija · Izvještaj o provjeri</header>${report(z,r,name,false,version,true)}</body></html>`;
  }
  function diagnostics(rows){
   const l=rows[0].z.lesson;
   const line=(i,t,question)=>{
    const count=a=>a.length?a.filter(r=>(question?r.z.mc:r.z.tests)[i]).length+' / '+a.length:'—';
    return `<tr><th scope="row">${esc((question?'Pitanje ':'')+(i+1)+'. '+(t.skill||(question?'Primjena':t.goal.replaceAll(String.fromCharCode(96),''))))}</th>
      <td>${count(rows)}</td>${l.short?'':['A','B'].map(v=>`<td>${count(rows.filter(r=>r.z.lesson.variant===v))}</td>`).join('')}</tr>`;
   };
   return `<details class="sheet diagnostic"><summary>Pregled po zadacima · ${esc(l.set==='DEMO'?'Priprema poziva':E.groups.find(g=>g.id===l.set)?.title||l.title)}</summary>
    <p>Broj točno riješenih zadataka u odabranim predajama. Svaki se kriterij provjerava zasebno u završnom stanju.</p>
    <div class="tablebox"><table><thead><tr><th>Što se provjerava</th><th>Ukupno</th>${l.short?'':'<th>A</th><th>B</th>'}</tr></thead><tbody>
     ${l.tasks.map((t,i)=>line(i,t,false)).join('')}${l.questions.map((t,i)=>line(i,t,true)).join('')}
    </tbody></table></div></details>`;
  }
  return {catalog,guide,questions,report,documentFor,diagnostics};
 };
})();
