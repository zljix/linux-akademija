/* Kratki priručnik modela. Primjeri su tekst i otvaranje stranice ih ne izvršava. */
(() => {
  'use strict';
  const A = globalThis.LA;
  const manual = A.manual = Object.create(null);
  function page(name, purpose, usage, example) {
    manual[name] = {purpose, usage, example};
  }

  page('man', 'Otvara priručnik simulatora. Opcija -k traži po nazivu, opisu i uporabi.',
    'man NAREDBA\nman -k IZRAZ', 'man -k direktorij');
  page('help', 'Ispisuje popis naredbi i osnovne primjere rada u terminalu.',
    'help', 'help');
  page('clear', 'Čisti ispis terminala. Datoteke i trenutni direktorij ostaju sačuvani.',
    'clear', 'clear');
  page('sudo', 'Izvršava jednu naredbu kao root ili kao korisnik odabran opcijom -u.',
    'sudo [-u KORISNIK] NAREDBA [ARGUMENTI]', 'sudo -u ana whoami');

  // Datoteke i direktoriji
  page('pwd', 'Ispisuje punu putanju do trenutnog radnog direktorija.',
    'pwd', 'pwd');
  page('cd', 'Mijenja radni direktorij. Bez argumenta otvara kućni direktorij, uz .. nadređeni, a uz - prethodni.',
    'cd [DIREKTORIJ]', 'cd Dokumenti');
  page('ls', 'Prikazuje sadržaj direktorija. Opcija -l dodaje pojedinosti, a -a prikazuje i skrivene stavke.',
    'ls [-la] [PUTANJA]', 'ls -la Dokumenti');
  page('mkdir', 'Stvara direktorij. Opcija -p stvara i sve potrebne nadređene direktorije.',
    'mkdir [-p] [-m DOZVOLE] DIREKTORIJ', 'mkdir -p proba/slike');
  page('touch', 'Stvara praznu datoteku ako još ne postoji. Postojeći sadržaj ostaje sačuvan.',
    'touch DATOTEKA', 'touch proba.txt');
  page('rmdir', 'Uklanja prazan direktorij.',
    'rmdir DIREKTORIJ', 'rmdir proba');
  page('rm', 'Briše datoteku. Opcija -r briše direktorij sa svim sadržajem, pa prvo provjeri putanju.',
    'rm [-r] PUTANJA', 'rm proba.txt');
  page('mv', 'Premješta ili preimenuje datoteku ili direktorij. Opcija -n čuva postojeće odredište.',
    'mv [-n] IZVOR ODREDIŠTE', 'mv -n proba.txt nacrt.txt');
  page('cp', 'Kopira datoteku. Opcija -r uključuje sadržaj direktorija, a -n čuva postojeće odredište.',
    'cp [-r] [-n] IZVOR ODREDIŠTE', 'cp -n pozdrav.txt kopija.txt');
  page('nano', 'Otvara uređivač teksta. Novu datoteku stvaraš spremanjem u uređivaču.',
    'nano DATOTEKA', 'nano proba.txt');
  page('find', 'Traži po direktoriju i poddirektorijima. Tip f znači datoteka, a d direktorij. Uzorak imena stavi u navodnike.',
    'find [DIREKTORIJ] [-type f|d] [-name UZORAK]', 'find . -type f -name "*.txt"');

  // Tekst i cjevovodi
  page('echo', 'Ispisuje tekst. Znak > zamjenjuje sadržaj datoteke, a >> dodaje tekst na kraj.',
    'echo [-n] [-e] [TEKST]', 'echo "Lijep dan" > proba.txt');
  page('cat', 'Ispisuje sadržaj jedne ili više datoteka redom. Opcija -n dodaje brojeve redaka.',
    'cat [-n] [DATOTEKA ...]', 'cat -n pozdrav.txt');
  page('grep', 'Izdvaja retke koji sadrže doslovni tekst. Opcija -i zanemaruje veličinu slova, -v izdvaja ostale retke, a -c broji odabrane retke.',
    'grep [-ivncx] TEKST [DATOTEKA ...]', 'grep -i linux pozdrav.txt');
  page('head', 'Ispisuje prve retke ulaza ili datoteke. Bez opcije -n prikazuje najviše deset redaka.',
    'head [-n BROJ] [DATOTEKA]', 'head -n 1 pozdrav.txt');
  page('tail', 'Ispisuje posljednje retke ulaza ili datoteke. Bez opcije -n prikazuje najviše deset redaka.',
    'tail [-n BROJ] [DATOTEKA]', 'tail -n 2 pozdrav.txt');
  page('wc', 'Broji znakove novog retka (-l), riječi (-w), bajtove (-c) ili znakove (-m).',
    'wc [-lwcm] [DATOTEKA ...]', 'wc -w pozdrav.txt');
  page('sort', 'Razvrstava retke. Opcija -n uspoređuje brojeve, -r obrće redoslijed, a -u zadržava samo različite retke.',
    'sort [-nru] [DATOTEKA ...]', 'echo -e "20\\n3\\n10" | sort -n');
  page('uniq', 'Sažima uzastopne jednake retke u jedan. Opcija -c dodaje broj pojavljivanja.',
    'uniq [-c] [DATOTEKA]', 'echo -e "bor\\nbor\\nhrast" | uniq -c');

  // Korisnici, grupe i dozvole
  page('getent', 'Prikazuje korisnike (passwd), grupe (group) ili adresu imena iz /etc/hosts. Ako traženog imena nema, vraća status 2.',
    'getent passwd|group [IME]\ngetent hosts IME', 'getent passwd ana');
  page('whoami', 'Ispisuje ime korisnika koji izvršava naredbu.',
    'whoami', 'whoami');
  page('groups', 'Prikazuje kojim grupama pripada korisnik.',
    'groups [KORISNIK]', 'groups ana');
  page('id', 'Prikazuje identifikatore korisnika i grupa. Opcija -G bira sve grupe, a -n ispisuje imena umjesto brojeva.',
    'id [-u|-g|-G] [-n] [KORISNIK]', 'id -Gn ana');
  page('su', 'Otvara sesiju drugog korisnika. Znak - pokreće prijavnu sesiju u njegovu kućnom direktoriju.',
    'su [-] KORISNIK', 'su - ana');
  page('exit', 'Zatvara sesiju otvorenu naredbom su i vraća prethodnog korisnika i njegov radni direktorij.',
    'exit', 'exit');
  page('addgroup', 'Stvara novu grupu korisnika. Jednako djeluje groupadd.',
    'sudo addgroup GRUPA', 'sudo addgroup crtezi');
  page('groupadd', 'Stvara novu grupu korisnika. Jednako djeluje addgroup.',
    'sudo groupadd GRUPA', 'sudo groupadd biljeske');
  page('adduser', 'Stvara račun s kućnim direktorijem ili dodaje postojećeg korisnika u grupu.',
    'sudo adduser KORISNIK [GRUPA]', 'sudo adduser mia');
  page('useradd', 'Stvara korisnički račun. Opcija -m stvara kućni direktorij, a -G zadaje dodatne grupe.',
    'sudo useradd [-m] [-s LJUSKA] [-G GRUPE] KORISNIK', 'sudo useradd -m tin');
  page('usermod', 'Mijenja račun korisnika. Uz -aG dodaje članstvo, a samostalni -G zamjenjuje popis dodatnih grupa.',
    'sudo usermod -aG GRUPA KORISNIK', 'sudo usermod -aG crtezi ana');
  page('test', 'Bez ispisa provjerava pristup (-r čitanje, -w pisanje, -x izvršavanje ili prolaz), postojanje (-e) ili tip (-f datoteka, -d direktorij). Status $? iznosi 0 ako je uvjet ispunjen, inače 1.',
    'test -r|-w|-x|-e|-f|-d PUTANJA', 'test -r pozdrav.txt');
  page('stat', 'Prikazuje podatke o putanji. U formatu %a znači brojčane dozvole, %U vlasnika, %G grupu, a %n ime.',
    'stat [-c FORMAT] PUTANJA', 'stat -c "%a %U %G %n" pozdrav.txt');
  page('chgrp', 'Mijenja grupu datoteke ili direktorija.',
    'sudo chgrp GRUPA PUTANJA', 'sudo chgrp crtezi proba.txt');
  page('chown', 'Mijenja vlasnika datoteke ili direktorija i po izboru grupu.',
    'sudo chown VLASNIK[:GRUPA] PUTANJA', 'sudo chown ana proba.txt');
  page('chmod', 'Mijenja dozvole brojčanim ili simboličkim zapisom. U primjeru o označava ostale korisnike, a -r im oduzima pravo čitanja.',
    'chmod DOZVOLE PUTANJA', 'chmod o-r proba.txt');
  page('umask', 'Prikazuje ili postavlja masku koja ograničava početne dozvole novih datoteka i direktorija.',
    'umask [-S|MASKA]', 'umask 027');
  page('getfacl', 'Ispisuje popis kontrole pristupa (ACL), uključujući posebne dozvole korisnika i grupa.',
    'getfacl [-c] [-p] PUTANJA', 'getfacl pozdrav.txt');
  page('setfacl', 'Mijenja popis kontrole pristupa (ACL). Opcija -m postavlja zapis, -x ga uklanja, a -b uklanja proširene zapise.',
    'setfacl -m ZAPIS PUTANJA\nsetfacl -x ZAPIS PUTANJA\nsetfacl -b PUTANJA', 'setfacl -m u:ana:r-- proba.txt');

  // Sustav, paketi, procesi i servisi
  page('hostname', 'Ispisuje naziv računala ili uz -I njegovu IP adresu.',
    'hostname [-I]', 'hostname -I');
  page('uname', 'Prikazuje podatke o sustavu. Opcija -r izdvaja izdanje jezgre, a -a sve dostupne podatke.',
    'uname [-asnrm]', 'uname -r');
  page('lscpu', 'Prikazuje arhitekturu, jezgre i dretve simuliranog procesora.',
    'lscpu', 'lscpu');
  page('apt', 'Prikazuje pakete. Uz sudo možeš osvježiti popis ili instalirati i ukloniti paket htop.',
    'apt list [--installed]\nsudo apt update\nsudo apt install|remove|purge htop', 'apt list --installed');
  page('apt-get', 'Upravlja paketima iz lokalnog repozitorija simulatora. Mijenjati možeš samo paket htop.',
    'sudo apt-get update\nsudo apt-get install|remove|purge htop', 'sudo apt-get update');
  page('ps', 'Prikazuje procese. Opcija -e bira sve, -p bira proces prema identifikatoru (PID), a -o zadaje stupce.',
    'ps [-e] [-p PID] [-o STUPCI]', 'ps -e -o pid,user,comm');
  page('htop', 'Prikazuje snimku procesa i zauzeća memorije. Najprije instaliraj paket htop.',
    'htop', 'htop');
  page('renice', 'Mijenja vrijednost nice probnog procesa. Veća vrijednost znači niži prioritet.',
    'renice -n VRIJEDNOST -p PID', 'renice -n 8 -p 425');
  page('kill', 'Šalje signal TERM probnom procesu i završava ga u simulatoru. Identifikator procesa (PID) prvo provjeri naredbom ps.',
    'kill [-TERM] PID', 'kill -TERM 425');
  page('free', 'Prikazuje zauzeće radne memorije i prostora za zamjenu (swap). Opcija -h bira čitljive jedinice.',
    'free [-h|-m|-k]', 'free -h');
  page('swapon', 'Prikazuje aktivni prostor za zamjenu (swap), veličinu i zauzeće.',
    'swapon --show', 'swapon --show');
  page('systemctl', 'Provjerava i mijenja stanje servisa. Radnja start pokreće servis odmah, a enable uključuje automatsko pokretanje.',
    'systemctl status|is-active|is-enabled SERVIS\nsystemctl list-units\nsudo systemctl start|stop|restart SERVIS\nsudo systemctl enable|disable [--now] SERVIS', 'systemctl status cron');

  // Pohrana i arhive
  page('lsblk', 'Prikazuje diskove, particije i točke montiranja. Opcija -f dodaje datotečne sustave i njihove oznake.',
    'lsblk [-f]', 'lsblk -f');
  page('parted', 'Prikazuje particije dodatnog virtualnog diska ili stvara tablicu i particiju. Koristi samo u simulatoru.',
    'sudo parted /dev/sdb print\nsudo parted /dev/sdb mklabel gpt\nsudo parted /dev/sdb mkpart primary ext4 1MiB 100%', 'sudo parted /dev/sdb print');
  page('mkfs.ext4', 'Stvara datotečni sustav ext4 na praznoj virtualnoj particiji. Primjer formatiranja koristi samo u simulatoru.',
    'sudo mkfs.ext4 /dev/sdb1', 'sudo mkfs.ext4 /dev/sdb1');
  page('blkid', 'Prikazuje jedinstvenu oznaku (UUID) i tip datotečnog sustava formatirane particije.',
    'sudo blkid [/dev/sdb1]', 'sudo blkid /dev/sdb1');
  page('df', 'Prikazuje zauzeće datotečnih sustava. Opcija -h bira čitljive jedinice, a -T dodaje tip sustava.',
    'df [-hT] [PUTANJA]', 'df -hT /');
  page('mount', 'Prikazuje montirane sustave ili povezuje particiju s praznim direktorijem unutar /mnt. Opcija -a čita /etc/fstab.',
    'mount\nsudo mount /dev/sdb1 DIREKTORIJ\nsudo mount -a', 'mount');
  page('umount', 'Odvaja montirani datotečni sustav. Najprije izađi iz montiranog direktorija.',
    'sudo umount TOČKA_MONTIRANJA', 'sudo umount /mnt/proba');
  page('tar', 'Stvara arhivu (-cf), ispisuje popis sadržaja (-tf) ili izdvaja sadržaj (-xf). Koristi relativne nazive izvora.',
    'tar -cf ARHIVA IZVOR ...\ntar -tf ARHIVA\ntar -xf ARHIVA [-C DIREKTORIJ]', 'tar -cf proba.tar pozdrav.txt');

  // Mreža, dnevnik i sigurnost
  page('ip', 'Prikazuje kako je postavljena mreža. Radnja addr prikazuje adrese sučelja, a route mrežne putove.',
    'ip addr|route', 'ip addr');
  page('ping', 'Šalje simulirani odjek na jednu od tri pripremljene adrese. Ime traži u /etc/hosts. Opcija -c zadaje od jednog do pet pokušaja.',
    'ping [-c BROJ] IME|ADRESA', 'ping -c 2 localhost');
  page('ssh', 'Pokreće jednu od tri naredbe kao korisnik ucenik na simuliranom računalu. Servis ssh mora biti aktivan.',
    'ssh ucenik@localhost hostname|whoami|pwd', 'ssh ucenik@localhost whoami');
  page('smbclient', 'Prikazuje dijeljene mape ili sadržaj mape razmjena. Potrebni su aktivan servis smbd i račun ucenik.',
    'smbclient -L localhost\nsmbclient //localhost/razmjena -U ucenik -c ls', 'smbclient -L localhost');
  page('ss', 'Prikazuje TCP priključke na kojima servisi slušaju. Uz sudo i -p vidiš i procese.',
    'ss -ltn\nsudo ss -ltnp', 'ss -ltn');
  page('curl', 'Dohvaća lokalnu probnu stranicu preko HTTP-a. Servis apache2 mora biti aktivan.',
    'curl http://localhost', 'curl http://localhost');
  page('klijent', 'Simulira drugo računalo u učionici. Provjerava pristup servisima kroz vatrozid na pripremljenom poslužitelju.',
    'klijent --help\nklijent curl http://ubuntu\nklijent ssh ucenik@ubuntu hostname\nklijent smbclient -L ubuntu', 'klijent --help');
  page('ufw', 'Prikazuje ili uređuje pravila vatrozida za dolazni promet. Pravila vrijede dok je vatrozid uključen.',
    'sudo ufw status [verbose|numbered]\nsudo ufw enable|disable\nsudo ufw default allow|deny incoming\nsudo ufw [delete] allow|deny PORT/tcp', 'sudo ufw status verbose');
  page('logger', 'Dodaje poruku u dnevnik. Opcija -t zadaje oznaku, a -p prioritet.',
    'logger [-t OZNAKA] [-p PRIORITET] PORUKA', 'logger -t proba "Početak rada"');
  page('journalctl', 'Prikazuje dnevnik. Opcija -t bira oznaku, -p uključuje zapise zadanog ili višeg prioriteta, a -n određuje broj posljednjih zapisa.',
    'journalctl [-t OZNAKA] [-p PRIORITET] [-n BROJ]', 'journalctl -n 3');
  page('sha256sum', 'Računa sažetak SHA-256 sadržaja datoteke. Uz -c uspoređuje sadržaj sa sažecima iz popisa.',
    'sha256sum DATOTEKA ...\nsha256sum -c POPIS', 'sha256sum pozdrav.txt');
  page('gpg', 'U simulatoru pakira tekst (-c) ili ga vraća (-d). Školski paket ne šifrira podatke i ne pruža zaštitu.',
    'gpg -c DATOTEKA\ngpg -o IZLAZ -d PAKET.gpg', 'gpg -c pozdrav.txt');
  page('bash', 'Pokreće školsku skriptu. Opcija -n provjerava sintaksu bez izvršavanja, a --help opisuje podržane naredbe.',
    'bash [-n] SKRIPTA [ARGUMENTI]\nbash --help', 'bash --help');

  const intro = 'Priručnik simulatora\n' +
    'man NAREDBA   Otvori opis i primjer, npr. man pwd\n' +
    'man -k IZRAZ  Pronađi naredbe, npr. man -k dozvole\n' +
    'Riječi poput DATOTEKA zamijeni svojim nazivima. Uglate zagrade označavaju neobavezni dio, a | u opisu označava izbor.\n' +
    'Za popis naredbi upiši help.\n';
  const fold = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd');
  const names = Object.keys(manual).sort();
  A.manualSearch=query=>{
    const term=fold(query.trim());
    return names.filter(key=>{
      const {purpose,usage}=manual[key];
      return fold(key+' '+purpose+' '+usage).includes(term);
    });
  };
  A.commands.man = ({args}) => {
    if (!args.length || (args.length === 1 && args[0] === '--help')) return intro;
    const [name, ...rest] = args;
    if (name === '-k') {
      const term = fold(rest.join(' ').trim());
      if (!term) return {code:2, out:intro};
      const found = A.manualSearch(term);
      if (!found.length) return {code:1, out:'Nema podudaranja. Pokušaj s kraćim izrazom ili upiši help.\n'};
      return found.map(key => key + ' · ' + manual[key].purpose + '\n').join('');
    }
    if (rest.length || !name || name.startsWith('-')) return {code:2, out:intro};
    if (!manual[name]) return {code:1, out:'Nema takve naredbe u priručniku. Za popis upiši help.\n'};
    const {purpose, usage, example} = manual[name];
    return name + ' · ' + purpose + '\n\nUporaba\n' +
      '  ' + usage.replaceAll('\n', '\n  ') + '\nPrimjer u simulatoru\n  ' + example + '\n';
  };
})();
