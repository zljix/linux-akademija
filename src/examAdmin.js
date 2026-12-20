/* OS2 · Priprema računala za privremenu namjenu u školi. */
(() => {
  'use strict';
  const A=globalThis.LA, home='/home/ucenik/';
  const task=(skill,review,goal,solution,check)=>({skill,review,goal,solution,check});
  const readable=(s,path)=>s.fs[path]?.type==='file' && A.can(s,path,4,'ucenik');
  const matches=(s,path,text)=>readable(s,path) && s.fs[path].text===text;
  const variants={
    A:{
      title:'Razglas za školsku predstavu',
      intro:'Računalo iz učionice večeras upravlja zvukom u dvorani. Pripremi ga za tonsku probu i za povratak u učionicu pri sljedećem uključivanju.',
      install:true, keep:'indeks', nice:15, stop:'render',
      use:'Za provjeru opterećenja na probi instaliraj', live:'razglas', later:'nastava',
      mount:'/mnt/scena', file:'zvuk.txt', data:'Mikrofon 1\nGlazba 2\n',
      script:'proba.sh', columns:'pid,ni,rss,comm', memoryFirst:false,
      archive:'rezija.tar', restore:'prva_proba',
      versions:[['ulazi.txt','Dvoja vrata\n','Glavna vrata\n'],['stanke.txt','10 minuta\n','15 minuta\n']],
      questions:[
        {review:'OS04',q:'Na drugom računalu mikser ima RSS od 262144 KiB, a snimač zauzima 300 MiB RAM-a. Koja je razlika?',
          options:['Mikser zauzima 44 MiB više.','Snimač zauzima 44 MiB više.','Snimač zauzima 38 MiB više.'],answer:1,
          why:'Podijeli 262144 s 1024. Mikser zauzima 256 MiB, pa snimač zauzima 300 − 256 = 44 MiB više.'},
        {review:'OS07',q:'Dok je dodatni disk montiran na `/mnt/ton`, kopiraš `/mnt/ton/uvod.txt` u `~/uvod.txt`. Disk zatim uspješno odmontiraš. Koju datoteku odmah možeš otvoriti na računalu?',
          options:['Obje datoteke','Samo `/mnt/ton/uvod.txt`','Samo `~/uvod.txt`'],answer:2,
          why:'Kopija u osobnom direktoriju ostaje dostupna. Za pristup izvorniku treba ponovno montirati disk.'}
      ],
      reflect:'Koja bi dva podatka pokazao tehničaru kao dokaz da razglas radi večeras i da se neće sam pokrenuti u učionici? Objasni što svaki znači.'
    },
    B:{
      title:'Zaslon na izložbi fotografija',
      intro:'Školski zaslon u predvorju danas prikazuje učeničke fotografije. Pripremi računalo za otvorenje i za povratak na školske obavijesti pri sljedećem uključivanju.',
      install:false, keep:'render', nice:11, stop:'indeks',
      use:'Dijagnostika je završena pa ukloni', live:'galerija', later:'obavijesti',
      mount:'/mnt/izlozba', file:'postav.txt', data:'Portreti 1\nKrajolici 2\n',
      script:'zaslon.sh', columns:'pid,comm,rss,ni', memoryFirst:true,
      archive:'odabir.tar', restore:'prvi_izbor',
      versions:[['naslov.txt','Naš grad\n','Naš kvart\n'],['trajanje.txt','12 sekundi\n','18 sekundi\n']],
      questions:[
        {review:'OS04',q:'Na drugom računalu program za prikaz ima RSS od 393216 KiB, a uređivač zauzima 420 MiB RAM-a. Koja je razlika?',
          options:['Uređivač zauzima 36 MiB više.','Program za prikaz zauzima 36 MiB više.','Uređivač zauzima 27 MiB više.'],answer:0,
          why:'Podijeli 393216 s 1024. Prikaz zauzima 384 MiB, pa uređivač zauzima 420 − 384 = 36 MiB više.'},
        {review:'OS07',q:'Na dodatnom disku nalazi se `/mnt/foto/popisi.txt`. Disk odmontiraš pa ga montiraš na prazan direktorij `/mnt/drugi`. Gdje sada čitaš istu datoteku?',
          options:['Na oba mjesta istodobno','U `/mnt/drugi/popisi.txt`','U `/mnt/foto/popisi.txt`'],answer:1,
          why:'Mjesto na kojem pristupaš sadržaju diska ovisi o trenutačnoj točki montiranja. Prethodna točka ostaje prazna.'}
      ],
      reflect:'Kako iz stanja servisa za obavijesti možeš dokazati da neće ometati izložbu i da je spreman za sljedeće uključivanje računala? Protumači oba podatka.'
    }
  };

  function reportReady(s,d){
    if(!readable(s,home+d.script))return false;
    // Pokreni predanu skriptu samo u kopiji. Promijenjeno opterećenje otkriva spremljeni ispis.
    const trial=structuredClone(s);
    trial.user='ucenik';
    trial.cwd='/home/ucenik';
    for(const extraRam of [0,37]){
      trial.processes[0].ram+=extraRam;
      const processes=A.commands.ps({s:trial,args:['-e','-o',d.columns],user:trial.user}).out;
      const memory=A.commands.free({s:trial,args:['-m']});
      const result=A.run(trial,'bash '+home+d.script);
      if(result.code!==0 || result.out!==(d.memoryFirst?memory+processes:processes+memory) ||
          !['ps','free'].every(cmd=>result.script.steps.some(step=>step.cmd===cmd && step.code===0)))return false;
    }
    return true;
  }

  for(const variant of ['A','B']){
    const d=variants[variant], point=d.mount, archive=home+d.archive;
    const processText='popis svih procesa sa stupcima `'+d.columns.toUpperCase().replaceAll(',',', ')+'` tim redom';
    const memoryText='pregled RAM-a i swapa u MiB';
    const reports=['ps -e -o '+d.columns,'free -m'];
    if(d.memoryFirst)reports.reverse();
    A.assessments.push({
      id:'OS2'+variant,set:'OS2',variant,subject:'OS',title:d.title,intro:d.intro,view:'system',
      setup(s){
        if(!d.install)s.packages.push('htop');
        s.services[d.live]={active:false,enabled:true,pid:310};
        s.services[d.later]={active:true,enabled:false,pid:311};
        Object.assign(s.disk,{table:'gpt',part:true,fs:'ext4'});
        s.disk.saved['/'+d.file]={type:'file',text:d.data,mode:0o644,owner:'root',group:'root',acl:{}};
        s.os2Fstab=s.fs['/etc/fstab'].text;
        for(const [name,old] of d.versions)A.put(s,home+name,old);
        A.run(s,'tar -cf '+d.archive+' '+d.versions.map(row=>row[0]).join(' '));
        for(const [name,,current] of d.versions)A.put(s,home+name,current);
      },
      tasks:[
        task('Upravljanje paketima','OS02',
          'Osvježi popis dostupnih paketa. '+d.use+' paket `htop`.',
          ['sudo apt update','sudo apt '+(d.install?'install':'remove')+' htop'],
          s=>s.updated && s.packages.includes('htop')===d.install),
        task('Prioritet pozadinskog posla','OS03',
          'Pozadinski proces `'+d.keep+'` mora nastaviti rad s vrijednošću `NI` postavljenom na '+d.nice+'.',
          ['ps -e -o pid,ni,comm','renice -n '+d.nice+' -p '+(d.keep==='indeks'?425:421)],
          s=>s.processes.some(p=>p.name===d.keep && p.ni===d.nice)),
        task('Završetak probnog posla','OS03',
          'Probni proces `'+d.stop+'` više nije potreban. Zatraži njegov uredan završetak.',
          ['ps -e','kill -TERM '+(d.stop==='indeks'?425:421)],
          s=>!s.processes.some(p=>p.name===d.stop)),
        task('Privremeni rad servisa','OS05',
          'Servis `'+d.live+'` mora raditi sada, bez automatskog pokretanja pri uključivanju računala.',
          ['sudo systemctl disable '+d.live,'sudo systemctl start '+d.live],
          s=>s.services[d.live]?.active===true && s.services[d.live].enabled===false),
        task('Odgoda pokretanja servisa','OS05',
          'Servis `'+d.later+'` sada mora biti zaustavljen, a pri uključivanju računala mora se pokretati automatski.',
          ['sudo systemctl enable '+d.later,'sudo systemctl stop '+d.later],
          s=>s.services[d.later]?.active===false && s.services[d.later].enabled===true),
        task('Privremeno montiranje diska','OS07',
          'Montiraj postojeću particiju dodatnog diska na `'+point+'`. Ostavi je montiranu. Sačuvaj sadržaj datoteke `'+d.file+'` na disku i omogući korisniku `ucenik` da je čita. Sadržaj `/etc/fstab` ostavi nepromijenjen.',
          ['lsblk -f','sudo mkdir '+point,'sudo mount /dev/sdb1 '+point,'cat '+point+'/'+d.file],
          s=>s.disk.mount===point && matches(s,point+'/'+d.file,d.data) && s.fs['/etc/fstab']?.text===s.os2Fstab),
        task('Skripta za pregled resursa','OS11',
          'Izradi skriptu `~/'+d.script+'` koju korisnik `ucenik` pokreće kroz Bash bez argumenata. Pomoću `ps` i `free` pri svakom pokretanju ispiši samo dva aktualna izvještaja sa zaglavljima. Prvo ispiši '+
            (d.memoryFirst?memoryText:processText)+', zatim '+(d.memoryFirst?processText:memoryText)+'.',
          ['echo "'+reports[0]+'" > ~/'+d.script,'echo "'+reports[1]+'" >> ~/'+d.script,'bash ~/'+d.script],
          s=>reportReady(s,d)),
        task('Povrat starijih inačica','OS12',
          'Iz arhive `~/'+d.archive+'` vrati obje datoteke u `~/'+d.restore+'/` pod izvornim nazivima. Sačuvaj arhivu i novije istoimene datoteke u `~`. Sve te datoteke mora moći čitati korisnik `ucenik`.',
          ['tar -tf ~/'+d.archive,'mkdir ~/'+d.restore,'tar -xf ~/'+d.archive+' -C ~/'+d.restore],
          s=>{
            const entries=A.archiveContents(s,archive);
            return readable(s,archive) && entries.length===d.versions.length && d.versions.every(([name,old,current])=>
              entries.some(([file,text])=>file===name && text===old) && matches(s,home+name,current) && matches(s,home+d.restore+'/'+name,old));
          })
      ],
      questions:d.questions,reflect:d.reflect
    });
  }
})();
