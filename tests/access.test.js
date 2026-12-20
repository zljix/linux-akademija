'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/shell.js');
require('../src/access.js');
const {LA} = globalThis;

function lab() {
  const s = LA.create();
  const run = (line, ok = true) => {
    const r = LA.run(s,line);
    assert.equal(r.code === 0,ok,line + ' => ' + JSON.stringify(r));
    return r.out;
  };
  return {s,run};
}

test('Računi, osnovna i dodatne grupe, sudo i ograničena sesija', () => {
  const {s, run} = lab();
  assert.equal(run('whoami'),'ucenik\n');
  run('groupadd tim',false);
  run('sudo groupadd tim');
  run('sudo useradd -m -U -s /bin/bash -G tim luka');
  run('sudo usermod -aG projekt luka');
  assert.equal(run('id -Gn luka'),'luka tim projekt\n');
  assert.match(run('getent group tim'),/^tim:x:\d+:luka\n$/);
  assert.match(s.fs['/etc/passwd'].text,/luka:x:\d+:\d+::\/home\/luka:\/bin\/bash/);
  assert.equal(s.fs['/home/luka'].owner,'luka');
  assert.equal(run('sudo -u luka whoami'),'luka\n');
  assert.equal(s.user,'ucenik');
  run('umask 077');
  run('su - luka');
  assert.equal(run('whoami'),'luka\n');
  assert.equal(s.cwd,'/home/luka');
  run('sudo groupadd testna',false);
  run('su - root',false);
  run('exit');
  assert.equal(s.cwd,'/home/ucenik');
  assert.equal(s.user,'ucenik');
  assert.equal(run('umask'),'0077\n');
  run('sudo usermod -G projekt luka');
  assert.equal(run('groups luka'),'luka : luka projekt\n');
  assert.match(run('getent group tim'),/^tim:x:\d+:\n$/);
});

test('Dozvole datoteke ovise i o prolasku kroz svaki direktorij', () => {
  const {s,run} = lab();
  LA.put(s,'/srv/tim',null,0o740,'ana','projekt');
  LA.put(s,'/srv/tim/uputa','Rad\n',0o640,'ana','projekt');
  assert.equal(LA.perm(s,'/srv/tim/uputa','marko'),4);
  assert.equal(run('sudo -u marko test -r /srv/tim/uputa',false),'');
  run('sudo -u marko stat /srv/tim/uputa',false);
  run('sudo -u marko chmod g+x /srv/tim',false);
  run('sudo -u ana chmod g+x /srv/tim');
  run('sudo -u marko test -r /srv/tim/uputa');
  run('sudo -u marko test -w /srv/tim/uputa',false);
  run('sudo -u marko test -w /srv/tim',false);
  run('sudo -u iva test -r /srv/tim/uputa',false);
  run('sudo -u ana test -w /srv/tim/uputa');
  run('sudo test -x /srv/tim/uputa',false);
  assert.equal(run('stat -c "%A %a %U:%G" /srv/tim'), 'drwxr-x--- 750 ana:projekt\n');
});

