/* Tools attached to the terminal. The handbook runs only built-in examples
   in a newly created virtual system and never updates the student session. */
(() => {
 'use strict';
 const A=globalThis.LA, D=A.Inspector;
 const file=['touch proba.txt'],group=['sudo groupadd crtezi'];
 const partition=['sudo parted /dev/sdb mklabel gpt','sudo parted /dev/sdb mkpart primary ext4 1MiB 100%'];
 const formatted=[...partition,'sudo mkfs.ext4 /dev/sdb1'];
 const prepare={
  exit:['su - ana'],rmdir:['mkdir proba'],rm:file,mv:file,usermod:group,chgrp:[...group,...file],
  chown:file,chmod:file,setfacl:file,htop:['sudo apt install htop'],'mkfs.ext4':partition,blkid:formatted,
  umount:[...formatted,'sudo mkdir /mnt/proba','sudo mount /dev/sdb1 /mnt/proba'],
  ssh:['sudo systemctl start ssh'],smbclient:['sudo systemctl start smbd'],curl:['sudo systemctl start apache2']
 };
 const topics={
  'Osnove i datoteke':'pwd ls cd mkdir touch rmdir rm mv cp nano find man help clear',
  'Tekst i skripte':'echo cat grep head tail wc sort uniq bash test',
  'Računi i dozvole':'sudo getent whoami groups id su exit addgroup groupadd adduser useradd usermod stat chgrp chown chmod umask getfacl setfacl',
  'Sustav i procesi':'hostname uname lscpu apt apt-get ps htop renice kill free swapon systemctl',
  'Diskovi i arhive':'lsblk parted mkfs.ext4 blkid df mount umount tar',
  'Mreža i zaštita':'ip ping ssh smbclient ss curl klijent ufw logger journalctl sha256sum gpg'
 };
 const sections=Object.entries(topics).map(([name,s])=>[name,s.split(' ')]);
 function search(query,section=''){
  const group=sections.find(([key])=>key===section)?.[1];
  if(!query.trim())return group?.slice()||sections.flatMap(([,items])=>items);
  const hits=A.manualSearch(query).filter(name=>!group||group.includes(name));
  const prefix=query.trim().toLowerCase();
  const priority=n=>n===prefix?0:n.startsWith(prefix)?1:2;
  return hits.sort((a,b)=>priority(a)-priority(b));
 }
 function example(name){
  if(!Object.hasOwn(A.manual,name))throw Error('Nepoznata naredba.');
  const s=A.create(),flow=[];
  for(const cmd of prepare[name]||[]){
   const r=A.run(s,cmd);if(r.code)throw Error('Priprema primjera nije uspjela.');
  }
  const before=structuredClone(s);
  const r=A.run(s,A.manual[name].example,undefined,flow);
  const story=D.measure(before,s,r,flow);
  if(r.editor)story.description='Naredba otvara datoteku u uređivaču nano. U svojem terminalu možeš je urediti, spremiti s Ctrl+O i zatvoriti s Ctrl+X.';
  return story;
 }
 A.Handbook={sections,prepare,example,search};
 A.inspectorView=({btn,esc,icon,$,popup})=>{
  let active='',entries=[],matches=[];
  function changes(d){
   if(!d.count)return '';
   return `<section class="effect"><h3>Što se promijenilo? <span class="points">${d.count}</span></h3>
    <table><thead><tr><th>Stavka</th><th>Prije</th><th>Poslije</th></tr></thead><tbody>
    ${d.rows.map(row=>`<tr><th scope="row">${esc(row.what)}<code>${esc(row.key)}</code></th>
     <td>${esc(row.before)}</td><td>${esc(row.after)}</td></tr>`).join('')}</tbody></table>
    ${d.count>d.rows.length?'<p class="small">Prikazano je prvih 40 razlika.</p>':''}</section>`;
  }
  function pipeline(steps){
   if(!steps.length||steps.length===1&&steps[0].error)return '';
   return `<section class="pipe"><h3>${steps.length>1?'Kako podaci prolaze kroz cjevovod':'Preusmjeravanje'}</h3>
   ${steps.map((step,i)=>`${i?'<div class="nextPipe">↓ &nbsp; Izlaz postaje ulaz sljedeće naredbe</div>':''}
    <article>
    ${step.from?`<div class="pipePath">Ulaz iz datoteke <code>${esc(step.from)}</code></div>`:''}
    <div class="stepTitle"><strong><i>${i+1}</i><code>${esc(step.command)}</code></strong>
    <small>${esc(step.user)} &nbsp; · &nbsp; $? = ${step.code}</small></div>
    ${step.error?'<small>Izvršavanje je prekinuto. Promjene su poništene.</small>':`<small>Izlaz · ${step.bytes} B</small>`}
    <pre>${esc(step.text||'(bez ispisa)')}</pre>
    ${step.to?`<div class="pipePath">${step.append?'Dopisivanje':'Upis od početka'} u <code>${esc(step.to)}</code></div>`:''}
    </article>`).join('')}</section>`;
  }
  function detail(d,reference=false){
   const output=d.output&&(!d.flow.length||d.flow.length===1&&d.flow[0].error)?`<pre class="sample">${esc(d.output)}</pre>`:'';
   return `<div class="observation">
    <div class="between"><strong>${esc(d.user)}${d.saved?' · Spremanje u uređivaču':''}</strong>
    <code class="exitStatus">Status ${d.code}</code></div>
    ${reference?'':`<pre class="sample commandPreview">${esc(d.line)}</pre>`}
    <p>${esc(d.description)}</p>
    ${pipeline(d.flow)}${output}${changes(d)}
    ${d.flow.length>1&&!d.flow.some(e=>e.error)?'<p class="small">B označava broj bajtova. Prikazan je početak svakog ispisa. Cijeli ispis prelazi u sljedeći korak.</p>':''}
   </div>`;
  }
  function show(index){
   if(!Number.isInteger(index)||!entries[index])return;
   $('#historyControls').innerHTML=`<div class="timeline">
    <button class="square" title="Prethodna radnja" aria-label="Prethodna radnja" data-a="showChange:${index-1}" ${index===0?'disabled':''}>${icon('back')}</button>
    <select aria-label="Odaberi radnju" id="historyChoice">
    ${entries.map((row,j)=>`<option value="${j}" ${index===j?'selected':''}>${j+1}. ${row.saved?'Spremi · ':''}${esc(row.line.slice(0,100))}${row.line.length>100?'…':''}</option>`).join('')}</select>
    <button class="square" title="Sljedeća radnja" aria-label="Sljedeća radnja" data-a="showChange:${index+1}" ${index===entries.length-1?'disabled':''}>${icon('chev')}</button>
    </div>`;
   $('#historyChoice').onchange=e=>show(+e.target.value);
   $('#changeDetails').innerHTML=detail(entries[index]);
  }
  function history(rows){
   entries=rows;
   popup('Promjene u terminalu',rows.length?`<div id="historyControls"></div><div id="changeDetails"></div>
    <p class="small">Ovdje možeš pregledati do ${D.limit} posljednjih radnji iz ovog terminala. Uspoređuju se praćene postavke i datoteke prije i poslije radnje. Dugi ispisi su skraćeni.</p>`:
    '<p>Nakon prve naredbe ovdje ćeš vidjeti njezin učinak. Za isprobavanje bez promjene datoteka upiši <code>pwd</code>.</p>',true);
   if(rows.length)show(rows.length-1);
  }
  function select(name,keep=false){
   if(name&&!matches.includes(name))return;
   active=name;
   const page=A.manual[name];
   const list=$('#manualList'),top=keep?list.scrollTop:0;
   if(keep&&list.querySelectorAll){
    for(const button of list.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.a==='manualPick:'+name));
   }else{
    list.innerHTML=matches.map(key=>`<button data-a="manualPick:${esc(key)}" aria-pressed="${key===name}">${esc(key)}</button>`).join('');
    list.scrollTop=top;
   }
   $('#manualPage').innerHTML=page?`<h3><code>${esc(name)}</code></h3>
    <p>${esc(page.purpose)}</p><h4>Uporaba</h4>
    <pre class="syntax">${esc(page.usage)}</pre>
    <h4>Primjer u simulatoru</h4>
    ${prepare[name]?`<details><summary>Priprema primjera</summary><pre>${esc(prepare[name].join('\n'))}</pre></details>`:''}
    <pre class="sample">${esc(page.example)}</pre>
    ${btn('manualDemo','Isprobaj primjer','play','primary')}
    <p class="small">Primjer se izvodi na zasebnom virtualnom računalu. Tvoj rad i bodovi ostaju sačuvani.</p>
    <div id="manualOutput" aria-live="polite"></div>`:
    `<p>Nema naredbe za ovu pretragu. Skrati izraz ili odaberi sve teme.</p>`;
  }
  function runExample(){
   if(!active)return;
   const el=$('#manualOutput');
   el.innerHTML=detail(example(active),true);
   el.scrollIntoView?.({block:'nearest'});
  }
  function manual(initial=''){
   popup('Priručnik naredbi',`<div class="manualBar">
    <label>${icon('search')}<input type="search" aria-label="Traži naredbu" placeholder="Naziv ili pojam, npr. dozvole" id="manualQuery" autocomplete="off" maxlength="80"></label>
    <select id="manualTopic" aria-label="Tema naredbe"><option value="">Sve teme</option>
     ${sections.map(([key])=>`<option>${esc(key)}</option>`).join('')}</select>
    </div>
    <div class="manualContent"><div><div id="manualCount" aria-live="polite" class="small"></div>
    <div id="manualList" aria-label="Naredbe"></div></div><div id="manualPage"></div></div>
    <details class="quickHelp"><summary>Kako čitati upute i koristiti terminal</summary>
    <p>Velike riječi poput <code>PUTANJA</code> zamijeni svojim podatkom. Uglate zagrade označavaju neobavezni dio. U opisu uporabe <code>|</code> razdvaja mogućnosti. U stvarnom primjeru s više naredbi taj znak usmjerava ispis u sljedeću naredbu.</p>
    <p>U terminalu potvrdi naredbu tipkom Enter. Tab dopunjava riječ, ↑ i ↓ vraćaju ranije naredbe. Za izlazak iz polja pritisni Shift + Tab. Uređivač nano zatvori nakon spremanja.</p>
    <p>Upiši <code>help</code> za popis, <code>man ls</code> za primjer ili <code>man -k mreza</code> za pretragu. Naredbe i odabrane opcije rade isključivo u simulatoru.</p></details>`,true);
   const query=$('#manualQuery'),topic=$('#manualTopic');
   const refresh=()=>{
    matches=search(query.value,topic.value);
    $('#manualCount').textContent='Naredbe · '+matches.length;
    select(matches[0]||'');
   };
   query.value=initial;topic.value='';
   query.oninput=refresh;topic.onchange=refresh;
   refresh();query.focus();query.select?.();
  }
  return {manual,runExample,history,show,release:()=>{entries=[]},select:key=>select(key,true)};
 };
})();
