'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/shell.js');
require('../src/access.js');
require('../src/basics.js');
const {LA} = globalThis;

function lab(id, number) {
  const lesson = LA.lessons.find(item => item.id === id);
  const s = LA.create();
  lesson.setup?.(s);
  for (const prior of lesson.tasks.slice(0, number - 1)) {
    for (const cmd of prior.solution) assert.equal(LA.run(s,cmd).code, 0, cmd);
  }
  const task = lesson.tasks[number - 1];
  return {s, task, accepts: cmd => task.check(s, LA.run(s, cmd))};
}

test('Prvih osam lekcija ima izvršive primjere i 40 provjerljivih zadataka', () => {
  assert.equal(LA.lessons.length, 8);
  for (const lesson of LA.lessons) {
    const s = LA.create();
    lesson.setup?.(s);
    const demo = LA.run(structuredClone(s), lesson.example);
    assert.equal(demo.code, 0, lesson.example);
    assert.equal(lesson.tasks.length, 5);
    for (const task of lesson.tasks) {
      // Ne prihvaćamo puko ispisivanje naputka ili putanje kao radnju.
      for (const cmd of ['echo ucenik', 'echo /home/ucenik', 'echo 5', 'echo "08:03 WARN disk"', 'help']) {
        assert.ok(!task.check(s, LA.run(s, cmd)), lesson.id + ' ' + task.goal + ' ' + cmd);
      }
      let result;
      for (const line of task.solution) {
        result = LA.run(s, line);
        assert.equal(result.code, 0, line + ' ' + result.out);
      }
      assert.equal(task.check(s, result), true, lesson.id + ' ' + task.goal);
    }
    assert.ok(lesson.quiz.options[lesson.quiz.answer]);
  }
});

test('Nazivi razlikuju velika i mala slova. Alternativne ispravne putanje prolaze.', () => {
  const {accepts} = lab('L01', 5);
  assert.ok(!accepts('cat raspored.txt'));
  assert.ok(!accepts('echo "Petak u 8 sati" | cat'));
  assert.ok(accepts('cat ~/./Raspored.txt'));
  const relative = lab('L03', 4);
  assert.ok(!relative.accepts('cat ~/Preuzimanja/prijava.txt'));
  assert.ok(relative.accepts('cat ./../../Preuzimanja/prijava.txt'));
  const hidden = lab('L02', 2);
  assert.ok(!hidden.accepts('ls'));
  assert.ok(hidden.accepts('ls -la'));
});

test('Pogrešan tip objekta, izgubljena arhiva i gubitak retka ruše provjeru', () => {
  const folder = lab('L04', 1);
  assert.ok(!folder.accepts('touch Laboratorij'));
  const archive = lab('L05', 5);
  assert.ok(!archive.accepts('rmdir Privremeno'));
  archive.accepts('rm Arhiva/zapis.txt');
  archive.accepts('rm Privremeno/.proba');
  assert.ok(!archive.accepts('rmdir Privremeno'));
  const append = lab('L07', 2);
  assert.ok(!append.accepts('echo Petak > dani.txt'));
  append.accepts('echo Utorak > dani.txt');
  assert.ok(append.accepts('echo Petak >> dani.txt'));
});

test('Isti zadatak prihvaća uređivač i preusmjeravanje, ali ne i djelomičan zapis', () => {
  const {s, task} = lab('L06', 4);
  const {editor} = LA.run(s, 'nano obavijest.txt');
  assert.ok(editor);
  LA.write(s, editor.path, 'Vježba počinje', false, editor.user);
  assert.ok(!task.check(s, {cmd:'nano',code:0,saved:true}));
  LA.write(s, editor.path, 'Vježba počinje u 10 sati.', false, editor.user);
  assert.ok(task.check(s, {cmd:'nano',code:0,saved:true}));
});

test('Provjera pretraživanja razlikuje staru i aktualnu pogrešku', () => {
  const search = lab('L08', 3);
  assert.ok(!search.accepts('grep ERROR Dnevnici/app.log'));
  assert.ok(!search.accepts('grep -i ERROR Dnevnici/Staro/stroj.log'));
  assert.ok(!search.accepts('grep -F "" Dnevnici/app.log'));
  assert.ok(search.accepts('grep -Fi Error ~/Dnevnici/app.log'));
  const report = lab('L08', 5);
  assert.ok(!report.accepts('grep -i ERROR Dnevnici/Staro/stroj.log > izvjestaj.txt'));
  assert.ok(report.accepts('cat Dnevnici/app.log | grep -i ERROR > izvjestaj.txt'));
});
