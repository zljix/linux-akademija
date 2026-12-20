/* Školska knjižnica · od zapisa o posudbama do popisa čitatelja. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[solution],check});
  const home='/home/ucenik/';
  const source='posudbe.txt', draft='nacrt.txt', group='3a.txt', ranking='poredak.txt', print='za_ispis.txt';
  const events=['3A-07','3B-03','3A-07','3A-07','3A-02','3B-09','3B-03','3B-03','3A-02','3A-07','3A-11','3C-04'];
  const adjacent=events.filter((key,i)=>events[i-1]!==key);
  const oldList=[...adjacent].sort(), all=[...new Set(events)].sort();
  const classA=events.filter(key=>key.startsWith('3A-'));
  const uniqueA=all.filter(key=>key.startsWith('3A-'));
  const lines=rows=>rows.join('\n')+'\n';
  const frequency=items=>all.map(key=>items.filter(item=>item===key).length+' '+key);
  const totals=frequency(events);
  const data=(s,name)=>s.fs[home+name]?.type==='file' && A.can(s,home+name,4,'ucenik') ?
    s.fs[home+name].text : '';
  const originals=s=>data(s,source)===lines(events) && data(s,draft)===lines(oldList);
  // Tied results are valid in any order. Ignore padding around counts.
  const unpad=text=>text.trim().split('\n').map(line=>line.trim().replace(/[ \t]+/g,' '));
  function ranked(s){
    const rows=unpad(data(s,ranking));
    return rows.every((row,i)=>!i || parseInt(rows[i-1],10)>=parseInt(row,10)) &&
      lines([...rows].sort())===lines(totals.slice().sort());
  }
  // Inspect the shell's actual stages, including which file feeds the first
  // command. A stage reading a second file would discard its pipe input.
  function flow(s,r,input=source,to){
    if(!originals(s) || !r.pipeline?.length || r.code!==0 ||
       r.redirect!==(to ? home+to : undefined))return '';
    const stages=A.parseScriptLine(s,r.line);
    const ops=[];
    for(const [i,p] of r.pipeline.entries()){
      if(p.code!==0 || !['cat','wc','sort','uniq','grep'].includes(p.cmd))return '';
      let options=true,flags='';
      const args=[];
      for(const token of p.args){
        if(options && token==='--') options=false;
        else if(options && token.startsWith('-') && token!=='-')flags+=token.slice(1);
        else args.push(token);
      }
      flags=[...new Set(flags)].sort().join('');
      if(p.cmd==='grep'){
        const pattern=args.shift();
        if(!pattern || !['3A','3A-'].includes(flags.includes('i') ? pattern.toUpperCase() : pattern) ||
            /[^Fhi]/.test(flags))return '';
        flags='';
      }
      if(args.length>1)return '';
      const named=args[0]!=='-' && args[0];
      if(i===0){
        const path=named || stages[0].from;
        if(!path || A.path(s,path)!==home+input)return '';
        if(p.cmd==='cat' && !flags && r.pipeline.length>1)continue;
      }else if(named)return '';
      ops.push(p.cmd+(flags?'-'+flags:''));
    }
    return ops.join('|');
  }
  function count(s,r,recipe,number){
    return flow(s,r)===recipe && r.out.trim().split(/\s+/)[0]===String(number);
  }
  const shown=(recipe,rows)=>(s,r)=>flow(s,r)===recipe && r.out===lines(rows);
  const onePerReader=(s,r,to,filter='')=>{
    const f=flow(s,r,source,to);
    return (f===filter+'sort|uniq'||f===filter+'sort-u') &&
      data(s,to)===lines(to===group?uniqueA:all);
  };

  A.workshops.push({
    id:'W11',subject:'OS',ref:'Obrada teksta',title:'Koliko straničnika treba knjižnici?',
    intro:'Školska knjižnica poklanja po jedan straničnik svakom čitatelju. Na popisu je po jedan redak za svaku posuđenu knjigu. Otkrij zašto je nacrt za ispis predug i pripremi točan popis.',
    prerequisites:['L06','L07','L08'],view:'files',
    setup(s){
      A.put(s,home+source,lines(events),0o444,'root');
      A.put(s,home+draft,lines(oldList),0o444,'root');
      A.put(s,home+'uzorak.txt','4A-01\n4A-01\n4B-08\n4A-01\n',0o444,'root');
    },
    phases:[
      {
        title:'Priprema · što predstavlja redak?',minutes:15,
        theory:'Radi u osobnom direktoriju `~`. U `posudbe.txt` svaka oznaka predstavlja čitatelja, a svako pojavljivanje te oznake jednu posudbu. U oznaci `3A-07` dio `3A` označava razred, a `07` broj čitatelja u njemu.\n`cat -n` privremeno dodaje brojeve redaka na ispis. `wc -l` broji znakove kraja retka. Ovdje svaki redak ima takav završetak. `uniq` spaja uzastopna ponavljanja u jedan redak, a `sort` razvrstava retke.',
        example:['cat -n uzorak.txt','wc -l uzorak.txt'],
        explain:'Vidiš četiri posudbe u oglednoj datoteci. Oznaka `4A-01` javlja se dvaput zaredom pa još jednom nakon druge oznake. Brojevi ispred oznaka postoje samo na ispisu naredbe `cat -n`.',
        tasks:[
          task('Prikaži `posudbe.txt` s brojevima redaka. Pronađi dva uzastopna retka s oznakom `3A-07` i još jedan udaljeni redak s istom oznakom.',
            'Dodaj opciju `-n` naredbi za čitanje teksta.',
            'cat -n posudbe.txt',shown('cat-n',events.map((key,i)=>(i+1)+'\t'+key))),
          task('Pomoću `wc` prebroji sve posudbe u `posudbe.txt`. Sačuvaj izvorni redoslijed i sve zapise.',
            'Odaberi opciju za brojanje redaka. Iza crtice je malo slovo L.',
            'wc -l posudbe.txt',(s,r)=>count(s,r,'wc-l',events.length))
        ]
      },
      {
        title:'Pokus A · redoslijed posudbe',minutes:15,
        theory:'`uniq DATOTEKA` ispisuje prvi redak svake skupine uzastopno jednakih redaka. Između dviju različitih oznaka počinje nova skupina. Cjevovod `|` šalje ispis lijeve naredbe desnoj kao ulaz. U `NAREDBA | wc -l` brojiš retke ispisa lijeve naredbe.',
        example:['uniq uzorak.txt','uniq uzorak.txt | wc -l'],
        explain:'U uzorku prva dva susjedna retka daju jedan redak. Posljednji se redak s oznakom `4A-01` ipak ponovno ispisuje.',
        tasks:[
          task('Na `posudbe.txt` primijeni samo `uniq`. Pogledaj koliko je puta još vidljiva oznaka `3A-07`.',
            'Zadrži redoslijed iz datoteke. Brojevi redaka promijenili bi usporedbu.',
            'uniq posudbe.txt',shown('uniq',adjacent)),
          task('Prebroji retke iz prethodnog ispisa dodavanjem `wc -l` na kraj cjevovoda. Ostavi broj na zaslonu.',
            'Iza `wc -l` izostavi naziv datoteke kako bi se brojao ispis iz cjevovoda.',
            'uniq posudbe.txt | wc -l',(s,r)=>count(s,r,'uniq|wc-l',adjacent.length))
        ]
      },
      {
        title:'Pokus B · razvrstaj prije usporedbe',minutes:15,
        theory:'Upotrijebi isti izvor i istu naredbu `uniq`. Ovaj put prije nje umetni `sort`. Jednake oznake tako dolaze jedna do druge. `sort` bez preusmjeravanja ostavlja izvornu datoteku nepromijenjenom.',
        example:['sort uzorak.txt','sort uzorak.txt | uniq'],
        explain:'Tri pojavljivanja oznake `4A-01` sada su susjedna. Provjeri koliko oznaka ostaje nakon usporedbe.',
        tasks:[
          task('Pošalji razvrstani sadržaj `posudbe.txt` naredbi `uniq`. Ispiši popis pa potraži `3A-07`.',
            'Prva naredba treba pročitati datoteku. Drugoj ostavi ulaz iz cjevovoda.',
            'sort posudbe.txt | uniq',shown('sort|uniq',all)),
          task('Na kraj cjevovoda iz pokusa B dodaj `wc -l`. Usporedi broj potrebnih straničnika s brojem iz pokusa A.',
            'Trebat će ti tri naredbe povezane s dva znaka `|`.',
            'sort posudbe.txt | uniq | wc -l',(s,r)=>count(s,r,'sort|uniq|wc-l',all.length))
        ]
      },
      {
        title:'Samostalna primjena · razred i poredak čitatelja',minutes:25,
        theory:'`grep -F TEKST` propušta retke koji sadrže zadani niz znakova. Znak `>` na kraju cjevovoda preusmjerava ispis u datoteku i zamjenjuje njezin sadržaj. Kao odredište odaberi drugo ime od izvora. Nakon spremanja rezultat možeš pročitati naredbom `cat`.\n`uniq -c` ispred svake skupine ispisuje njezinu veličinu. Za poredak po broju s početka retka dodaj `sort -nr`. Opcija `-n` uspoređuje brojeve, a `-r` stavlja veće ispred manjih.',
        example:['grep -F 4A- uzorak.txt','sort uzorak.txt | uniq -c | sort -nr > proba.txt','cat proba.txt'],
        explain:'U prvom ispisu ostaju sve posudbe razreda 4A. U datoteci `proba.txt` svaki čitatelj ima po jedan redak s brojem svojih posudbi. Za brojanje moraš zadržati sva ponavljanja do naredbe `uniq -c`.',
        tasks:[
          task('Iz `posudbe.txt` izdvoji pomoću `grep` i prikaži sve posudbe razreda 3A izvornim redoslijedom.',
            'Sve njihove oznake sadrže `3A-`. Zadrži ponavljanja.',
            'grep -F 3A- posudbe.txt',shown('grep',classA)),
          task('U jednom cjevovodu izdvoji iz `posudbe.txt` razred 3A pa razvrstaj oznake i ukloni ponavljanja. Rezultat preusmjeri u `3a.txt`.',
            'Počni kao u prošlom zadatku. Dodaj razvrstavanje i spajanje jednakih redaka prije znaka `>`.',
            'grep -F 3A- posudbe.txt | sort | uniq > 3a.txt',(s,r)=>onePerReader(s,r,group,'grep|')),
          task('Za sve razrede prikaži koliko je knjiga posudio svaki čitatelj. Razvrstaj `posudbe.txt` po oznaci pa upotrijebi `uniq` s brojanjem.',
            'Kreni od pune datoteke. Opciju `-c` dodaj naredbi koja spaja susjedne retke.',
            'sort posudbe.txt | uniq -c',(s,r)=>flow(s,r)==='sort|uniq-c' && lines(unpad(r.out))===lines(totals)),
          task('Prethodnom cjevovodu dodaj brojčano razvrstavanje od najvećeg broja posudbi do najmanjeg. Spremi rezultat u `poredak.txt`.',
            'Posljednja naredba treba obje opcije `-n` i `-r`. Preusmjeri njezin izlaz.',
            'sort posudbe.txt | uniq -c | sort -nr > poredak.txt',(s,r)=>flow(s,r,source,ranking)==='sort|uniq-c|sort-nr' && ranked(s))
        ]
      },
      {
        title:'Dijagnostika · višak na nacrtu',minutes:20,
        theory:'Kolega je izradio `nacrt.txt` naredbom `uniq posudbe.txt | sort`. Na nacrtu svaka oznaka znači jedan primjerak za ispis. Poredak djeluje uredno, ali kako možeš utvrditi pojavljuje li se svaka oznaka točno jednom?',
        example:['cat nacrt.txt','cat poredak.txt'],
        explain:'Broj u poretku označava posuđene knjige. U nacrtu se svako ponavljanje iste oznake pretvara u još jedan straničnik za istog čitatelja.',
        tasks:[
          task('Nacrt je već razvrstan. Pokreni `uniq` s brojanjem izravno nad `nacrt.txt`. Pronađi oznake uz koje stoji broj veći od jedan.',
            'Primijeni samo `uniq -c` na nacrt. Usporedi broj uz `3A-07` s brojem knjiga u poretku.',
            'uniq -c nacrt.txt',(s,r)=>flow(s,r,draft)==='uniq-c' && lines(unpad(r.out))===lines(frequency(oldList))),
          task('Iz izvornih `posudbe.txt` pripremi ispravljeni popis svih razreda. Razvrstaj oznake, svaku zadrži samo jednom i preusmjeri ih u `za_ispis.txt` bez brojeva posudbi.',
            'Ponovi prvi cjevovod iz pokusa B i na kraju mu dodaj `> za_ispis.txt`. Sačuvaj i stari nacrt.',
            'sort posudbe.txt | uniq > za_ispis.txt',(s,r)=>onePerReader(s,r,print))
        ]
      }
    ],
    predict:{
      q:'Na istom popisu u A koristimo `uniq`, a u B prije njega dodajemo `sort`. Koji će postupak ostaviti po jedan redak za svakog čitatelja?',
      options:['Samo A, jer treba sačuvati redoslijed posudbi.','Oba, jer se u oba poziva uniq.','Samo B, jer su neke jednake oznake međusobno udaljene.'],
      answer:2,why:'U A ostaje deset skupina. U B razvrstavanje okuplja jednake oznake pa dobivamo šest čitatelja. Za dvanaest posudbi treba šest straničnika.'
    },
    finish:{
      q:'Svaki redak u `ulazi.txt` sadrži oznaku jedne ekipe pri ulasku u dvoranu. Koji postupak daje broj ulazaka svake ekipe ako su ekipe ulazile više puta, različitim redoslijedom?',
      options:['`sort ulazi.txt | uniq -c`','`uniq -c ulazi.txt | sort`','`sort ulazi.txt | uniq | wc -l`'],
      answer:0,why:'Razvrstavanjem sve retke jedne ekipe dovodimo zajedno. Opcija `-c` zatim prebroji sve ulaske u svakoj skupini. Posljednja ponuđena naredba prebrojila bi ekipe.'
    },
    verify:[
      {label:'Izvorne posudbe i nacrt su očuvani, a `za_ispis.txt` sadrži šest različitih oznaka po redu.',check:s=>originals(s) && data(s,print)===lines(all)},
      {label:'`3a.txt` sadrži samo čitatelje razreda 3A bez ponavljanja. `poredak.txt` navodi sve čitatelje po broju posudbi, silazno.',check:s=>data(s,group)===lines(uniqueA) && ranked(s)}
    ]
  });
})();
