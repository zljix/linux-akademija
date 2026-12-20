/* Pokusi A i B kreću od jednakih, međusobno neovisnih stanja. */
(() => {
  'use strict';
  const { LA } = globalThis;
  LA.experiments = [
    {
      title: 'Hoće li prvi rezultat ostati zapisan?',
      intro: 'U datoteci bodovi.txt već je rezultat prvog mjerenja, broj 12. Naredba echo ispisuje novi rezultat, broj 15. U pokusu A taj ispis šalješ u datoteku znakom >, a u pokusu B znakovima >>. Naredba cat pokazuje sadržaj datoteke.',
      predict: 'U kojem će pokusu nakon upisa u datoteci ostati oba rezultata?',
      options: ['Samo u A.', 'Samo u B.', 'U oba pokusa.'],
      answer: 1,
      why: 'Znak > prazni postojeću datoteku prije upisa pa u A ostaje samo 15. Znakovi >> dodaju ispis na kraj. U B prvi redak već završava prijelomom retka pa su 12 i 15 u zasebnim redcima.',
      setup(s) { LA.put(s, '/home/ucenik/bodovi.txt', '12\n'); },
      a: ['cat bodovi.txt', 'echo 15 > bodovi.txt', 'cat bodovi.txt'],
      b: ['cat bodovi.txt', 'echo 15 >> bodovi.txt', 'cat bodovi.txt']
    },
    {
      title: 'Vidjeti naziv ili pročitati datoteku?',
      intro: 'Ana je vlasnica direktorija /srv/tim. Marko je u njegovoj grupi i ima pravo čitanja datoteke plan.txt. Zna njezinu putanju. Naredbom chmod Ana grupi na direktoriju daje samo r u A ili samo x u B. Pomoću sudo -u marko pokrećeš ls i cat s Markovim pravima.',
      predict: 'Kada Marko može pročitati plan.txt, čak i ako ne može ispisati popis imena u direktoriju?',
      options: ['Samo u A, kad direktorij ima grupno pravo r.', 'U oba pokusa jer datoteka ima grupno pravo r.', 'Samo u B, kad direktorij ima grupno pravo x.'],
      answer: 2,
      why: 'U A pravo r na direktoriju dopušta popis imena, ali bez x Marko ne može pristupiti datoteci. U B pravo x dopušta prolazak do poznatog imena. Tada pravo r na samoj datoteci omogućuje čitanje. Odbijen pristup u svakom pokusu odnosi se na drugu radnju.',
      setup(s) {
        LA.put(s, '/srv/tim', null, 0o700, 'ana', 'projekt');
        LA.put(s, '/srv/tim/plan.txt', 'Sastanak u 9 sati.\n', 0o640, 'ana', 'projekt');
      },
      a: ['sudo -u ana chmod g=r /srv/tim', 'sudo -u marko ls /srv/tim', 'sudo -u marko cat /srv/tim/plan.txt'],
      b: ['sudo -u ana chmod g=x /srv/tim', 'sudo -u marko ls /srv/tim', 'sudo -u marko cat /srv/tim/plan.txt']
    },
    {
      title: 'Što otkriva provjera SHA-256?',
      intro: 'U datoteci termin.txt piše „Sat 8”. Naredbom sha256sum spremiš početni sažetak u prije.sha256. U A naredbom chmod 600 ograničiš pristup na vlasnika. U B promijeniš samo jednu znamenku, uz istu veličinu datoteke. Provjera s opcijom -c ispisuje OK za podudaranje, a FAILED ako se sažeci razlikuju.',
      predict: 'U kojem će se pokusu sažetak razlikovati od početnoga?',
      options: ['Samo u B, nakon izmjene teksta.', 'Samo u A, nakon izmjene prava.', 'Ni u jednom jer je broj bajtova isti.'],
      answer: 0,
      why: 'Sažetak se računa iz bajtova sadržaja. U A promijenjene su dozvole pa provjera prolazi. U B znamenku 8 zamijenila je 9 pa se sažetak promijenio iako je veličina ista. Iz rezultata OK ne možeš zaključiti tko ima pristup datoteci.',
      setup(s) { LA.put(s, '/home/ucenik/termin.txt', 'Sat 8\n', 0o644); },
      a: ['sha256sum termin.txt > prije.sha256', 'chmod 600 termin.txt', 'ls -l termin.txt', 'cat termin.txt', 'sha256sum -c prije.sha256'],
      b: ['sha256sum termin.txt > prije.sha256', 'echo "Sat 9" > termin.txt', 'ls -l termin.txt', 'cat termin.txt', 'sha256sum -c prije.sha256']
    }
  ];
})();
