/* Prvi dvosat. Usporedba dviju putanja u dvjema radnim mapama. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const home='/home/ucenik', radio=home+'/Radio';
  const draft=radio+'/Nacrt', approved=radio+'/Odobreno', name='/najava.txt';
  const studio=radio+'/Studio/program.txt', archive=radio+'/Arhiva', show=radio+'/Emisija';
  const saved=archive+'/nacrt.txt', reading=show+'/za_citanje.txt';
  const early='Susret s književnicom u 10 sati.\n', current='Susret s književnicom u 11 sati.\n';
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[].concat(solution),check});
  const file=(s,path,text)=>s.fs[path]?.type==='file'&&s.fs[path].text===text&&A.can(s,path,4,'ucenik');
  const originals=s=>file(s,draft+name,early)&&file(s,approved+name,current);
  const untouched=s=>originals(s)&&file(s,studio,early);
  const preserved=s=>originals(s)&&file(s,saved,early);
  const ready=s=>file(s,reading,current)&&!s.fs[show+name];
  const published=s=>ready(s)&&file(s,studio,current);
  const ok=(r,cmd)=>r.code===0&&r.cmd===cmd&&r.user==='ucenik'&&!r.redirect&&r.pipeline.length===1;
  const read=(s,r,dir,absolute)=>{
    if(!untouched(s)||!ok(r,'cat')||s.cwd!==dir||r.args.length!==1)return false;
    const arg=r.args[0];
    if(absolute)return arg.startsWith('/')&&A.path(s,arg)===approved+name&&r.out===current;
    return /^(\.\/)*najava\.txt$/.test(arg)&&r.out===(dir===draft?early:current);
  };
  // Mapa kao odredište zadržava naziv izvorne datoteke.
  const transfer=(s,r,cmd,src,dst)=>{
    if(!ok(r,cmd))return false;
    const paths=r.args.filter(arg=>!arg.startsWith('-'));
    if(paths.length!==2||A.path(s,paths[0])!==src)return false;
    const dest=A.path(s,paths[1]);
    return (s.fs[dest]?.type==='dir'?dest+'/'+A.base(src):dest)===dst;
  };

  A.workshops.push({
    id:'W7',subject:'OS',ref:'Terminal',title:'Koja najava ide u eter?',view:'files',
    intro:'Školski radio ima dvije najave istog imena. Provjeri sat susreta s književnicom, sačuvaj nacrt i pripremi odobreni tekst za voditelja.',
    prerequisites:['L01','L02','L03','L04','L05'],
    setup(s){
      for(const path of [radio,draft,approved,radio+'/Studio'])A.put(s,path);
      A.put(s,draft+name,early);
      A.put(s,approved+name,current);
      A.put(s,studio,early);
    },
    phases:[
      {
        title:'Priprema · gdje radim?',minutes:15,
        theory:'U terminal upiši jednu naredbu iza znaka `$` i pritisni Enter. Znak `$` ne prepisuj. Direktorij je mapa. Radna mapa je ona u kojoj se trenutačno nalaziš. `pwd` ispisuje njezinu punu putanju, a `ls` popisuje što se u njoj nalazi.\nZa ulazak u mapu napiši `cd`, razmak i naziv mape. Velika i mala slova su važna. `cd ..` vraća te u nadređenu mapu, a `cd ~` u osobnu mapu. Naredba `cat` i naziv datoteke prikazuju njezin tekst.',
        example:['pwd','ls','cd Dokumenti','pwd','cd ~','cat pozdrav.txt'],
        explain:'Nakon `cd Dokumenti` nema poruke. Promjenu vidiš u sljedećem ispisu naredbe `pwd`. Nakon povratka u osobnu mapu možeš pročitati pozdrav. Punom putanjom `/home/ucenik/pozdrav.txt` možeš navesti i sve mape koje vode do datoteke.',
        tasks:[
          task('Ispiši putanju svoje osobne mape. U njoj počinješ rad.',
            'Upiši `pwd` malim slovima. Ako si već otišao u drugu mapu, najprije se vrati naredbom `cd ~`.',
            'pwd',(s,r)=>ok(r,'pwd')&&s.cwd===home&&r.out===home+'\n'&&untouched(s)),
          task('Uđi u mapu `Radio` i prikaži njezin sadržaj. Pronađi mape `Nacrt`, `Odobreno` i `Studio`.',
            'S `cd Radio` uđi u mapu pa naredbom `ls` prikaži sadržaj. U mapi Nacrt i mapi Odobreno nalazi se po jedna datoteka najava.txt.',
            ['cd Radio','ls'],(s,r)=>ok(r,'ls')&&s.cwd===radio&&untouched(s)&&
              r.args.filter(arg=>!arg.startsWith('-')).every(arg=>A.path(s,arg)===radio)&&
              ['Nacrt','Odobreno','Studio'].every(dir=>r.out.split('\n').some(line=>line===dir||line.endsWith(' '+dir))))
        ]
      },
      {
        title:'Pokus A · u mapi Nacrt',minutes:15,
        theory:'Putanja je zapis mjesta datoteke ili mape. Kosa crta `/` razdvaja imena mapa. Relativnu putanju čitaš od radne mape. Najkraći je primjer sam naziv datoteke. Apsolutna putanja počinje od korijena `/`. Na primjer, `/home/ucenik/pozdrav.txt` vodi do pozdrava iz tvoje osobne mape.',
        example:['cd Nacrt','pwd','ls','cat /home/ucenik/pozdrav.txt','pwd'],
        explain:'Pozdrav je izvan mape Nacrt. Ispis naredbe `pwd` prije i poslije čitanja potvrđuje da `cat` ne mijenja radnu mapu.',
        tasks:[
          task('Iz mape `Radio` uđi u `Nacrt`. Pročitaj `najava.txt` pomoću samog naziva. Zapamti sat susreta.',
            'Nakon ulaska u Nacrt upiši `cat`, razmak i ime datoteke. Ako se izgubiš, `cd ~/Radio/Nacrt` vodi do radne mape za pokus A.',
            ['cd Nacrt','cat najava.txt'],(s,r)=>read(s,r,draft,false)),
          task('Ostani u mapi `Nacrt` i pročitaj istoimenu najavu iz mape `Odobreno` apsolutnom putanjom od `/`.',
            'Iza `cat` navedi redom /home/ucenik, mapu Radio, mapu Odobreno i naziv datoteke. Poveži dijelove kosim crtama.',
            'cat /home/ucenik/Radio/Odobreno/najava.txt',(s,r)=>read(s,r,draft,true))
        ]
      },
      {
        title:'Pokus B · u mapi Odobreno',minutes:15,
        theory:'Promijeni samo radnu mapu. Iz `Nacrt` se s `..` vraćaš u `Radio`, pa `../Odobreno` vodi u susjednu mapu. Ponovi obje naredbe za čitanje iz pokusa A. Tipkom ↑ možeš pronaći prethodnu naredbu.',
        example:['pwd','ls ..','cd ../Odobreno','pwd','ls'],
        explain:'U obje mape vidiš naziv najava.txt. Za usporedbu trebaš pročitati i sadržaj. Zabilježi uz koju se od dvije naredbe promijenio ispis.',
        tasks:[
          task('Prijeđi u mapu `Odobreno`. Kao u pokusu A, pročitaj `najava.txt` pomoću samog naziva.',
            'Upotrijebi `cd ../Odobreno` i provjeri radnu mapu s `pwd`. Ponovi prvo čitanje.',
            ['cd ../Odobreno','cat najava.txt'],(s,r)=>read(s,r,approved,false)),
          task('Ostani u mapi `Odobreno`. Ponovi čitanje iz pokusa A apsolutnom putanjom do odobrene najave.',
            'Ponovi naredbu `cat` s punom putanjom koja počinje znakom `/`. Usporedi sat s drugim ispisom iz pokusa A.',
            'cat /home/ucenik/Radio/Odobreno/najava.txt',(s,r)=>read(s,r,approved,true))
        ]
      },
      {
        title:'Samostalna primjena · priprema emisije',minutes:25,
        theory:'Naredba `mkdir` stvara mapu. Uz opciju `-p` možeš navesti i mapu koja već postoji. Razmakom odvoji više naziva. `cp izvor odredište` stvara kopiju i ostavlja izvornik. Ako je odredište mapa, kopija zadržava staro ime. Ako navedeš i novi naziv datoteke, kopija dobiva taj naziv.\nNaredbom `mv staro novo` mijenjaš naziv datoteke ili je premještaš. Prije izvođenja provjeri putanje jer `cp` i `mv` mogu zamijeniti postojeću datoteku.',
        example:['cd ..','mkdir Proba','cp Nacrt/najava.txt Proba/','ls Proba','mv Proba/najava.txt Proba/test.txt','ls Proba','ls Nacrt'],
        explain:'U mapi Proba sad je test.txt. Izvorna najava u mapi Nacrt ostala je na mjestu. Primjer se izvodi zasebno pa u svojem terminalu kreni iz mape Odobreno.',
        tasks:[
          task('Vrati se u `Radio`. U njoj stvori dvije mape, `Arhiva` i `Emisija`. Za sljedeće zadatke ostani u mapi `Radio`.',
            'Iz mape Odobreno vrati se naredbom `cd ..`. Sada pomoću `mkdir -p` navedi dvije mape odvojene razmakom.',
            ['cd ..','mkdir -p Arhiva Emisija'],(s,r)=>ok(r,'mkdir')&&s.cwd===radio&&untouched(s)&&
              [archive,show].every(dir=>s.fs[dir]?.type==='dir'&&A.can(s,dir,7,'ucenik'))&&
              r.args.some(arg=>[archive,show].includes(A.path(s,arg)))),
          task('Kopiraj najavu iz mape `Nacrt` u `Arhiva` pod imenom `nacrt.txt`. Sačuvaj oba izvornika.',
            'Iza `cp` navedi najprije putanju do izvornika, potom putanju kopije s novim imenom.',
            'cp Nacrt/najava.txt Arhiva/nacrt.txt',(s,r)=>transfer(s,r,'cp',draft+name,saved)&&untouched(s)&&preserved(s)),
          task('Kopiraj odobrenu najavu u `Emisija` pod istim imenom `najava.txt`.',
            'Zadaj datoteku iz mape Odobreno kao izvor. Kao odredište navedi postojeću mapu `Emisija/`.',
            'cp Odobreno/najava.txt Emisija/',(s,r)=>transfer(s,r,'cp',approved+name,show+name)&&untouched(s)&&preserved(s)&&file(s,show+name,current)),
          task('Preimenuj kopiju u mapi `Emisija` iz `najava.txt` u `za_citanje.txt`. Zadrži arhivu i izvornike.',
            'Naredbi `mv` navedi dvije putanje. Obje počinju s `Emisija/`.',
            'mv Emisija/najava.txt Emisija/za_citanje.txt',(s,r)=>transfer(s,r,'mv',show+name,reading)&&untouched(s)&&preserved(s)&&ready(s))
        ]
      },
      {
        title:'Dijagnostika · što čita voditelj?',minutes:20,
        theory:'Voditelj čita `Studio/program.txt`. Naredbi `cat` možeš dati dvije putanje odvojene razmakom. Sadržaji se ispisuju redom kojim si naveo putanje. Provjeri vrijeme susreta u oba retka. Ako zamijeniš izvor i odredište pri kopiranju, možeš izgubiti ispravnu verziju.',
        example:['cd ~/Radio','pwd','ls Studio','ls Emisija','cat Nacrt/najava.txt Odobreno/najava.txt'],
        explain:'Prvi redak dolazi iz nacrta, drugi iz odobrenog teksta. Sada isti postupak primijeni na datoteke voditelja i redakcije.',
        tasks:[
          task('Jednom naredbom pročitaj prvo `Studio/program.txt`, zatim `Emisija/za_citanje.txt`. Koji je termin ostao u studiju?',
            'Iz mape Radio navedi obje datoteke iza `cat`. Redak iz studija mora biti prvi.',
            'cat Studio/program.txt Emisija/za_citanje.txt',(s,r)=>ok(r,'cat')&&r.args.length===2&&A.path(s,r.args[0])===studio&&
              A.path(s,r.args[1])===reading&&r.out===early+current&&untouched(s)&&preserved(s)&&ready(s)),
          task('Kopiraj `Emisija/za_citanje.txt` preko zastarjelog teksta `Studio/program.txt`. Zadrži kopiju u mapi Emisija i oba izvornika.',
            'Nakon `cp` prvo navedi točan tekst, a zatim datoteku voditelja. Poslije kopiranja sadržaj možeš provjeriti i naredbom `cat Studio/program.txt`.',
            'cp Emisija/za_citanje.txt Studio/program.txt',(s,r)=>transfer(s,r,'cp',reading,studio)&&preserved(s)&&published(s))
        ]
      }
    ],
    predict:{
      q:'U mapama Nacrt i Odobreno nalaze se različiti tekstovi pod imenom najava.txt. Što će se promijeniti kad iz mape Nacrt prijeđeš u Odobreno i ponoviš naredbe `cat najava.txt` i `cat /home/ucenik/Radio/Odobreno/najava.txt`?',
      options:['Promijenit će se samo ispis pri čitanju po imenu.','Promijenit će se samo ispis pri čitanju punom putanjom.','Promijenit će se oba ispisa.'],
      answer:0,why:'Samo ime najava.txt vodi do datoteke u radnoj mapi. Zato se termin promijenio s 10 na 11 sati. Punom putanjom u oba si pokusa došao do odobrene najave u 11 sati.'
    },
    finish:{
      q:'Radiš u mapi `/home/ucenik/Novine/Tisak`. Kako ćeš datoteku `/home/ucenik/Novine/Tekst/clanak.txt` kopirati u radnu mapu pod imenom `naslovnica.txt` i sačuvati izvornik?',
      options:['`mv ../Tekst/clanak.txt naslovnica.txt`','`cp Tekst/clanak.txt naslovnica.txt`','`cp ../Tekst/clanak.txt naslovnica.txt`'],
      answer:2,why:'Dio putanje `..` vodi jednu razinu prema gore, do mape Novine. Odatle putanja vodi u Tekst. Naredba `cp` ostavlja izvornik i daje kopiji ime naslovnica.txt u radnoj mapi Tisak.'
    },
    verify:[
      {label:'Obje izvorne najave su sačuvane, a Arhiva/nacrt.txt sadrži termin u 10 sati.',check:preserved},
      {label:'Emisija/za_citanje.txt i Studio/program.txt sadrže termin u 11 sati. Staro ime Emisija/najava.txt uklonjeno je preimenovanjem.',check:published}
    ]
  });
})();
