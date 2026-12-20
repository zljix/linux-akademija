'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const part of ['shell','access','system','security','scripts','workshops','labConditions'])
  require('../src/'+part+'.js');
const A = globalThis.LA, W = A.Work;
const lab = A.workshops.find(w => w.id === 'W15');
const tasks = lab.phases.flatMap(p => p.tasks);
const fresh = () => { const s = A.create(); lab.setup(s); return s; };
const check = (s,n,line) => tasks[n-1].check(s,A.run(s,line)) === true;
const verify = s => lab.verify.map(v => v.check(s));
const alternative = [
  '#!/bin/bash', '# Drugi naziv varijable', 'ulaz="$1"', 'if [ -f "$ulaz" ]; then',
  '  cat "$ulaz"', 'else', '  echo Zadaj datoteku', 'fi', ''
].join('\n');

function simulate(s,e) {
  if (e.length === 2) return A.run(s,e[0]);
  const [line,,path,user,value] = e;
  A.write(s,path,value,false,user);
  s.status = 0;
  return {cmd:'nano',code:0,user,path,args:[path],saved:true,line,out:'Spremljeno u '+path+'\n'};
}

function walkthrough(editor = false) {
  const s = fresh(), z = W.start(lab,s), rec = W.record();
  const answer = choice => {
    const e = {step:W.gate(z),choice};
    assert.equal(W.quiz(z,e,rec.log.push(e)),true);
  };
  const submit = e => {
    const r = simulate(s,e);
    W.step(z,s,r,rec.log.push(e));
    return r;
  };
  assert.deepEqual(verify(s),[false,false]);
  assert.deepEqual(lab.phases.map(p => [p.minutes,p.tasks.length]),[[15,2],[15,2],[15,2],[25,4],[20,2]]);
  let index = 0;
  for (const phase of lab.phases) {
    const demo = structuredClone(s);
    for (const cmd of phase.example) assert.equal(A.run(demo,cmd).code,0,cmd);
    for (const t of phase.tasks) {
      if (index === 2) answer((lab.predict.answer+1)%3);
      if (index === 6) answer(lab.predict.answer);
      assert.equal(W.gate(z),'task');
      if (index === 6 && editor) {
        const {editor:edit} = submit(['nano najava.sh',12]);
        assert.match(edit.text,/test -r/);
        submit(['nano '+edit.path,12,edit.path,edit.user,alternative]);
        assert.equal(z.i,index);
        submit(['bash -n ./najava.sh',12]);
      } else {
        for (const cmd of t.solution) {
          const r = submit([cmd,12]);
          assert.equal(r.code,[5,10].includes(index) ? 1 : 0,cmd+' → '+r.out);
        }
      }
      assert.equal(z.i,++index,t.goal);
    }
  }
  assert.equal(z.trail[2].code,0);
  assert.equal(z.trail[4].code,0);
  assert.match(z.trail[3].out,/Petak/);
  assert.match(z.trail[5].out,/redak 4: .*Is a directory/);
  assert.equal(z.trail[7].out,'Zadaj datoteku\n');
  assert.match(z.trail[10].out,/Permission denied/);
  assert.deepEqual(z.final,[true,true]);
  assert.equal(W.gate(z),'finish');
  return {s,z,submit,answer,rec};
}

test('W15 · 90 minuta, svi primjeri, dvije očekivane pogreške i obnova radnje po radnju', () => {
  for (const editor of [false,true]) {
    const {s,z,answer,rec} = walkthrough(editor);
    answer(lab.finish.answer);
    const parsed = JSON.parse(JSON.stringify(rec));
    W.validate(parsed,assert.ok);
    const replay = W.replay(lab,parsed,simulate);
    assert.deepEqual(replay.s,s);
    assert.deepEqual(replay.z.trail,z.trail);
    assert.equal(W.score(replay.z),100);
    assert.equal(W.gate(replay.z),'complete');
  }
});

test('W15 · novi ulazi, navodnici, broj argumenata i stvarni uzrok pogreške', () => {
  const s = fresh();
  assert.equal(check(s,1,'cat najava.sh'),false);
  assert.equal(check(s,1,'cat -n ~/najava.sh'),true);
  assert.equal(check(s,2,'bash -n vrsta.sh'),false);
  assert.equal(check(s,2,'bash najava.sh'),false);
  assert.equal(check(s,2,'bash -n ./najava.sh'),true);
  assert.equal(check(s,3,'test -f "Prva noc.txt"'),false);
  assert.equal(check(s,3,'test -r Prva\\ noc.txt'),true);
  assert.equal(check(s,4,'cat "Prva noc.txt"'),false);
  assert.equal(check(s,4,'bash najava.sh Prva noc.txt'),false);
  assert.equal(check(s,4,'bash najava.sh "Prva noc.txt" visak'),false);
  assert.equal(check(s,4,'bash ~/najava.sh "$HOME/Prva noc.txt"'),true);
  assert.equal(check(s,5,'test -r Dokumenti'),false);
  assert.equal(check(s,5,'test -r ./planovi'),true);
  assert.equal(check(s,6,'cat planovi'),false);
  assert.equal(check(s,6,'bash najava.sh Dokumenti'),false);
  assert.equal(check(s,6,'sudo bash najava.sh planovi'),false);
  assert.equal(check(s,6,'bash najava.sh planovi | cat'),false);
  assert.equal(check(s,6,'bash ./najava.sh ~/planovi'),true);
});

