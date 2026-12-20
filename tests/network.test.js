'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
for (const part of ['shell','access','system','security','network']) require('../src/'+part+'.js');
const A = globalThis.LA;
const http = 'klijent curl http://ubuntu';
const ssh = 'klijent ssh ucenik@ubuntu hostname';
const smb = 'klijent smbclient -L ubuntu';
const local = 'curl http://localhost';
function lab(){
  const s = A.create();
  const run = line => A.run(s,line);
  const admin = (...commands) => commands.forEach(cmd => {
    const r = run('sudo '+cmd);
    assert.equal(r.code,0,cmd+' · '+r.out);
  });
  return {s,run,admin};
}
test('Mreža · zaustavljeni servis i blokirana veza daju različit dokaz',()=>{
  const {s,run,admin} = lab();
  const first = run(http);
  assert.equal(first.code,7);
  assert.equal(first.network.allowed,true);
  assert.equal(first.network.active,false);
  assert.match(first.out,/refused/);
  admin('ufw default deny incoming','ufw enable');
  assert.equal(run(http).code,28);
  assert.equal(run(local).code,7);
  admin('systemctl start apache2');
  assert.equal(run(local).code,0);
  assert.equal(run(http).code,28);
  const blocked = run(http);
  assert.match(blocked.out,/timed out/);
  assert.equal(blocked.network.active,true);
  assert.equal(blocked.network.allowed,false);
  assert.equal(blocked.network.reachable,false);
  assert.equal(blocked.network.service,'apache2');
  admin('ufw allow 80/tcp');
  const ok = run(http);
  assert.equal(ok.code,0);
  assert.match(ok.out,/Školski HTTP/);
  assert.deepEqual(ok.network,{service:'apache2',...A.networkCheck(s,'apache2')});
  assert.equal(ok.network.reachable,true);
  admin('systemctl stop apache2');
  assert.equal(run(http).code,7);
});
test('Mreža · prvo odgovarajuće pravilo i zadana politika',()=>{
  const {s,run,admin}=lab();
  admin('systemctl start apache2','ufw default allow incoming','ufw allow 22/tcp',
        'ufw deny 80/tcp','ufw allow 80/tcp');
  assert.equal(run(http).code,0);
  admin('ufw enable');
  assert.equal(run(http).code,28);
  assert.match(A.networkCheck(s,'apache2').reason,/Pravilo 2/);
  admin('ufw delete deny 80/tcp');
  assert.equal(run(http).code,0);
  admin('ufw deny 80/tcp');
  assert.equal(run(http).code,0);
  admin('ufw delete allow 80/tcp');
  assert.equal(run(http).code,28);
  admin('ufw disable');
  assert.equal(run(http).code,0);
  admin('ufw enable','ufw delete deny 80/tcp');
  assert.equal(run(http).code,0);
  assert.match(A.networkCheck(s,'apache2').reason,/Zadana politika/);
});
test('Mreža · odvojene provjere SSH-a, HTTP-a i Sambe rade i nakon obnove',()=>{
  const {s,run,admin}=lab();
  admin('systemctl start ssh','systemctl start smbd','systemctl start apache2',
        'ufw enable','ufw allow 22/tcp');
  assert.equal(run(http).code,28);
  assert.equal(run(ssh).code,0);
  assert.match(run(ssh).out,/\nubuntu\n$/);
  assert.equal(run(smb).code,1);
  assert.equal(run('smbclient -L localhost').code,0);
  admin('ufw allow 445/tcp','ufw delete allow 22/tcp');
  assert.equal(run('ssh ucenik@localhost hostname').code,0);
  assert.equal(run(ssh).code,255);
  assert.equal(run(smb).code,0);
  assert.match(run(smb).out,/razmjena/);
  const copy = JSON.parse(JSON.stringify(s));
  assert.deepEqual(A.run(copy,smb).network,run(smb).network);
  for (const [service,port] of [['apache2',80],['ssh',22],['smbd',445]])
    assert.equal(A.networkCheck(copy,service).port,port);
});
test('Mreža · samo pripremljeni poslužitelj i točno određene radnje',()=>{
  const {s,run,admin} = lab();
  admin('systemctl start apache2');
  assert.match(run('klijent --help').out,/simulatora/);
  assert.equal(run('klijent curl http://192.168.56.20:80/').code,0);
  for(const cmd of [
    'klijent curl http://example.invalid','klijent curl http://ubuntu:81',
    'klijent curl http://ubuntu/file','klijent curl http://localhost',
    'klijent ssh ucenik@ubuntu hostname extra','klijent ssh root@ubuntu pwd',
    'klijent smbclient -L drugi','klijent pwd','klijent klijent curl http://ubuntu'
  ]){
    const r = run(cmd);
    assert.equal(r.code,2,cmd);
    assert.equal(r.network,undefined);
  }
  assert.throws(()=>A.networkCheck(s,'constructor'));
  assert.ok(run('curl http://ubuntu').code);
});
