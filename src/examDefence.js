/* Provjera SIS2. Naloge, zapise i oba kraja veze daje lokalni simulator. */
(() => {
  'use strict';
  const A=globalThis.LA, home='/home/ucenik/';
  const task=(skill,review,goal,solution,check)=>({skill,review,goal,solution,check});
  const readable=(s,path,text)=>s.fs[path]?.type==='file' && s.fs[path].text===text && A.can(s,path,4,'ucenik');
  const services={
    apache2:{name:'HTTP',port:80,request:'curl http://',proof:'odgovor web-poslužitelja'},
    smbd:{name:'Samba',port:445,request:'smbclient -L ',proof:'popis dijeljenja Sambe'}
  };
  const schedules=[
    {
      variant:'A',title:'Katalog sajma knjiga',tag:'sajam',ticket:'K32',remote:'apache2',local:'smbd',
      intro:'Učenici na sajmu knjiga otvaraju katalog preko HTTP-a. Samba taj dan služi samo lokalnoj pripremi materijala.',
      records:[
        ['K21 ODOBREN pristup privremenom dijeljenju.',6],
        ['K21 [warning] Dopuštenje za dijeljenje uskoro istječe.',4],
        ['K21 [err] Objavljivanje kataloga nije uspjelo.',3],
        ['K32 ODOBREN prikaz kataloga preko HTTP-a.',6],
        ['K44 PREDLOŽEN novi termin održavanja.',6]
      ],
      documents:{'knjige.txt':'K01 Priče iz šume\nK02 Nebo iznad grada\n','stolovi.txt':'K01 stol 2\nK02 stol 5\n'},
      questions:[
        {q:'U dnevniku ozvučenja vidiš upozorenje u 8 sati. Isti izvor u 8:05 bilježi uspješnu provjeru kao informaciju. Što ostaje u pregledu s pragom `warning`?',
          options:['Samo upozorenje iz 8 sati.','Obje poruke jer se odnose na istu opremu.','Samo novija poruka.'],answer:0,
          why:'Prag `warning` propušta upozorenja i ozbiljnije događaje. Kasniju informaciju o uspješnoj provjeri treba potražiti i među manje ozbiljnim porukama.',review:'SIS10'},
        {q:'Na drugom virtualnom poslužitelju SSH sluša. UFW je uključen, zadana je zabrana, a za `22/tcp` prvo je zapisano `deny` pa `allow`. Što očekuješ pri zahtjevu klijenta?',
          options:['Odgovor poslužitelja jer je pravilo `allow` dodano poslije.','Trenutačno odbijanje jer se SSH zaustavio.','Istek vremena čekanja.'],answer:2,
          why:'Prvo odgovarajuće pravilo blokira dolazni zahtjev. U ovoj simulaciji klijent tada prijavljuje istek vremena čekanja i kad SSH radi.',review:'SIS12'}
      ]
    },
    {
      variant:'B',title:'Nacrti za 3D ispis',tag:'modeli',ticket:'M54',remote:'smbd',local:'apache2',
      intro:'Radionica preuzima nacrte preko Sambe. Tehničar danas koristi HTTP samo za lokalni pregled statusa pisača.',
      records:[
        ['M42 ODOBREN prikaz probne stranice.',6],
        ['M42 [err] Prijenos nacrta nije uspio.',3],
        ['M47 PREDLOŽEN dodatni zaslon u hodniku.',6],
        ['M54 ODOBREN pristup nacrtima preko Sambe.',6],
        ['M58 [warning] Zahtjev za dulji rad čeka odluku.',4]
      ],
      documents:{'nacrti.txt':'N11 postolje\nN12 okvir\n','materijal.txt':'N11 PLA\nN12 PETG\n'},
      questions:[
        {q:'Kontroler je zabilježio pogrešku razine `err`, zatim informaciju o ponovnom pokretanju i na kraju upozorenje o utrošku. Što će ostati nakon filtriranja s pragom `warning`?',
          options:['Samo završno upozorenje.','Pogreška i upozorenje.','Informacija i upozorenje.'],answer:1,
          why:'Pogreška je ozbiljnija od upozorenja i zato ostaje vidljiva. Informacija o ponovnom pokretanju ostaje izvan odabranog raspona.',review:'SIS10'},
        {q:'Na drugom virtualnom računalu SSH ne radi. UFW je uključen, zadana je zabrana, a za `22/tcp` prvo piše `allow` pa `deny`. Kako će završiti zahtjev klijenta?',
          options:['Veza će biti odbijena.','Isteći će vrijeme čekanja zbog drugog pravila.','Klijent će dobiti odgovor SSH-a.'],answer:0,
          why:'Prvo odgovarajuće pravilo dopušta promet, ali nijedan servis ne sluša na `22/tcp`. U modelu se tada prijavljuje odbijena veza.',review:'SIS12'}
      ]
    }
  ];
  for(const plan of schedules){
    const {variant,title,tag,ticket,documents,remote,local,questions}=plan;
    const external=services[remote],internal=services[local],names=Object.keys(documents);
    const original={journal:[]};
    for(const [i,[msg,p]] of plan.records.entries()){
      A.logEvent(original,tag,msg,p);
      if(i===1)A.logEvent(original,'rasvjeta','R11 [warning] Zamijeni žarulju.',4);
    }
    const warnings=A.commands.journalctl({s:original,args:['-t',tag,'-p','warning']});
    const digestFile=home+'dokumenti.sha256', source=names.map(n=>home+n);
    const summaryValid=s=>{
      const text=s.fs[digestFile]?.text;
      if(!text||!A.can(s,digestFile,4,'ucenik')||!names.every(n=>readable(s,home+n,documents[n])))return false;
      // Relativne zapise uvijek provjeri iz osobne mape.
      try{
        const result=A.commands.sha256sum({s:{...s,cwd:home.slice(0,-1)},user:'ucenik',args:['-c',digestFile]});
        return result.code===0&&result.results.length===2&&source.every(p=>result.results.some(x=>x.path===p&&x.ok));
      }catch{return false}
    };
    const externalTest='klijent '+external.request+'ubuntu',localTest=internal.request+'localhost';
    const reference=A.create();
    for(const key of [remote,local])reference.services[key].active=true;
    const delivered=A.run(reference,externalTest).out,localOutput=A.run(reference,localTest).out;
    A.assessments.push({
      id:'SIS2'+variant,set:'SIS2',variant,subject:'SIS',title,view:'network',
      intro:plan.intro+' Radiš za lokalnom konzolom kao `ucenik`. Privremeno održavanje preko SSH-a je završilo. Vatrozid treba ograničiti pristup iz učionice. Sve datoteke spremaj u osobnu mapu `/home/ucenik`. Račun `ucenik` mora ih moći čitati.',
      setup(s){
        s.journal=original.journal.map(e=>({...e}));
        for(const [name,text] of Object.entries(documents))A.put(s,home+name,text,0o444,'root','root');
        Object.assign(s.services[remote],{active:false,enabled:false});
        for(const key of [local,'ssh'])Object.assign(s.services[key],{active:true,enabled:true});
        s.ufw={active:true,policy:'allow',rules:[
          {port:22,action:'allow'},{port:internal.port,action:'allow'},{port:external.port,action:'deny'}
        ]};
      },
      tasks:[
        task('Izdvajanje događaja','SIS10',
          'U `upozorenja.log` spremi samo izvorne zapise s oznakom `'+tag+'` razine `warning` i ozbiljnije. Sačuvaj cijele retke dnevnika u vremenskom redoslijedu.',
          ['journalctl -t '+tag+' -p warning > upozorenja.log'],
          s=>readable(s,home+'upozorenja.log',warnings)),
        task('Tumačenje i bilježenje naloga','SIS10',
          'U svim zapisima s oznakom `'+tag+'` pronađi posljednji nalog sa statusom `ODOBREN`. Kao `ucenik` zapiši u dnevnik pod oznakom `potvrda` s prioritetom `notice` samo šifru tog naloga. Vrijedi zadnja potvrda.',
          ['journalctl -t '+tag,'logger -t potvrda -p notice '+ticket],
          s=>{const e=s.journal.filter(x=>x.tag==='potvrda').at(-1);return e?.user==='ucenik'&&e.priority===5&&e.message===ticket}),
        task('Provjerljiv popis sažetaka','SIS05',
          'Za `'+names[0]+'` i `'+names[1]+'` izradi `dokumenti.sha256`. Popis mora sadržavati po jedan SHA-256 zapis samo za ta dva izvornika i omogućiti provjeru iz osobne mape. Sačuvaj sadržaj izvornika.',
          ['sha256sum '+names.join(' ')+' > dokumenti.sha256','sha256sum -c dokumenti.sha256'],summaryValid),
        task('Gašenje suvišnog servisa','SIS11',
          'Zaustavi servis `ssh` i isključi njegovo automatsko pokretanje.',
          ['sudo systemctl stop ssh','sudo systemctl disable ssh'],
          s=>!s.services.ssh.active&&!s.services.ssh.enabled),
        task('Zadana politika vatrozida','SIS12',
          'UFW mora biti uključen, a zadana politika za dolazni promet mora biti zabrana.',
          ['sudo ufw default deny incoming','sudo ufw status verbose'],
          s=>s.ufw.active&&s.ufw.policy==='deny'),
        task('Ograničavanje iznimaka','SIS12',
          'Na popisu pravila UFW-a ostavi samo jedno pravilo koje dopušta pristup usluzi '+external.name+' na `'+external.port+'/tcp`. Ukloni sva suvišna i proturječna pravila.',
          ['sudo ufw status numbered','sudo ufw delete allow 22/tcp','sudo ufw delete allow '+internal.port+'/tcp',
           'sudo ufw delete deny '+external.port+'/tcp','sudo ufw allow '+external.port+'/tcp'],
          s=>s.ufw.rules.length===1&&s.ufw.rules[0].action==='allow'&&s.ufw.rules[0].port===external.port),
        task('Dostupnost s drugog računala','SIS13',
          'Servis `'+remote+'` mora raditi, automatski se pokretati i biti dostupan s virtualnog klijenta. U `klijent.txt` spremi cijeli uspješan ispis klijenta za poslužitelj `ubuntu`, uključujući zaglavlje simulacije i '+external.proof+'.',
          ['sudo systemctl enable '+remote,'sudo systemctl start '+remote,externalTest+' > klijent.txt'],
          s=>s.services[remote].enabled&&A.networkCheck(s,remote).reachable&&readable(s,home+'klijent.txt',delivered)),
        task('Lokalna dostupnost usluge','OS05',
          'Za današnji rad na konzoli ostavi servis `'+local+'` aktivnim, ali bez automatskog pokretanja. U `lokalno.txt` spremi cijeli uspješan lokalni ispis za `localhost` ('+internal.proof+'). Ulazna pravila vrednuju se zasebno.',
          ['sudo systemctl disable '+local,localTest+' > lokalno.txt'],
          s=>s.services[local].active&&!s.services[local].enabled&&readable(s,home+'lokalno.txt',localOutput))
      ],
      questions,
      reflect:'Koji ispis pokazuje da je '+internal.name+' i dalje dostupan lokalno, a kojom provjerom s drugog računala razlikuješ blokiranu vezu od zaustavljenog servisa? Poveži to s pravilima koja si postavio.'
    });
  }
})();