test('W15 · provjeri navodnike u izvršenom uvjetu i retku cat, ne u komentarima', () => {
  const s = fresh();
  const quoted = alternative.replace('"$1"','"${1}"').replaceAll('"$ulaz"','"${ulaz}"')
    .replace('  cat','\n  # Čitanje plana\n  cat');
  A.write(s,'najava.sh',quoted);
  assert.equal(check(s,7,'bash -n najava.sh'),true);
  assert.equal(verify(s)[0],true);
  for (const wrong of [
    alternative.replace('cat "$ulaz"','cat $ulaz'),
    quoted.replace('cat "${ulaz}"','cat ${ulaz}  # cat "${ulaz}"'),
    alternative.replace('-f "$ulaz"','-f $ulaz')
  ]) {
    A.write(s,'najava.sh',wrong);
    assert.equal(A.run(s,'bash najava.sh "Prva noc.txt"').out,A.read(s,'Prva noc.txt'));
    assert.equal(check(s,7,'bash -n najava.sh'),false,wrong);
    assert.equal(verify(s)[0],false);
  }
});

test('W15 · sintaksa sama po sebi nije dovoljna, obje grane moraju obraditi nove argumente', () => {
  const s = fresh();
  assert.equal(check(s,7,'bash -n najava.sh'),false);
  const invalid = alternative.replace('\nfi\n','\n');
  A.write(s,'najava.sh',invalid);
  assert.equal(A.run(s,'bash -n najava.sh').code,2);
  assert.equal(check(s,7,'bash -n najava.sh'),false);
  for (const wrong of [
    alternative.replace('-f','-d'),
    alternative.replaceAll('"$ulaz"','"Mars.txt"'),
    alternative.replaceAll('"$ulaz"','"$1"'),
    alternative.replace('cat "$ulaz"','echo "Mars promatramo u subotu u 21 h."'),
    alternative.replace('cat "$ulaz"','cat Mars.txt'),
    alternative.replace('echo Zadaj datoteku','echo Gotovo'),
    alternative.replace('cat "$ulaz"','touch trag.txt\ncat "$ulaz"')
  ]) {
    A.write(s,'najava.sh',wrong);
    assert.equal(A.run(s,'bash -n najava.sh').code,0);
    assert.equal(check(s,7,'bash -n najava.sh'),false,wrong);
    assert.equal(s.fs[A.path(s,'trag.txt')],undefined);
  }
  A.write(s,'najava.sh',alternative);
  assert.equal(check(s,7,'bash -n najava.sh'),true);
  assert.equal(check(s,8,'echo "Zadaj datoteku"'),false);
  assert.equal(check(s,8,'bash najava.sh Saturn.txt'),false);
  assert.equal(check(s,8,'bash najava.sh ./planovi'),true);
  assert.equal(check(s,9,'cat Mars.txt > subota.txt'),false);
  assert.equal(check(s,9,'bash najava.sh Mars.txt'),false);
  assert.equal(check(s,9,'bash najava.sh Mars.txt > drugo.txt'),false);
  assert.equal(check(s,9,'bash najava.sh ~/Mars.txt > ~/subota.txt'),true);
  assert.equal(check(s,10,'bash najava.sh planovi > uputa.txt'),false);
  assert.equal(check(s,10,'bash najava.sh ./Saturn.txt > uputa.txt'),true);
  assert.equal(check(s,11,'cat Mjesec.txt'),false);
  assert.equal(check(s,11,'bash najava.sh Mjesec.txt'),true);
  A.run(s,'chmod 644 Mjesec.txt');
  assert.equal(check(s,12,'bash najava.sh Mjesec.txt > srijeda.txt'),false);
  A.run(s,'chmod 600 Mjesec.txt');
  assert.equal(check(s,12,'bash ~/najava.sh ./Mjesec.txt > ~/srijeda.txt'),true);
  assert.deepEqual(verify(s),[true,true]);
});

test('W15 · završne provjere su neovisne, dijagnostika i popravak bez ponovnog početka', () => {
  const {s,z,submit,answer,rec} = walkthrough();
  const command = line => submit([line,12]);
  const saved = JSON.stringify(s);
  assert.deepEqual(verify(s),[true,true]);
  assert.equal(JSON.stringify(s),saved);
  command('pwd');
  command('ls -l');
  command('cd Dokumenti');
  assert.deepEqual(z.final,[true,true]);
  command('cd');
  command('cp najava.sh kopija.sh');
  command('echo "echo gotovo" > najava.sh');
  assert.deepEqual(z.final,[false,true]);
  assert.equal(W.gate(z),'repair');
  command('chmod 200 Mjesec.txt');
  assert.deepEqual(z.final,[false,false]);
  command('cp kopija.sh najava.sh');
  assert.deepEqual(z.final,[true,false]);
  command('chmod u+r Mjesec.txt');
  assert.deepEqual(z.final,[true,true]);
  for (const [name,n] of [['uputa.txt',10],['subota.txt',9],['srijeda.txt',12]]) {
    command('echo pogreska > '+name);
    assert.deepEqual(z.final,[true,false]);
    command(tasks[n-1].solution.at(-1));
    assert.deepEqual(z.final,[true,true]);
  }
  assert.equal(W.gate(z),'finish');
  answer(lab.finish.answer);
  assert.equal(W.score(W.replay(lab,rec,simulate).z),100);
});
