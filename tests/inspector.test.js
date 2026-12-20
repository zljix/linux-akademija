'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const part of ['shell','access','system','security','scripts','network','envelope','hosts','manual','inspector','inspectorView'])
 require('../src/'+part+'.js');
const A=globalThis.LA;
function observer(){
 const s=A.create();
 const run=(cmd,code=0)=>{
  const before=structuredClone(s),plain=structuredClone(s),flow=[];
  const baseline=A.run(plain,cmd),r=A.run(s,cmd,undefined,flow);
  const entry=A.Inspector.measure(before,s,r,flow);
  assert.deepEqual(r,baseline,cmd+' · jednak rezultat');
  assert.deepEqual(s,plain,cmd+' · jednako stanje');
  assert.equal(r.code,code,cmd+' · '+r.out);
  return entry;
 };
 return {s,run};
}
test('Priručnik · 75 različitih unosa u šest tema i svi pripremljeni primjeri',()=>{
 const H=A.Handbook,keys=Object.keys(A.commands).sort();
 assert.equal(H.sections.length,6);assert.equal(keys.length,75);
 assert.deepEqual(H.search('').sort(),keys);
 assert.ok(H.search('mreza').includes('ip'));
 assert.ok(H.search('dozvole','Računi i dozvole').includes('chmod'));
 assert.equal(H.search('cat')[0],'cat');
 assert.deepEqual(H.search('mreza','Diskovi i arhive'),[]);
 assert.throws(()=>H.example('constructor'));
 for(const name of keys){
  const one=H.example(name),two=H.example(name);
  assert.equal(one.code,0,name);assert.deepEqual(one,two,name);
  assert.equal(one.line,A.manual[name].example);
 }
 assert.equal(H.example('chmod').rows[0].before,'644 · rw-r--r--');
 assert.equal(H.example('chmod').rows[0].after,'640 · rw-r-----');
});
test('Promjene · samo stvarne razlike, veličina u bajtovima i ista duljina sadržaja',()=>{
 const {run}=observer();
 assert.equal(run('pwd').count,0);
 const file=run('echo Č > x');
 assert.equal(file.count,1);assert.equal(file.rows[0].key,'/home/ucenik/x');
 const edit=run('echo Ž > x');
 assert.equal(edit.rows[0].what,'Izmjena sadržaja');
 assert.equal(edit.rows[0].before,'3 B');assert.match(edit.rows[0].after,/isti broj/);
 assert.equal(run('echo Ž > x').count,0);
 const acl=run('setfacl -m u:ana:r-- x');
 assert.ok(acl.rows.some(r=>r.what==='Zapisi ACL-a'&&r.after.includes('u:ana:r--')));
 assert.equal(run('chmod 600 x').rows[0].after,'600 · rw-------');
 assert.equal(run('sudo -u ana cat x',1).count,0);
 assert.equal(run('rm x').rows[0].after,'—');
 assert.equal(run('umask 077').rows[0].after,'077');
 assert.equal(run('cd Dokumenti').rows[0].key,'PWD');
 assert.equal(run('clear').count,0);
});
test('Promjene · međuispisi, status svake naredbe, ulaz i dopisivanje',()=>{
 const {run,s}=observer();
 const one=run('cat pozdrav.txt | grep Linux | wc -l > broj.txt');
 assert.equal(one.output,'');
 assert.deepEqual(one.flow.map(step=>step.code),[0,0,0]);
 assert.equal(one.flow[1].text,'Dobro došli u Linux Akademiju!\n');
 assert.equal(one.flow[2].text,'1\n');
 assert.equal(one.flow[2].to,'/home/ucenik/broj.txt');
 assert.equal(one.flow[2].bytes,2);
 const two=run('cat < pozdrav.txt | grep Prozor | wc -l >> broj.txt');
 assert.equal(two.flow[0].from,'pozdrav.txt');
 assert.equal(two.flow[2].append,true);
 assert.deepEqual(two.flow.map(step=>step.code),[0,1,0]);
 assert.equal(two.flow[1].text,'');assert.equal(two.code,0);
 assert.equal(A.read(s,'broj.txt'),'1\n0\n');
 const failed=run('cat pozdrav.txt | nemaNaredbe > broj.txt',127);
 assert.equal(failed.flow.at(-1).error,true);assert.equal(failed.count,0);
 assert.equal(A.read(s,'broj.txt'),'1\n0\n');
});
test('Promjene · dugačak ispis skraćuje se samo u prikazu',()=>{
 const {run,s}=observer();
 A.put(s,'/home/ucenik/redci.txt','Žaba\n'.repeat(500));
 const large=run('cat redci.txt | wc -l');
 assert.equal(large.output,'500\n');assert.equal(large.flow[0].bytes,3000);
 assert.ok(large.flow[0].text.length<550);
 assert.equal(large.flow[1].text,'500\n');
});
test('Promjene · životni ciklus procesa i stanje servisa sada i pri uključivanju',()=>{
 const {run}=observer();
 assert.equal(run('sudo apt update').rows[0].key,'apt update');
 assert.equal(run('sudo apt install htop').rows[0].key,'htop');
 assert.match(run('renice -n 8 -p 425').rows[0].after,/NI 8/);
 assert.equal(run('kill -TERM 425').rows[0].after,'ne radi');
 const enabled=run('sudo systemctl enable ssh');
 assert.deepEqual(enabled.rows.map(r=>r.what),['Automatsko pokretanje']);
 const started=run('sudo systemctl start ssh');
 assert.deepEqual(started.rows.map(r=>r.what),['Stanje servisa','Pristup s klijenta']);
 assert.equal(started.rows[1].after,'dostupno');
 assert.ok(run('sudo ufw enable').rows.some(r=>r.key==='SSH'&&r.after==='blokirano'));
 assert.ok(run('sudo ufw allow 22/tcp').rows.some(r=>r.key==='SSH'&&r.after==='dostupno'));
 assert.ok(run('sudo ufw deny 22/tcp').rows.every(r=>r.key!=='SSH'));
 assert.ok(run('logger -t proba Uspjeh').rows.some(r=>r.key==='Dnevnik'));
});
test('Promjene · odmontiranje ne prikazuje datoteke kao obrisane',()=>{
 const {run,s}=observer();
 for(const line of A.Handbook.prepare.umount)run(line);
 run('sudo touch /mnt/proba/dokaz.txt');
 const d=run('sudo umount /mnt/proba');
 assert.equal(d.count,1);assert.equal(d.disk,'/mnt/proba');
 assert.equal(d.rows[0].what,'Točka montiranja');
 assert.ok(s.disk.saved['/dokaz.txt']);
 assert.equal(run('sudo mount /dev/sdb1 /mnt/proba').count,1);
 assert.equal(s.fs['/mnt/proba/dokaz.txt'].type,'file');
});
test('Promjene · članstva, sesije, status uvjeta i nepoznato ime',()=>{
 const {run}=observer();
 assert.ok(run('sudo groupadd karte').rows.some(r=>r.key==='karte'));
 assert.ok(run('sudo usermod -aG karte ana').rows.some(r=>r.key==='ana'&&r.after.includes('karte')));
 assert.ok(run('su - ana').rows.some(r=>r.what==='Račun'&&r.after==='ana'));
 assert.match(run('test -f nema.txt',1).description,/nije ispunjen/);
 assert.match(run('getent hosts nijeovdje',2).description,/nije pronađen/);
 assert.ok(run('exit').rows.some(r=>r.what==='Račun'&&r.after==='ucenik'));
});
