/* OS1 · Rad s putanjama i obradom teksta. Svaki rezultat ima svoj izvor. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(skill,review,goal,solution,check)=>({skill,review,goal,solution,check});
  const lines=rows=>rows.join('\n')+'\n';
  const variants={
    A:{
      title:'Okrepa na školskom krosu', root:'Kros',
      context:'Volonteri će trkačima dijeliti okrepu. Pripremi dokumente za dežurne i izračunaj koliko zaliha trebaju preuzeti.',
      shift:'Druga smjena', sites:'Postaje', east:'Start', west:'Cilj',
      records:['Utorak, 8 sati','Stol 1 kod ulaza','Stol 2 kod izlaza'],
      plan:'10 stolova\n20 klupa\n', old:'8 stolova\n12 klupa\n',
      form:'staza.txt', formText:'Duljina staze 3 km\n',
      timetable:['08:30 Prijava','09:00 Zagrijavanje','09:30 Start','10:15 Proglašenje','10:45 Raspremanje'],
      announcement:'Prebroji boce na svakoj postaji.', add:'Vrati prazne boce u sanduk.',
      key:'VODA', requests:['P1 VODA','P2 SOK','P3 voda','P4 Voda','P5 SOK','P6 VODA'],
      one:['Voda','Sok','Voda','Jabuka'], two:['Sok','Banana','Voda'],
      questionPath:'Tisak', questionFile:'letak.txt', questionOther:'Crtezi',
      questionCount:'Na popisu je po jedan redak za svaku podijeljenu bocu. Isti se naziv može ponoviti. Trebaš broj svih podijeljenih boca.',
      questionList:'boce.txt',
      reflect:'Zbog čega bi izostavljanje ponovljenih redaka iz zbirnog popisa moglo ostaviti trkače bez dovoljno okrepe? Pokaži na primjeru iz svojih datoteka.'
    },
    B:{
      title:'Školski sajam sadnica', root:'Sajam',
      context:'Školska zadruga priprema prodaju sadnica. Uredi raspored dežurstava i pripremi podatke za pakiranje naručenih biljaka.',
      shift:'Jutarnja grupa', sites:'Stolovi', east:'Bilje', west:'Cvijece',
      records:['Subota, 9 sati','Stol 3 kraj prozora','Stol 4 uz prolaz'],
      plan:'16 posuda\n24 vrećice\n', old:'12 posuda\n20 vrećica\n',
      form:'cjenik.txt', formText:'Jedna sadnica 2 EUR\n',
      timetable:['08:00 Dostava','09:00 Otvaranje','11:30 Obilazak','13:00 Zatvaranje','13:30 Inventura'],
      announcement:'Označi svaku posudu.', add:'Prebroji preostale sadnice.',
      key:'MENTA', requests:['S1 BOSILJAK','S2 Menta','S3 KADULJA','S4 MENTA','S5 BOSILJAK','S6 menta'],
      one:['Ruža','Iris','Ruža','Lipa'], two:['Iris','Lipa','Bor'],
      questionPath:'Oglasi', questionFile:'sajam.txt', questionOther:'Slike',
      questionCount:'Na popisu je po jedan redak za svaku prodanu sadnicu. Ista se vrsta može ponoviti. Trebaš ukupan broj prodanih sadnica.',
      questionList:'prodaja.txt',
      reflect:'Kako iz zbirnog popisa utvrđuješ koliko sadnica iste vrste treba pripremiti? Navedi vrstu i usporedi njezina pojavljivanja u dvama izvornicima i u rezultatu.'
    }
  };

  for(const variant of ['A','B']){
    const d=variants[variant], first=variant==='A', home='/home/ucenik/', base=home+d.root+'/';
    const dir=(s,key)=>s.fs[base+key]?.type==='dir'&&A.can(s,base+key,5,'ucenik');
    const text=(s,key)=>{
      const p=base+key;
      return s.fs[p]?.type==='file'&&A.can(s,p,4,'ucenik')?s.fs[p].text:undefined;
    };
    const exact=(s,key,content)=>text(s,key)===content;
    // Završni znak kraja retka u novom izvještaju nije obvezan.
    const report=(s,key,content)=>exact(s,key,content)||exact(s,key,content+'\n');
    const shift='Smjene/'+d.shift, sites=d.sites;
    const cards=[sites+'/opis.txt', sites+'/'+d.east+'/karta.txt',sites+'/'+d.west+'/karta.txt'];
    const entries=cards.map(k=>base+k).sort();
    const fitIndex=s=>{
      const list=text(s,'kazalo.txt');
      if(!list||!cards.every((key,i)=>exact(s,key,d.records[i]+'\n')))return false;
      const raw=list.replace(/\n$/,'').split('\n');
      if(raw.length!==entries.length||!raw.every(p=>p.startsWith('/')&&p.endsWith('.txt')))return false;
      let printed;
      try{printed=raw.map(p=>A.path(s,p)).sort()}catch{return false}
      return printed.every((value,i)=>value===entries[i]);
    };
    const current='Novi plan/oprema.txt', old='Stari plan/oprema.txt', from='Ulaz/'+d.form;
    const times=first?d.timetable.slice(0,2):d.timetable.slice(-2);
    const sample='Pokusni ispis za '+d.root+'\n';
    const count=d.requests.filter(row=>row.split(' ')[1].toUpperCase()===d.key).length;
    const sorted=[...d.one,...d.two].sort().join('\n');
    const relative='../'+d.questionOther+'/'+d.questionFile;
    const full='/home/iva/'+d.questionOther+'/'+d.questionFile;
    const q1=[d.questionOther+'/'+d.questionFile,relative,'../../'+d.questionOther+'/'+d.questionFile];
    const q2=['cat '+d.questionList+' | wc -l','sort '+d.questionList+' | uniq | wc -l','head -n 1 '+d.questionList+' | wc -l'];
    A.assessments.push({
      id:'OS1'+variant,set:'OS1',variant,subject:'OS',title:d.title,view:'files',
      intro:d.context+' Počinješ u mapi `~/'+d.root+'`. Sve relativne putanje u zadacima polaze iz te mape. Rezultati trebaju biti čitljivi računu `ucenik`.',
      setup(s){
        for(const folder of ['',sites,sites+'/'+d.east,sites+'/'+d.west,'Novi plan','Stari plan','Ulaz']){
          A.put(s,base+folder);
        }
        cards.forEach((key,i)=>A.put(s,base+key,d.records[i]+'\n'));
        A.put(s,base+sites+'/'+d.east+'/karta.txt.bak','Stari položaj\n');
        A.put(s,base+current,d.plan);
        A.put(s,base+old,d.old);
        A.put(s,base+from,d.formText);
        A.put(s,base+'Ulaz/.proba',sample);
        A.put(s,base+'satnica.txt',lines(d.timetable));
        A.put(s,base+'biljeska.txt',d.announcement+'\n');
        A.put(s,base+'dopuna.txt',d.add+'\n');
        A.put(s,base+'zahtjevi.txt',lines(d.requests));
        A.put(s,base+'prvi.txt',lines(d.one));
        A.put(s,base+'drugi.txt',lines(d.two));
        s.cwd=base.slice(0,-1);
      },
      tasks:[
        task('Mape i prazna datoteka','L04',
          'Izradi mapu `'+shift+'` i u njoj praznu datoteku `zamjene.txt`. Razmak je dio naziva mape.',
          ['mkdir -p "'+shift+'"','touch "'+shift+'/zamjene.txt"'],
          s=>dir(s,shift)&&exact(s,shift+'/zamjene.txt','')),
        task('Pretraživanje po nazivu','L08',
          'U `kazalo.txt` spremi apsolutne putanje svih datoteka čiji naziv završava na `.txt` u mapi `'+sites+'` i njezinim podmapama. Svaku navedi jednom u zasebnom retku, bilo kojim redom. Sačuvaj pronađene datoteke.',
          ['pwd','find '+base+sites+' -name "*.txt" > kazalo.txt'],fitIndex),
        task('Kopiranje iz zadane mape','L05',
          'U mapama `Stari plan` i `Novi plan` pronađi istoimene datoteke `oprema.txt`. Kopiju iz novog plana spremi kao `za_nabavu.txt`. Sačuvaj oba izvornika.',
          ['ls "Novi plan"','cp "Novi plan/oprema.txt" za_nabavu.txt'],
          s=>exact(s,current,d.plan)&&exact(s,old,d.old)&&exact(s,'za_nabavu.txt',d.plan)),
        task('Premještanje i uklanjanje mape','L05',
          'Premjesti `'+from+'` u početnu mapu `~/'+d.root+'` pod istim imenom. Ukloni probni zapis skriven u mapi `Ulaz` i ukloni tu mapu.',
          ['ls -a Ulaz','mv '+from+' .','rm Ulaz/.proba','rmdir Ulaz'],
          s=>exact(s,d.form,d.formText)&&!s.fs[base+'Ulaz']&&
            !Object.values(s.fs).some(n=>n.type==='file'&&n.text===sample)),
        task('Izdvajanje dijela teksta','L06',
          'Za voditelja izdvoji '+(first?'prva':'posljednja')+' dva retka iz `satnica.txt` u `termini.txt`. Zadrži redoslijed i sačuvaj cijelu satnicu.',
          [(first?'head':'tail')+' -n 2 satnica.txt > termini.txt'],
          s=>exact(s,'satnica.txt',lines(d.timetable))&&report(s,'termini.txt',times.join('\n'))),
        task('Dopuna bez gubitka sadržaja','L07',
          'U `biljeska.txt` sačuvaj prvi redak pa kao drugi dodaj jedini redak iz `dopuna.txt`. Zadrži i datoteku s dopunom u izvornom obliku.',
          ['cat biljeska.txt','cat dopuna.txt >> biljeska.txt'],
          s=>exact(s,'dopuna.txt',d.add+'\n')&&report(s,'biljeska.txt',d.announcement+'\n'+d.add)),
        task('Brojanje odabranih redaka','L08',
          'U `broj.txt` spremi samo broj redaka iz `zahtjevi.txt` koji sadrže riječ `'+d.key+'`, neovisno o velikim i malim slovima. Sačuvaj zahtjeve.',
          ['grep -i '+d.key+' zahtjevi.txt | wc -l > broj.txt'],
          s=>exact(s,'zahtjevi.txt',lines(d.requests))&&report(s,'broj.txt',String(count))),
        task('Spajanje i razvrstavanje','L07',
          'Datoteke `prvi.txt` i `drugi.txt` imaju po jedan redak za svaki naručeni komad. U `zbirno.txt` spremi sve retke iz obiju datoteka zajedno, abecednim redom. Zadrži sva ponavljanja i oba izvornika.',
          ['cat prvi.txt drugi.txt | sort > zbirno.txt','cat zbirno.txt'],
          s=>exact(s,'prvi.txt',lines(d.one))&&exact(s,'drugi.txt',lines(d.two))&&report(s,'zbirno.txt',sorted))
      ],
      questions:[
        {
          q:'Iva je u mapi `/home/iva/'+d.questionPath+'`. Koja relativna putanja vodi do `'+full+'`?',
          options:(first?q1:[q1[2],q1[0],q1[1]]).map(v=>'`'+v+'`'),
          answer:first?1:2, review:'L03',
          why:'Iz radne mape jedan `..` vodi do `/home/iva`. Odatle ulaziš u mapu `'+d.questionOther+'` i navodiš naziv datoteke.'
        },
        {
          q:d.questionCount+' Koji postupak daje taj broj za bilo koju takvu datoteku u kojoj svaki redak ima znak kraja retka?',
          options:(first?q2.reverse():q2).map(v=>'`'+v+'`'),
          answer:first?2:0,review:'L07',
          why:'Naredba `wc -l` broji znakove kraja retka. Treba primiti cijeli izvor, uključujući svaki ponovljeni redak.'
        }
      ],
      reflect:d.reflect
    });
  }
})();