test('ACL imenovanoga korisnika ima prednost nad grupom i poštuje masku', () => {
  const {s,run} = lab();
  const p = '/tmp/plan';
  LA.put(s,p,'Start',0o660,'ucenik','projekt');
  run('setfacl -m u:marko:r--,u:iva:rw- /tmp/plan');
  assert.equal(LA.perm(s,p,'ana'),6);
  assert.equal(LA.perm(s,p,'marko'),4);
  assert.equal(LA.perm(s,p,'iva'),6);
  run('setfacl -m m::r-- /tmp/plan');
  assert.equal(LA.perm(s,p,'iva'),4);
  assert.equal(LA.perm(s,p,'ana'),4);
  assert.equal(LA.perm(s,p,'ucenik'),6);
  assert.match(run('getfacl /tmp/plan'),/user:iva:rw-\s+#effective:r--/);
  assert.equal(s.fs[p].mode,0o640);
  run('chmod g+w /tmp/plan');
  assert.equal(LA.perm(s,p,'iva'),6);
  assert.equal(LA.perm(s,p,'marko'),4);
  run('setfacl -x u:marko /tmp/plan');
  assert.equal(LA.perm(s,p,'marko'),6);
  run('setfacl -m m::--- /tmp/plan');
  run('setfacl -b /tmp/plan');
  assert.equal(s.fs[p].mode,0o660);
  assert.equal(LA.perm(s,p,'iva'),0);
  assert.deepEqual(s.fs[p].acl,{});
});

test('ACL grupni zapis, isključeni korisnik, maska i umask', () => {
  const {s,run} = lab();
  const p = '/tmp/plan';
  LA.put(s,p,'Start',0o604);
  run('setfacl -m g:projekt:rw-,u:iva:--- /tmp/plan');
  assert.equal(LA.perm(s,p,'iva'),0);
  assert.equal(LA.perm(s,p,'marko'),6);
  run('setfacl -m m::r-- /tmp/plan');
  run('setfacl -n -m u:iva:rw- /tmp/plan');
  assert.equal(LA.perm(s,p,'iva'),4);
  run('chmod u=rw,g=r,o= /tmp/plan');
  assert.equal(s.fs[p].mode,0o640);
  run('umask 027');
  LA.write(s,'/tmp/proba','Sadržaj');
  assert.equal(s.fs['/tmp/proba'].mode,0o640);
  run('umask u=rwx,g=rwx,o=');
  assert.equal(run('umask'),'0007\n');
  assert.equal(s.fs['/tmp/proba'].mode,0o640);
});

test('setgid nasljeđuje grupu, umask određuje prava, chown zahtijeva ovlasti', () => {
  const {s,run} = lab();
  LA.put(s,'/srv/razred',null,0o770,'root','projekt');
  run('sudo chmod g+s /srv/razred');
  assert.equal(run('stat -c %A /srv/razred'),'drwxrws---\n');
  run('umask 002');
  LA.write(s,'/srv/razred/tekst','',false,'ana');
  assert.equal(s.fs['/srv/razred/tekst'].group,'projekt');
  assert.equal(s.fs['/srv/razred/tekst'].mode,0o664);
  run('sudo -u ana chown marko /srv/razred/tekst',false);
  run('sudo chown marko:projekt /srv/razred/tekst');
  assert.equal(s.fs['/srv/razred/tekst'].owner,'marko');
});

test('Pogrešni ulazi ne mijenjaju korisnike i prava', () => {
  const {s,run} = lab();
  const original = JSON.stringify([s.users,s.groups,s.fs]);
  for (const cmd of ['sudo useradd -m __proto__','sudo usermod -aG sudo constructor','sudo groupadd prototype','id toString',
    'sudo useradd -m -G nepoznata borna','sudo useradd -m ana','sudo useradd -m -s','sudo usermod -a iva',
    'setfacl -m u:ana:rwx,u:constructor:rwx pozdrav.txt','setfacl -m z:ana:rwx pozdrav.txt','setfacl -m u:iva:xyz pozdrav.txt',
    'chmod 928 pozdrav.txt','chown :projekt pozdrav.txt','umask 888']) {
    run(cmd,false);
    assert.equal(JSON.stringify([s.users,s.groups,s.fs]),original);
  }
  assert.equal(s.umask,0o022);
});

test('LV09 uspješna čitanja i odbijeni pokušaji stvaranja, pisanja i brisanja', () => {
  const {s,run} = lab();
  run('sudo groupadd sis_citatelji');
  run('sudo useradd -m -s /bin/bash sis_cit');
  run('sudo usermod -aG sis_citatelji sis_cit');
  run('mkdir /tmp/SIS_LV09');
  run('sudo chgrp sis_citatelji /tmp/SIS_LV09');
  run('chmod 750 /tmp/SIS_LV09');
  run('echo Obavijest > /tmp/SIS_LV09/uputa.txt');
  run('sudo chgrp sis_citatelji /tmp/SIS_LV09/uputa.txt');
  run('chmod 640 /tmp/SIS_LV09/uputa.txt');
  assert.equal(run('sudo -u sis_cit cat /tmp/SIS_LV09/uputa.txt'),'Obavijest\n');
  run('sudo -u sis_cit touch /tmp/SIS_LV09/novo.txt',false);
  run('sudo -u sis_cit test -w /tmp/SIS_LV09/uputa.txt',false);
  assert.equal(run('echo $?'),'1\n');
  run('sudo -u sis_cit rm /tmp/SIS_LV09/uputa.txt',false);
  run('sudo -u iva cat /tmp/SIS_LV09/uputa.txt',false);
  assert.equal(s.fs['/tmp/SIS_LV09/uputa.txt'].text,'Obavijest\n');
  assert.equal(s.fs['/tmp/SIS_LV09/novo.txt'],undefined);
  run('chmod g+w /tmp/SIS_LV09');
  run('sudo -u sis_cit rm /tmp/SIS_LV09/uputa.txt');
  assert.equal(s.fs['/tmp/SIS_LV09/uputa.txt'],undefined);
});

test('Promjena računa izolira radni direktorij i povratak', () => {
  const {s,run} = lab();
  run('cd Dokumenti');
  run('su - ana');
  run('cd -',false);
  run('cd /srv');
  run('exit');
  assert.equal(s.cwd,'/home/ucenik/Dokumenti');
  assert.equal(run('cd -'),'/home/ucenik\n');
  run('sudo usermod -G projekt ucenik');
  run('su - root',false);
});
