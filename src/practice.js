/* Samostalni slučajevi. Ocjenjuje se stanje pri predaji, bez pamćenja prolaznih uspjeha. */
(() => {
  'use strict';
  const A = globalThis.LA;
  A.challenges = [];
  const task = (goal, solution, check) => ({goal, solution, check});
  const home = '/home/ucenik/';
  const matches = (s, path, text) => s.fs[path]?.type === 'file' &&
    A.can(s, path, 4, 'ucenik') && s.fs[path].text === text;
  const report = (s, path, text) => matches(s, path, text) || matches(s, path, text + '\n');

  const names = 'Robotika\nElektronika\nRobotika\nLinux\nMreže\nLinux\nElektronika\n';
  const log = '08:15 OK Robotika\n08:16 ODBIJENO Linux\n08:18 OK Mreže\n08:22 Odbijeno Robotika\n08:29 OK Linux\n08:30 odbijeno Elektronika\n';
  const rooms = 'Robotika 4\nElektronika 6\nLinux 7\nMreže 8\n';
  const current = home + 'Preuzimanja/radionice.txt';
  const eventLog = home + 'Preuzimanja/prijave.log';
  A.challenges.push({
    id: 'P01',
    title: 'Dan otvorenih vrata',
    intro: 'U Preuzimanjima su ovogodišnje prijave, a u Dokumentima je ostao prošlogodišnji popis. Pripremi materijale za dežurne učenike. Sve navedene relativne putanje počinju u tvojoj osobnoj mapi.',
    setup(s) {
      A.put(s, current, names);
      A.put(s, eventLog, log);
      A.put(s, home + 'Preuzimanja/.prostorije', rooms);
      A.put(s, home + 'Dokumenti/radionice.txt', 'Fotografija\nRobotika\n');
      A.put(s, home + 'Arhiva', null);
    },
    tasks: [
      task('Pripremi direktorij `Dezurstvo/Jutro` i u njemu praznu datoteku `biljeske.txt`.',
        ['mkdir -p Dezurstvo/Jutro', 'touch Dezurstvo/Jutro/biljeske.txt'],
        s => matches(s, home + 'Dezurstvo/Jutro/biljeske.txt', '')),
      task('Kopiju ovogodišnjeg popisa `Preuzimanja/radionice.txt` spremi kao `Arhiva/izvornik.txt`. Sačuvaj izvorni popis.',
        ['cp Preuzimanja/radionice.txt Arhiva/izvornik.txt'],
        s => matches(s, current, names) && matches(s, home + 'Arhiva/izvornik.txt', names)),
      task('U mapi `Preuzimanja` pronađi skrivenu datoteku s rasporedom prostorija. Premjesti je u `Dokumenti` pod nazivom `dvorane.txt`.',
        ['ls -a Preuzimanja', 'mv Preuzimanja/.prostorije Dokumenti/dvorane.txt'],
        s => !s.fs[home + 'Preuzimanja/.prostorije'] && matches(s, home + 'Dokumenti/dvorane.txt', rooms)),
      task('Iz ovogodišnjeg popisa izradi `Dokumenti/ponuda.txt`. Navedi svaku radionicu samo jednom, abecednim redom, svaku u svojem retku.',
        ['sort Preuzimanja/radionice.txt | uniq > Dokumenti/ponuda.txt'],
        s => report(s, home + 'Dokumenti/ponuda.txt', 'Elektronika\nLinux\nMreže\nRobotika')),
      task('Iz `Preuzimanja/prijave.log` izdvoji cijele retke s oznakom `odbijeno` u `Dokumenti/provjera.txt`, bez obzira na veličinu slova. Zadrži redoslijed i sačuvaj dnevnik.',
        ['grep -i odbijeno Preuzimanja/prijave.log > Dokumenti/provjera.txt'],
        s => matches(s, eventLog, log) && report(s, home + 'Dokumenti/provjera.txt', '08:16 ODBIJENO Linux\n08:22 Odbijeno Robotika\n08:30 odbijeno Elektronika'))
    ],
    quiz: {
      q: 'U završnom izvještaju već su jutarnje prijave. Kako im dodaješ večernje iz datoteke vecer.txt bez gubitka jutarnjih?',
      options: ['cat vecer.txt > izvjestaj.txt', 'cat izvjestaj.txt >> vecer.txt', 'cat vecer.txt >> izvjestaj.txt'],
      answer: 2,
      why: 'Ulaz je večernji popis. Operator `>>` dodaje ga na kraj izvještaja i zadržava jutarnje prijave.'
    }
  });

  const guide = 'Uvezi snimke. Provjeri zvuk. Izvezi najavu.\n';
  const format = '1920 x 1080\n25 fps\n';
  A.challenges.push({
    id: 'P02',
    title: 'Priprema školskog studija',
    intro: 'Na računalu se još obrađuje jučerašnja snimka. Pripremi ga za novu montažerku bez prekidanja obrade. U osobnoj mapi računa `ucenik` čekaju te dvije datoteke za arhiviranje.',
    setup(s) {
      A.put(s, home + 'upute.txt', guide);
      A.put(s, home + 'format.txt', format);
      s.services.cron.active = false;
      s.services.cron.enabled = false;
      A.logEvent(s, 'systemd', 'Stopped cron.service.');
    },
    tasks: [
      task('Pripremi račun `nina` s vlastitim, upotrebljivim direktorijem `/home/nina`. Dodaj je u grupu `projekt`, bez članstva u grupi `sudo`.',
        ['sudo useradd -m nina', 'sudo usermod -aG projekt nina'],
        s => {
          const u = s.users.nina, dir = s.fs['/home/nina'];
          return u?.home === '/home/nina' && dir?.type === 'dir' && dir.owner === 'nina' &&
            A.can(s, u.home, 7, 'nina') && !['/bin/false', '/usr/sbin/nologin'].includes(u.shell) &&
            u.groups.includes('projekt') && !u.groups.includes('sudo');
        }),
      task('Osvježi popis dostupnih paketa i instaliraj alat `htop` za praćenje opterećenja.',
        ['sudo apt update', 'sudo apt install htop'],
        s => s.updated === true && s.packages.includes('htop')),
      task('Pronađi proces `render` i postavi mu vrijednost nice na `12`. Ostavi ga aktivnim i nemoj mijenjati proces `indeks`.',
        ['ps -e', 'renice -n 12 -p 421'],
        s => s.processes.some(p => p.name === 'render' && p.ni === 12) &&
          s.processes.some(p => p.name === 'indeks' && p.ni === 5)),
      task('Servis `cron` za zakazane poslove trenutačno ne radi. Osiguraj da radi odmah i da se automatski pokreće pri podizanju sustava.',
        ['sudo systemctl enable cron', 'sudo systemctl start cron'],
        s => s.services.cron.active && s.services.cron.enabled),
      task('U `/home/ucenik` izradi arhivu `studio.tar` sa samo dvije datoteke na najvišoj razini, `upute.txt` i `format.txt`. Sačuvaj izvornike.',
        ['tar -cf studio.tar upute.txt format.txt', 'tar -tf studio.tar'],
        s => {
          const path = home + 'studio.tar', rows = A.archiveContents(s, path);
          return A.can(s, path, 4, 'ucenik') && rows.length === 2 &&
            [['upute.txt', guide], ['format.txt', format]].every(([name, text]) =>
              matches(s, home + name, text) && rows.some(([key, value]) => key === name && value === text));
        })
    ],
    quiz: {
      q: 'Na drugom računalu status servisa prikazuje active i disabled. Što iz toga možeš zaključiti?',
      options: ['Sada radi, ali automatsko pokretanje tog servisa nije omogućeno.', 'Sada ne radi, ali će se sam pokrenuti.', 'Servis nije instaliran.'],
      answer: 0,
      why: 'Oznaka active opisuje trenutačno stanje. Oznaka disabled govori da pokretanje nije omogućeno naredbom enable. Servis se i dalje može pokrenuti ručno ili preko druge jedinice.'
    }
  });

  const board = '/srv/odbor', results = board + '/bodovi.txt', appeals = board + '/prigovori.txt';
  const scores = 'T01 72\nT02 86\nT03 79\n';
  const requests = 'T03 traži provjeru drugog zadatka.\n';
  const approved = 'Prigovori se primaju do 14 sati.\n';
  const outdated = 'Prigovori se primaju do 12 sati.\n';
  const ref = () => A.sha256(approved) + '  ' + board + '/pravila.txt\n';
  const owned = n => n?.owner === 'ucenik' && n.group === 'projekt';
  const standard = (n, mode) => owned(n) && n.mode === mode && Object.keys(n.acl).length === 0;
  const team = s => Object.keys(s.users).filter(u => s.users[u].groups.includes('projekt')).sort().join(',') === 'ana,marko' &&
    ['ana', 'marko', 'iva'].every(u => !s.users[u].groups.includes('sudo'));
  A.challenges.push({
    id: 'P03',
    title: 'Rezultati natjecanja',
    intro: 'Prije objave rezultata zaštiti radne datoteke odbora u `/srv/odbor` i vrati odobrena pravila. Ana i Marko članovi su grupe `projekt`, a Iva nije. Sačuvaj vlasništvo i sadržaj bodova i prigovora. Radiš na lokalnoj konzoli simulatora.',
    setup(s) {
      A.put(s, board, null, 0o777, 'ucenik', 'projekt');
      A.put(s, results, scores, 0o666, 'ucenik', 'projekt');
      A.put(s, appeals, requests, 0o600, 'ucenik', 'projekt');
      A.put(s, board + '/pravila.txt', 'Rok još nije potvrđen.\n', 0o640, 'ucenik', 'projekt');
      A.put(s, '/opt/A.txt', outdated, 0o444, 'root');
      A.put(s, '/opt/B.txt', approved, 0o444, 'root');
      A.put(s, '/opt/odobreno.sha256', ref(), 0o444, 'root');
      s.ufw = {active:true, policy:'allow', rules:[{port:80, action:'allow'}]};
      s.services.ssh.active = true;
    },
    tasks: [
      task('Na direktoriju `/srv/odbor` postavi klasične dozvole bez ACL iznimaka. Zadrži Anu i Marka kao jedine članove grupe bez dodjele administratorskih ovlasti. Vlasniku ostavi sva prava, grupi popis i prolazak, a ostalima uskrati sva prava.',
        ['chmod 750 /srv/odbor'],
        s => team(s) && s.fs[board]?.type === 'dir' && standard(s.fs[board], 0o750) && A.can(s, board, 7, 'ucenik') &&
          ['ana', 'marko'].every(u => A.can(s, board, 5, u) && !A.can(s, board, 2, u)) && !A.can(s, board, 1, 'iva')),
      task('Na `bodovi.txt` upotrijebi klasične dozvole bez ACL iznimaka. Vlasnik čita i piše, grupa samo čita, ostali nemaju prava.',
        ['chmod 640 /srv/odbor/bodovi.txt'],
        s => matches(s, results, scores) && standard(s.fs[results], 0o640) && A.can(s, results, 6, 'ucenik') &&
          ['ana', 'marko'].every(u => A.can(s, results, 4, u) && !A.can(s, results, 2, u)) && !A.can(s, results, 4, 'iva')),
      task('Na `prigovori.txt` zadrži čitanje i pisanje vlasniku. Dodaj korisnici `ana` samo čitanje preko imenovanog ACL zapisa. Nikome drugome ne dodjeljuj prava.',
        ['setfacl -m u:ana:r-- /srv/odbor/prigovori.txt'],
        s => {
          const n = s.fs[appeals];
          return owned(n) && matches(s, appeals, requests) && (n.mode & ~0o070) === 0o600 &&
            n.acl['g:'] === 0 && n.acl['u:ana'] === 4 && A.perm(s, appeals, 'ana') === 4 &&
            Object.entries(n.acl).every(([k, v]) => ['g:', 'm:', 'u:ana'].includes(k) || v === 0) &&
            A.can(s, appeals, 6, 'ucenik') && A.can(s, appeals, 4, 'ana') && !A.can(s, appeals, 2, 'ana') &&
            !A.can(s, appeals, 4, 'marko') && !A.can(s, appeals, 4, 'iva');
        }),
      task('Između `/opt/A.txt` i `/opt/B.txt` odaberi odobrenu kopiju za `/srv/odbor/pravila.txt`. Obnovljeni sadržaj mora odgovarati sažetku iz neizmijenjenog popisa `/opt/odobreno.sha256`.',
        ['cat /opt/odobreno.sha256', 'sha256sum /opt/A.txt /opt/B.txt', 'cp /opt/B.txt /srv/odbor/pravila.txt', 'sha256sum -c /opt/odobreno.sha256'],
        s => matches(s, board + '/pravila.txt', approved) && owned(s.fs[board + '/pravila.txt']) &&
          matches(s, '/opt/odobreno.sha256', ref())),
      task('Zadrži SSH aktivnim. Uključenom vatrozidu UFW postavi zadanu zabranu dolaznog prometa i ostavi samo jedno pravilo koje dopušta `22/tcp`. Ukloni staro dopuštenje za `80/tcp`.',
        ['sudo ufw allow 22/tcp', 'sudo ufw default deny incoming', 'sudo ufw delete allow 80/tcp', 'sudo ufw status verbose'],
        s => s.services.ssh.active && s.ufw.active && s.ufw.policy === 'deny' && s.ufw.rules.length === 1 &&
          s.ufw.rules[0].action === 'allow' && s.ufw.rules[0].port === 22)
    ],
    quiz: {
      q: 'Na drugom sustavu datoteka ima dozvole 640, ali direktorij ima 770. Marko pripada grupi obiju stavki. Ako nema dodatnih ograničenja, što može učiniti?',
      options: ['Može dopisati sadržaj u postojeću datoteku.', 'Može ukloniti ime datoteke iz direktorija premda nema pravo pisanja u datoteku.', 'Može samo čitati datoteku i nema mogućnost uklanjanja.'],
      answer: 1,
      why: 'Član grupe ima samo čitanje sadržaja datoteke, ali ima pisanje i prolazak na direktoriju. To mu omogućuje uklanjanje stavke iz tog direktorija.'
    }
  });
})();
