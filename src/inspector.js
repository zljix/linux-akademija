/* A short, in-memory explanation of real simulator transitions. No file
   bodies or snapshots are kept. Replay rebuilds the same view from commands. */
(() => {
 'use strict';
 const A=globalThis.LA;
 const yes=v=>v?'da':'ne';
 const perm=n=>n.toString(8).padStart(3,'0')+' · '+A.mode({mode:n}).slice(1);
 const paths=(left,right)=>new Set([...Object.keys(left),...Object.keys(right)]);
 const acl=n=>Object.entries(n.acl||{}).sort(([a],[b])=>a.localeCompare(b)).map(([key,v])=>
  key+':'+['r','w','x'].map((c,i)=>v&(4>>i)?c:'-').join('')).join('  ')||'bez proširenog ACL-a';
 const list=items=>items.slice(0,20).join(', ')+(items.length>20?' …':'');
 const describeNode=n=>(n.type==='dir'?'direktorij':'datoteka')+' · '+n.owner+':'+n.group+' · '+perm(n.mode);
 const size=n=>A.size(n.text)+' B';
 function compare(a,b){
  const rows=[];
  let count=0;
  const add=(what,key,before,after)=>{
   if(before===after)return;
   count++;
   if(rows.length<40)rows.push({what,key,before:before??'—',after:after??'—'});
  };
  add('Račun','Ljuska',a.user,b.user);
  add('Radni direktorij','PWD',a.cwd,b.cwd);
  add('Maska novih stavki','umask',...[a,b].map(x=>x.umask.toString(8).padStart(3,'0')));
  add('Dubina prijave','su',String(a.sessions?.length||0),String(b.sessions?.length||0));
  const disk=a.disk.mount!==b.disk.mount&&(a.disk.mount||b.disk.mount);
  add('Tablica particija','/dev/sdb',a.disk.table,b.disk.table);
  add('Particija','/dev/sdb1',yes(a.disk.part),yes(b.disk.part));
  add('Datotečni sustav','/dev/sdb1',a.disk.fs,b.disk.fs);
  add('Točka montiranja','/dev/sdb1',a.disk.mount,b.disk.mount);
  for(const name of paths(a.users,b.users)){
   const record=x=>x?list(x.groups):null;
   add('Grupe korisnika',name,record(a.users[name]),record(b.users[name]));
  }
  for(const group of new Set([...a.groups,...b.groups]))
   add('Grupa',group,a.groups.includes(group)?'postoji':null,b.groups.includes(group)?'postoji':null);
  for(const name of paths(a.services,b.services)){
   const current=x=>x.active?'radi':'zaustavljen';
   add('Stanje servisa',name,current(a.services[name]),current(b.services[name]));
   add('Automatsko pokretanje',name,yes(a.services[name].enabled),yes(b.services[name].enabled));
  }
  const proc=arr=>Object.fromEntries(arr.map(p=>[p.pid,p]));
  const p=proc(a.processes),q=proc(b.processes);
  for(const pid of paths(p,q)){
   const status=x=>x?'radi · NI '+x.ni:'ne radi';
   add('Proces',(p[pid]||q[pid]).name+' · PID '+pid,status(p[pid]),status(q[pid]));
  }
  add('Popis paketa','apt update',a.updated?'osvježen':'nije osvježen',b.updated?'osvježen':'nije osvježen');
  for(const name of new Set([...a.packages,...b.packages]))
   add('Instaliran paket',name,yes(a.packages.includes(name)),yes(b.packages.includes(name)));
  const u=a.ufw,v=b.ufw;
  add('Vatrozid','UFW',u.active?'aktivan':'isključen',v.active?'aktivan':'isključen');
  add('Zadana ulazna politika','UFW',u.policy,v.policy);
  const rule=r=>r?r.action+' '+r.port+'/tcp':null;
  for(let i=0;i<Math.max(u.rules.length,v.rules.length);i++)
   add('Pravilo po redoslijedu','UFW · '+(i+1),rule(u.rules[i]),rule(v.rules[i]));
  for(const [name,service] of [['HTTP','apache2'],['SSH','ssh'],['SMB','smbd']]){
   const connection=s=>{
    const c=A.networkCheck(s,service);
    return c.reachable?'dostupno':!c.allowed?'blokirano':'odbijeno';
   };
   add('Pristup s klijenta',name,connection(a),connection(b));
  }
  for(const path of paths(a.fs,b.fs)){
   if(disk&&(path===disk||path.startsWith(disk+'/')))continue;
   const x=a.fs[path],y=b.fs[path];
   if(!x||!y||x.type!==y.type){
    add(x?y?'Zamijenjena stavka':'Uklonjena putanja':'Nova putanja',path,x?describeNode(x):null,y?describeNode(y):null);
    continue;
   }
   if(x.mode!==y.mode)add('Dozvole',path,perm(x.mode),perm(y.mode));
   add('Vlasnik',path,x.owner,y.owner);
   add('Vlasnička grupa',path,x.group,y.group);
   if(Object.keys(x.acl||{}).length||Object.keys(y.acl||{}).length)add('Zapisi ACL-a',path,acl(x),acl(y));
   if(x.text!==y.text)add('Izmjena sadržaja',path,size(x),size(y)+(size(x)===size(y)?' · isti broj bajtova':''));
  }
  const seq=s=>s.journal.at(-1)?.seq||0;
  add('Redni broj zadnjeg zapisa','Dnevnik',String(seq(a)),String(seq(b)));
  return {rows,count,disk:disk||null};
 }
 function explain(r,d){
  if(r.saved)return 'Uređivač je spremio datoteku.'+(d.count?'':' Spremljeni sadržaj već je bio jednak.');
  if(r.editor)return 'Otvorio si datoteku u uređivaču. Spremanje se bilježi kao zasebna radnja.';
  if(r.clear)return 'Ispis terminala je očišćen. Datoteke i postavke ostaju na mjestu.';
  if(r.code===127)return 'Ljuska nije pronašla naredbu. U priručniku provjeri kako se piše.';
  if(r.cmd==='test'&&r.code<=1&&!r.out)return r.code?'Uvjet nije ispunjen. Naredba test to javlja statusom 1.':'Uvjet je ispunjen. Naredba test to javlja statusom 0.';
  if(r.cmd==='getent'&&r.code===2&&!r.out)return 'Traženi zapis nije pronađen. Provjeri ime i bazu koju pretražuješ.';
  if(r.cmd==='grep'&&r.code===1&&!r.out)return 'Nema podudaranja. To je razlog za status 1 čak i kad je upit pravilno napisan.';
  if(r.cmd==='systemctl'&&[1,3].includes(r.code)&&/^(disabled|inactive|.*\.service\n.*Loaded:.*\n.*Active: inactive)/.test(r.out))
   return 'Servis nije aktivan ili nije omogućeno automatsko pokretanje. Provjeri što si pitao i usporedi ispis.';
  if(r.code)return 'Status različit od nule može značiti pogrešku ili očekivani negativan rezultat. Provjeri ispis i traženi cilj.';
  if(r.cmd==='mv')return 'Promjena putanje može se vidjeti kao nestanak starog i pojava novog imena.';
  if(d.disk)return 'Montiranje određuje što je vidljivo na toj putanji. Odmontiranje ne briše podatke s particije.';
  if(r.cmd==='systemctl'&&d.count)return 'Stanje servisa sada i njegovo automatsko pokretanje dvije su zasebne postavke.';
  if(r.cmd==='ufw')return 'Primjenjuje se prvo odgovarajuće pravilo aktivnog vatrozida. Ako ga nema, vrijedi zadana politika.';
  if(r.cmd==='chmod'||r.cmd==='setfacl')return 'Dozvole ovise i o prolasku kroz nadređene direktorije. U kartici Datoteke usporedi pristup po računima.';
  if(r.cmd==='apt'&&r.args.includes('update'))return 'Osvježavanje popisa ne instalira nijedan paket.';
  if(r.cmd==='ping')return 'Odgovor dolazi s adrese iz ispisa. Usporedi je s očekivanom adresom. Odjek ne potvrđuje dostupnost web-stranice.';
  if(r.pipeline?.length>1)return 'Izlaz svake naredbe ulazi u sljedeću. Status cijelog cjevovoda ovdje određuje posljednja naredba.';
  return d.count?'Usporedi vrijednosti prije i poslije izvršenja. Uspješna naredba može završiti bez ispisa.':'Naredba je završila sa statusom 0. U praćenim podacima nema razlike.';
 }
 function measure(before,after,r,flow){
  const d=compare(before,after);
  return {...d,cmd:r.cmd,line:r.line,user:before.user,code:r.code,saved:!!r.saved,description:explain(r,d),
    output:r.out.length>1500?r.out.slice(0,1500)+'…':r.out,flow};
 }
 A.Inspector={measure,compare,limit:25};
})();
