/* Dva popisa za isti školski program. Putanje u njima relativne su prema radnoj mapi. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[].concat(solution),check});
  const vault='/srv/kino', work='/home/ucenik/kino', kept='/home/ucenik/zateceno';
  const record=vault+'/primopredaja.txt';
  const note='08:00 Odbor odobrio program P7. Za projekciju vrijedi odobreno.sha256.\n'+
    '08:20 Pri izvozu programa odabran je radni nacrt umjesto P7.\n'+
    '08:21 Automatski izrađen izvoz.sha256 za izvezene datoteke.\n'+
    '08:25 Izvezene datoteke preuzete u mapu za projekciju.\n';
  const names=['blok.txt','odjava.txt'];
  const version=(name,film)=>{
    const text=['01 Kišni grad\n02 '+film+'\n03 Povratak\n','Zahvaljujemo školskim filmskim družinama.\n'];
    const manifest=text.map((t,i)=>A.sha256(t)+'  '+names[i]+'\n').join('');
    return {folder:vault+'/'+name,list:vault+'/'+name+'.sha256',text,manifest};
  };
  const draft=version('izvoz','Most'), approved=version('odobreno','Svjetionik');
  const readable=(s,p,value)=>s.fs[p]?.type==='file' && s.fs[p].text===value && A.can(s,p,4,'ucenik');
  const protectedEntry=(s,p,mode)=>s.fs[p]?.owner==='root' && s.fs[p].mode===mode &&
    !Object.keys(s.fs[p].acl||{}).length;
  const trusted=(s,v)=>protectedEntry(s,vault,0o555) && protectedEntry(s,v.list,0o444) &&
    readable(s,v.list,v.manifest);
  const intact=(s,dir,v)=>names.every((n,i)=>readable(s,dir+'/'+n,v.text[i]));
  const saved=s=>intact(s,kept,draft) && trusted(s,draft);
  const ready=s=>intact(s,work,approved) && trusted(s,approved);
  const unchanged=s=>intact(s,work,draft) && trusted(s,draft) && trusted(s,approved);
  const acted=(r,cmd)=>r.cmd===cmd && r.user==='ucenik' && r.code===0 && !r.redirect;
  const resolve=(s,arg)=>{try{return A.path(s,arg)}catch{return null}};
  const uses=(s,r,path)=>r.args.some(a=>resolve(s,a)===path);
  const show=(s,r,path)=>acted(r,'cat') && uses(s,r,path) && r.out.trim().length>0;
  // Provjeri obje stvarno pročitane putanje. I nedostatak datoteke vraća status 1.
  function checked(s,r,dir,version,list){
    const same=version===list;
    return s.cwd===dir && intact(s,dir,version) && trusted(s,list) &&
      r.user==='ucenik' && r.cmd==='sha256sum' && !r.redirect && r.code===(same?0:1) &&
      ['-c','--check'].includes(r.args[0]) && resolve(s,r.args[1])===list.list &&
      r.results?.length===2 && names.every((n,i)=>{
        const item=r.results[i];
        return item.path===dir+'/'+n && !item.unreadable && item.ok===(same||i===1);
      });
  }
  function copied(s,r,from,into,candidates){
    if(!acted(r,'cp'))return false;
    const dest=resolve(s,r.args.at(-1));
    return candidates.some(n=>uses(s,r,from+'/'+n) && (dest===into || dest===into+'/'+n));
  }
  const checkDraft='sha256sum -c '+draft.list, checkApproved='sha256sum -c '+approved.list;
  A.workshops.push({
    id:'W17',subject:'SIS',ref:'Provjera cjelovitosti i izvora',title:'Koji popis vrijedi za projekciju?',
    intro:'Filmska smotra počinje za sat vremena. Na probi se drugi film razlikuje od najavljenoga, a računalo javlja da provjera prolazi. Otkrij zašto, sačuvaj zatečeni program i pripremi odobrenu verziju. Radi kao `ucenik` bez `sudo`.',
    prerequisites:['L03','L05','SIS05','SIS14'],view:'files',
    setup(s){
      A.put(s,vault,null,0o555,'root');
      A.put(s,record,note,0o444,'root');
      A.put(s,work);
      A.put(s,kept);
      for(const v of [draft,approved]){
        A.put(s,v.folder,null,0o555,'root');
        A.put(s,v.list,v.manifest,0o444,'root');
        names.forEach((n,i)=>A.put(s,v.folder+'/'+n,v.text[i],0o444,'root'));
      }
      names.forEach((n,i)=>A.put(s,work+'/'+n,draft.text[i]));
      A.put(s,vault+'/proba.sha256',A.sha256(draft.text[1])+'  odjava.txt\n',0o444,'root');
      s.cwd=work;
    },
    phases:[
      {
        title:'Priprema · što je odbor odobrio?',minutes:15,
        theory:'Radna mapa `~/kino` sadrži program projekcije. Znak `~` označava osobnu mapu. Naredba `pwd` ispisuje radnu mapu, a `cat DATOTEKA` prikazuje tekst. Odbor je nastavniku izravno predao zapise u `/srv/kino`. Iz bilješke saznaj namjenu svakog popisa.\nNaredbom `ls -ld MAPA DATOTEKA` provjeri prava obaju objekata. Opcija `-l` uključuje vlasnika i prava, a `-d` prikazuje samu mapu. Slovo `w` znači pisanje. Bez njega u datoteci ne možeš mijenjati sadržaj, a bez njega u mapi ne možeš zamijeniti njezine stavke. Provjeravamo običan učenički pristup.',
        example:['pwd','ls -ld ~/kino ~/kino/blok.txt','cat ~/kino/blok.txt'],
        explain:'Vlasnik radne mape i programa je ucenik. Na tim mjestima ima pravo pisanja. Usporedi to s mjestom na kojem nastavnik čuva popise.',
        tasks:[
          task('Pročitaj `/srv/kino/primopredaja.txt`. Koji je popis nastao nakon pogrešnog odabira? Koji vrijedi za projekciju?',
            'Prikaži cijelu bilješku pomoću `cat` i prati slijed po vremenima.',
            'cat '+record,(s,r)=>show(s,r,record) && readable(s,record,note)),
          task('Jednim dugim ispisom prikaži samu mapu `/srv/kino` i obje datoteke u njoj, `odobreno.sha256` i `izvoz.sha256`. Potraži vlasnika i pravo pisanja.',
            'Nakon `ls -ld` navedi sve tri pune putanje odvojene razmacima.',
            'ls -ld '+vault+' '+approved.list+' '+draft.list,(s,r)=>acted(r,'ls') &&
              [vault,approved.list,draft.list].every(p=>uses(s,r,p)) && trusted(s,draft) && trusted(s,approved) &&
              r.out.includes('dr-xr-xr-x') && r.out.split('-r--r--r--').length>=3 &&
              r.args.some(a=>/^-[lAad1h]*d[lAad1h]*$/.test(a)))
        ]
      },
      {
        title:'Pokus A · popis pri izvozu',minutes:15,
        theory:'Sažetak SHA-256 je niz od 64 heksadekadske znamenke izračunan iz sadržaja datoteke. Uz sažetak u popisu stoji putanja. Naredba `sha256sum DATOTEKA` računa sažetak, a `sha256sum -c POPIS` ponavlja izračun za svaki zapis i uspoređuje rezultat s tim popisom. `OK` znači podudaranje. Status 0 znači da su sve provjere uspjele.\nImena bez početne kose crte u našim popisima odnose se na radnu mapu. Ako si je promijenio, naredbom `cd ~/kino` vrati se prije pokusa.',
        example:['sha256sum odjava.txt','cat /srv/kino/proba.sha256','sha256sum -c /srv/kino/proba.sha256'],
        explain:'Probni popis sadrži samo odjavu. Isti niz uz odjava.txt u prva dva ispisa objašnjava rezultat OK. U pokusima A i B svaki popis obuhvaća dvije datoteke.',
        tasks:[
          task('Prikaži sadržaj `/srv/kino/izvoz.sha256`. Zapamti uz koja imena stoje sažeci.',
            'Čitaj popis naredbom `cat`. Izračun sažetka samog popisa dao bi samo jedan broj.',
            'cat '+draft.list,(s,r)=>unchanged(s) && show(s,r,draft.list)),
          task('Iz `~/kino` provjeri obje datoteke prema `/srv/kino/izvoz.sha256`. Usporedi oba rezultata i status naredbe.',
            'Provjeri `pwd`. Opciji `-c` predaj punu putanju popisa koji je načinjen pri izvozu.',
            ['cd ~/kino',checkDraft],(s,r)=>checked(s,r,work,draft,draft))
        ]
      },
      {
        title:'Pokus B · odobreni program',minutes:15,
        theory:'Ostavi obje radne datoteke i radnu mapu kao u pokusu A. Promijeni samo popis za usporedbu. Za čitljivu datoteku `FAILED` znači da se sažetak razlikuje. Poruka `FAILED open or read` znači da čitanje nije uspjelo. U oba slučaja ukupni status može biti 1 pa pogledaj i pojedinačne retke.',
        example:['pwd','sha256sum blok.txt odjava.txt','cat /srv/kino/izvoz.sha256'],
        explain:'Redoslijed i imena olakšavaju usporedbu redaka. Zabilježi kojem se imenu mijenja očekivani sažetak kad uzmeš drugi popis.',
        tasks:[
          task('Prikaži `/srv/kino/odobreno.sha256`. Usporedi ga s popisom iz A. Koji se zapis razlikuje?',
            'Upotrijebi `cat` pa usporedi retke za ista imena.',
            'cat '+approved.list,(s,r)=>unchanged(s) && show(s,r,approved.list)),
          task('Iz `~/kino` provjeri isti par prema `/srv/kino/odobreno.sha256`. Pronađi odstupanje dok su obje datoteke čitljive.',
            'Ponovi provjeru s `-c` i drugim popisom. Ako datoteka nedostaje, vrati je iz `/srv/kino/izvoz` pa ponovi pokus.',
            ['cd ~/kino',checkApproved],(s,r)=>checked(s,r,work,draft,approved))
        ]
      },
      {
        title:'Samostalna primjena · sačuvaj trag i popravi program',minutes:25,
        theory:'Prije popravka sačuvaj oba zatečena teksta u pripremljenoj mapi `~/zateceno`. Naredba `cp PRVA DRUGA MAPA` kopira dvije datoteke pod njihovim imenima. Naredba `cp IZVOR CILJ` može prepisati postojeći cilj pa provjeri smjer kopiranja. Ovdje čuvamo sadržaj za usporedbu. Potpuna forenzička preslika uključivala bi više podataka.\nOdbor čuva odobrene datoteke u `/srv/kino/odobreno` i primjerke iz izvoza u `/srv/kino/izvoz`. Taj drugi izvor možeš upotrijebiti za oporavak zatečenih tekstova ako si ih slučajno prepisao. Naredbom `cat -n PRVA DRUGA` prikaži oba teksta s brojevima redaka.',
        example:['ls -ld ~/zateceno','cp ~/kino/odjava.txt ~/zateceno/','cat -n ~/kino/odjava.txt ~/zateceno/odjava.txt'],
        explain:'Odjava se u primjeru dvaput prikazuje jer se čitaju dvije kopije. Primjer se izvodi odvojeno pa u svojem terminalu još trebaš kopirati obje datoteke.',
        tasks:[
          task('Iz `~/kino` kopiraj `blok.txt` i `odjava.txt` u `~/zateceno`. Zadrži imena i oba radna izvornika.',
            'U `cp` navedi oba izvorna imena s putanjama i na kraju postojeću odredišnu mapu.',
            'cp ~/kino/blok.txt ~/kino/odjava.txt ~/zateceno/',(s,r)=>unchanged(s) && saved(s) && copied(s,r,work,kept,names)),
          task('Uđi u `~/zateceno` i provjeri spremljeni par prema `/srv/kino/izvoz.sha256`. Možeš li sada pokazati što je zatečeno?',
            'Nakon `cd` pozovi `sha256sum -c` za popis pri izvozu. Oba retka trebaju pokazati `OK`.',
            ['cd ~/zateceno',checkDraft],(s,r)=>checked(s,r,kept,draft,draft)),
          task('Jednim pozivom `cat` prikaži oba primjerka datoteke `blok.txt` iz `~/zateceno` i `/srv/kino/odobreno`. Usporedi naslove filmova pod brojem 02.',
            'Navedi dvije pune putanje. U zapisu je broj filma lijevo od naslova.',
            'cat -n ~/zateceno/blok.txt /srv/kino/odobreno/blok.txt',(s,r)=>saved(s) &&
              show(s,r,kept+'/blok.txt') && show(s,r,approved.folder+'/blok.txt') &&
              readable(s,approved.folder+'/blok.txt',approved.text[0])),
          task('Kopiraj samo odobreni `blok.txt` iz `/srv/kino/odobreno` u `~/kino`. Zadrži odjavu i oba zatečena teksta.',
            'Provjeri da je odredište radna mapa za projekciju. Ako si pogriješio s kopijom dokaza, obnovi je iz `/srv/kino/izvoz`.',
            'cp /srv/kino/odobreno/blok.txt ~/kino/',(s,r)=>saved(s) && ready(s) &&
              copied(s,r,approved.folder,work,['blok.txt']) && !uses(s,r,approved.folder+'/odjava.txt'))
        ]
      },
      {
        title:'Dijagnostika · opet odstupanje?',minutes:20,
        theory:'Nakon popravka kolega i dalje dobiva `FAILED`. Popis sadrži relativne putanje. Kad ga otvoriš punom putanjom, odabrao si točan popis, ali i dalje moraš provjeriti iz koje mape naredba čita datoteke. Ispitaj obje mape istim odobrenim popisom. Nemoj popravljati sačuvani dokaz.',
        example:['pwd','sha256sum ~/zateceno/blok.txt ~/kino/blok.txt'],
        explain:'Usporedi pune putanje i sažetke dvaju programa. Zabilježi u kojoj mapi treba ostati odstupanje i zašto.',
        tasks:[
          task('Iz `~/zateceno` provjeri obje datoteke prema `/srv/kino/odobreno.sha256`. Potvrdi da je sačuvano izvorno odstupanje samo u programu.',
            'Provjeri radnu mapu i upotrijebi isti popis kao u pokusu B. Zatečeni blok treba dati `FAILED`, a odjava `OK`.',
            ['cd ~/zateceno',checkApproved],(s,r)=>checked(s,r,kept,draft,approved)),
          task('Prije projekcije ponovi provjeru iz `~/kino` prema `/srv/kino/odobreno.sha256`. Potvrdi podudaranje obiju radnih datoteka.',
            'Promijeni radnu mapu naredbom `cd`. Ako nedostaje odobreni tekst, kopiraj ga iz `/srv/kino/odobreno` i ponovi provjeru.',
            ['cd ~/kino',checkApproved],(s,r)=>checked(s,r,work,approved,approved))
        ]
      }
    ],
    predict:{
      q:'U A se program i odjava provjeravaju popisom nastalim pri izvozu. U B se iste dvije datoteke provjeravaju popisom odobrenog programa. Drugi je film pri izvozu zamijenjen, odjava je ostala ista. Koji ishod očekuješ?',
      options:['Samo će odjava proći u oba pokusa, a program neće proći ni u jednom.','Sve će proći u A. U B će se razlikovati samo program.','Sve će proći u oba pokusa jer su oba popisa zaštićena.'],answer:1,
      why:'Noviji popis bilježi i već učinjenu pogrešku. Popis koji je potvrdio odbor pokazuje odstupanje u programu. Prava pisanja pomažu očuvati zapise. Njihovu namjenu znamo iz primopredaje.'
    },
    finish:{
      q:'Uz nacrt školskog plakata stigao je popis sažetaka iz iste radne mape. Provjera daje OK. Tiskara traži potvrdu da je to verzija koju je odobrio urednik. Koji dokaz još treba pribaviti?',
      options:['Dva nova izračuna nad istim nacrtom.','Ispis vlasnika datoteke iz radne mape.','Popis odobrenog izdanja od urednika preko provjerenog kanala i rezultat usporedbe nacrta s njim.'],answer:2,
      why:'Sažetak omogućuje usporedbu sadržaja s određenim zapisom. Podrijetlo zapisa i potvrdu verzije treba provjeriti zasebno.'
    },
    verify:[
      {label:'U ~/kino su oba teksta iz odobrenog programa, a popis odobreno.sha256 ostao je zaštićen',check:ready},
      {label:'U ~/zateceno su oba teksta iz izvoza, a popis izvoz.sha256 ostao je zaštićen',check:saved}
    ]
  });
})();
