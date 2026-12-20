/* Dvosati o pohrani i oporavku. Svi podaci ostaju na nastavnom disku. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const home='/home/ucenik/';
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[].concat(solution),check});
  const ok=(r,cmd)=>r.code===0&&r.cmd===cmd;
  const file=(s,path,text)=>s.fs[path]?.type==='file'&&s.fs[path].text===text&&A.can(s,path,4,'ucenik');
  const samePath=(s,arg,path)=>{
    try{return A.path(s,arg)===path}catch{return false}
  };
  const names=(s,r,path)=>r.args.some(a=>samePath(s,a,path));

  const point='/mnt/mjere', am=point+'/jutro.txt', pm=point+'/podne.txt';
  const morning='08:00  18 °C\n', noon='12:00  23 °C\n';
  const uuid='bcbe16b7-95b2-42fe-8c43-65ce429e7134';
  const entry='UUID='+uuid+' '+point+' ext4 defaults 0 2';
  const stale=entry.replace('7134','7143');
  const table='/etc/fstab', backup=home+'fstab.prije';
  const config=(s,path,row)=>{
    const text=s.fs[path]?.text;
    if(!text||!A.can(s,path,4,'ucenik'))return false;
    const records=text.split('\n').map(l=>l.trim().replace(/\s+/g,' ')).filter(l=>l&&!l.startsWith('#'));
    return records.length===2&&records.includes('/dev/sda1 / ext4 defaults 0 1')&&records.includes(row);
  };
  const mounted=s=>s.disk.mount===point;
  const fixed=s=>mounted(s)&&s.disk.fromFstab===true&&config(s,table,entry);
  const copies=s=>file(s,home+'jutro.txt',morning)&&file(s,home+'podne.txt',noon)&&
    file(s,am,morning)&&file(s,pm,noon)&&config(s,backup,stale);
  const df=(s,r,device)=>ok(r,'df')&&samePath(s,r.args.find(a=>!a.startsWith('-')),point)&&
    r.out.includes('Type Size')&&r.out.includes(device+'  ext4');
  const mountProbe=(title,theory,attached)=>({
    title,minutes:15,theory,
    example:attached?['sudo mount /dev/sdb1 /mnt/mjere','mount']:['df -hT /home/ucenik'],
    explain:attached?'U ispisu potraži uređaj ispred riječi `on` i direktorij iza nje. Primjer radi na kopiji pa u zadatku montiraj disk i u svojem terminalu.':
      'Stupac Filesystem pokazuje uređaj, a Mounted on direktorij na kojem mu počinje datotečni sustav. I više direktorija može pripadati istom uređaju.',
    tasks:[
      task((attached?'Montiraj `/dev/sdb1` na `/mnt/mjere`. ':'Ostavi drugi disk odmontiran. ')+
        'Za `/mnt/mjere` prikaži uređaj, vrstu i veličinu u čitljivom obliku.',
        'Uz `df -hT` navedi baš direktorij pokusa.',
        [...(attached?['sudo mount /dev/sdb1 /mnt/mjere']:[]),'df -hT /mnt/mjere'],
        (s,r)=>(attached?mounted(s):!s.disk.mount)&&df(s,r,attached?'/dev/sdb1':'/dev/sda1')),
      task('Naredbom `cat` pokušaj pročitati `/mnt/mjere/jutro.txt`. '+(attached?
        'Usporedi očitanje s ishodom pokusa A.':'Očekivana pogreška ovdje se priznaje kao rezultat.'),
        'Navedi točan naziv datoteke. Nemoj stvarati novu datoteku.',
        'cat /mnt/mjere/jutro.txt',
        (s,r)=>r.cmd==='cat'&&names(s,r,am)&&(attached?
          mounted(s)&&r.code===0&&r.out===morning&&file(s,am,morning):
          !s.disk.mount&&s.fs[point]?.type==='dir'&&!s.fs[am]&&r.code===1&&r.out.includes(am+': No such file')))
    ]
  });

  A.workshops.push({
    id:'W5',subject:'OS',ref:'Montiranje diskova',title:'Gdje su jutarnja mjerenja?',view:'disk',
    intro:'Školska meteorološka postaja sprema očitanja na drugi disk. Pronađi jutarnji zapis, dodaj podnevni i popravi automatsko montiranje. Sve radnje izvodi samo u simulatoru.',
    prerequisites:['OS06','OS07'],
    setup(s){
      Object.assign(s.disk,{table:'gpt',part:true,fs:'ext4'});
      s.disk.saved['/jutro.txt']={type:'file',text:morning,mode:0o644,owner:'root',group:'root',acl:{}};
      A.put(s,home+'podne.txt',noon);
      s.fs[table].text+=stale+'\n';
    },
    phases:[
      {
        title:'Priprema',minutes:15,
        theory:'Disk `sdb` ima particiju `sdb1` s datotečnim sustavom ext4. Ne formatiraj je jer već sadrži podatke. `lsblk -f` pokazuje vrstu sustava, njegovu jedinstvenu oznaku UUID i mjesto montiranja. Točka montiranja je direktorij kroz koji ćeš pristupati disku. U simulatoru mora biti prazan. Za stvaranje direktorija pod `/mnt` trebaju administratorske ovlasti koje daje `sudo`.',
        example:['lsblk','cat ~/podne.txt'],
        explain:'Na `sda1` vidiš korijen `/`. Na `sdb1` stupac MOUNTPOINTS je prazan. Podnevno mjerenje već postoji u tvojem osobnom direktoriju.',
        tasks:[
          task('Prikaži vrstu datotečnog sustava i UUID na obje particije. Pronađi redak za `sdb1`.',
            'Upotrijebi opciju `-f` za detalje o datotečnom sustavu.','lsblk -f',
            (s,r)=>ok(r,'lsblk')&&!s.disk.mount&&r.out.includes('sdb1  ext4   '+uuid)),
          task('Pripremi prazan direktorij `/mnt/mjere`. Još nemoj montirati disk.',
            'Za stvaranje direktorija upotrijebi `sudo mkdir PUTANJA`.','sudo mkdir /mnt/mjere',
            (s,r)=>ok(r,'mkdir')&&names(s,r,point)&&!s.disk.mount&&s.fs[point]?.type==='dir'&&
              !Object.keys(s.fs).some(k=>k.startsWith(point+'/')))
        ]
      },
      mountProbe('Pokus A · prije montiranja',
        'Naredba `df` s putanjom pokazuje kojem datotečnom sustavu putanja trenutačno pripada. Opcija `-h` daje veličine u čitljivim jedinicama, a `-T` prikazuje vrstu. Zapiši uređaj i ishod čitanja datoteke naredbom `cat`. Poruka `No such file or directory` vrijedi za zadanu putanju u tom trenutku.',false),
      mountProbe('Pokus B · poslije montiranja',
        'Promijeni samo jednu stvar. Pomoću `sudo mount UREĐAJ DIREKTORIJ` priključi datotečni sustav na postojeći direktorij. Ponovi obje provjere iz pokusa A s potpuno istim putanjama. Usporedi uređaje čak i ako su oba sustava vrste ext4.',true),
      {
        title:'Samostalna primjena',minutes:25,
        theory:'`cp IZVOR ODREDIŠTE` kopira datoteku. Za pisanje u korijen drugog diska ovdje treba `sudo`. Znak `~` označava tvoj osobni direktorij. U `/etc/fstab` su pravila za montiranje pa prije izmjene sačuvaj kopiju. `sudo umount PUTANJA` odvaja disk uz očuvane podatke. Ako terminal radi na tom disku, prvo ga napusti naredbom `cd ~`.',
        example:['ls -ld /mnt/mjere','cat /etc/fstab'],
        explain:'Dozvole pokazuju tko smije pisati u direktorij. U tablici razlikuj redak za `/` od retka za `/mnt/mjere`.',
        tasks:[
          task('Kopiraj jutarnje mjerenje s diska u `~/jutro.txt`. Zadrži izvornik.',
            'Odredište može biti direktorij `~/`.','cp /mnt/mjere/jutro.txt ~/',
            (s,r)=>ok(r,'cp')&&mounted(s)&&names(s,r,am)&&file(s,am,morning)&&file(s,home+'jutro.txt',morning)),
          task('Kopiraj `~/podne.txt` na montirani disk pod istim imenom. Zadrži i osobnu kopiju.',
            'Za pisanje u `/mnt/mjere` upotrijebi `sudo cp`.','sudo cp ~/podne.txt /mnt/mjere/',
            (s,r)=>ok(r,'cp')&&mounted(s)&&names(s,r,home+'podne.txt')&&file(s,pm,noon)&&file(s,home+'podne.txt',noon)),
          task('Kopiraj sadašnja pravila iz `/etc/fstab` u `~/fstab.prije`.',
            'Tablicu možeš čitati kao običan korisnik.','cp /etc/fstab ~/fstab.prije',
            (s,r)=>ok(r,'cp')&&names(s,r,table)&&config(s,table,stale)&&file(s,backup,s.fs[table].text)),
          task('Odmontiraj dodatni disk s oba očitanja. Očuvaj direktorij za novo montiranje.',
            'Ako vidiš `Target is busy`, izađi iz direktorija i ponovi `umount`.',['cd ~','sudo umount /mnt/mjere'],
            (s,r)=>ok(r,'umount')&&!s.disk.mount&&s.disk.saved['/jutro.txt']?.text===morning&&s.disk.saved['/podne.txt']?.text===noon)
        ]
      },
      {
        title:'Dijagnostika',minutes:20,
        theory:'`sudo mount -a` u ovoj simulaciji primjenjuje dodatni zapis iz `/etc/fstab`. U njemu su izvor (UUID), odredište, vrsta sustava, opcije, oznaka za alat dump i redoslijed provjere sustava. `defaults 0 2` ostavi nepromijenjeno. Usporedi UUID sa stvarnim ispisom `sudo blkid /dev/sdb1`. U `sudo nano /etc/fstab` možeš ispraviti oznaku i spremiti promjenu. Očuvaj redak za `/`.',
        example:['sudo blkid /dev/sdb1','cat /etc/fstab'],
        explain:'Usporedi posljednje četiri znamenke. U tablici oznaka dolazi odmah iza `UUID=` bez navodnika. Izmjena tablice sama po sebi ne montira disk.',
        tasks:[
          task('Pokušaj montirati prema zatečenoj tablici. Za ovaj korak traži se pogreška pri prepoznavanju uređaja.',
            'Prije ispravka pokreni `sudo mount -a`. Ako si već izmijenio tablicu, vrati je iz `~/fstab.prije`.',
            'sudo mount -a',(s,r)=>r.cmd==='mount'&&r.args[0]==='-a'&&r.code===1&&!s.disk.mount&&
              config(s,table,stale)&&r.out.includes('Provjeri uređaj i datotečni sustav')),
          task('Ispravi UUID u tablici. Montiraj prema njoj i jednom naredbom `cat` pročitaj `jutro.txt` pa `podne.txt` s dodatnog diska.',
            'Uredi tablicu u `nano` ili pripremi radnu kopiju. `grep -v UUID=` izostavlja jedini redak s UUID-om, `>` piše novu datoteku, a `>>` dodaje ispravljen redak. Nakon spremanja pokreni `sudo mount -a`.',
            ['sudo blkid /dev/sdb1','cat /etc/fstab','grep -v UUID= /etc/fstab > ~/fstab.radni',
              "echo '"+entry+"' >> ~/fstab.radni",'sudo cp ~/fstab.radni /etc/fstab','sudo mount -a',
              'cat /mnt/mjere/jutro.txt /mnt/mjere/podne.txt'],
            (s,r)=>ok(r,'cat')&&names(s,r,am)&&names(s,r,pm)&&r.out===morning+noon&&fixed(s)&&file(s,am,morning)&&file(s,pm,noon))
        ]
      }
    ],
    predict:{
      q:'Što će se promijeniti kad montiraš dodatnu particiju i ponoviš provjere za iste putanje?',
      options:['Samo vrsta datotečnog sustava.','Uređaj koji pokazuje df i dostupnost jutarnjeg zapisa.','Jutarnji zapis premjestit će se u osobni direktorij.'],
      answer:1,why:'Prije montiranja direktorij pripada uređaju /dev/sda1. Nakon montiranja kroz isti direktorij čitaš /dev/sdb1 i njegov zapis. Oba sustava su ext4.'
    },
    finish:{
      q:'Na drugom računalu možeš ručno montirati particiju, ali nakon zamjene diska pravilo s UUID-om više ne radi. Što prvo provjeravaš?',
      options:['Odgovara li oznaka u tablici datotečnom sustavu novog diska.','Treba li još jednom formatirati disk.','Je li naziv direktorija jednak nazivu uređaja.'],
      answer:0,why:'Novi datotečni sustav može imati novi UUID. Ručno montiranje imenom uređaja može uspjeti i uz zastarjelu oznaku u tablici.'
    },
    verify:[
      {label:'Ispravna tablica s korijenom / i diskom montiranim preko mount -a na /mnt/mjere',check:fixed},
      {label:'Oba mjerenja na disku i u osobnom direktoriju te izvorna pravila u ~/fstab.prije',check:copies}
    ]
  });

  // Svaka izmjena ima zaseban naziv. Četvrta datoteka ostaje u punoj kopiji.
  const t0={
    'izvor/plan.txt':'Polazak u 8 sati\n','izvor/karta.txt':'Staza A\n',
    'izvor/pravila.txt':'Ponijeti vodu\n','izvor/kontakt.txt':'Voditelj izleta\n'
  };
  const i1={'izvor/plan.txt':'Polazak u 9 sati\n'}, i2={'izvor/karta.txt':'Staza B\n'};
  const i3={'izvor/pravila.txt':'Kaciga obvezna\n'};
  const d2={...i1,...i2}, d3={...d2,...i3};
  const t2={...t0,...d2}, t3={...t0,...d3}, skipped={...t0,...i2,...i3};
  const archives={puna:t0,i1,i2,d2,i3,d3};
  const manifest=data=>Object.entries(data).map(([name,value])=>A.sha256(value)+'  '+name+'\n').join('');
  const restored=(s,dir,data)=>Object.entries(data).every(([name,value])=>file(s,home+dir+'/'+name,value));
  const inside=(s,key)=>{
    const target=home+key+'.tar', data=archives[key];
    const rows=A.archiveContents(s,target);
    const files=rows.filter(([,text])=>text!==null);
    return A.can(s,target,4,'ucenik')&&rows.every(([path,text])=>text!==null||path==='izvor')&&
      files.length===Object.keys(data).length&&Object.entries(data).every(([name,value])=>
        files.some(([path,text])=>path===name&&text===value));
  };
  const made=(s,r,key)=>ok(r,'tar')&&r.args[0].includes('c')&&samePath(s,r.args[1],home+key+'.tar')&&inside(s,key);
  const extracted=(s,dir,key)=>s.extracted?.target===home+dir&&s.extracted.archive===home+key+'.tar'&&inside(s,key);
  const tested=(s,r,dir,list,data,failed=false)=>{
    if(r.cmd!=='sha256sum'||r.code!==(failed?1:0)||!samePath(s,r.args[1],list)||!r.out||
      !file(s,list,manifest(data))||r.results?.length!==Object.keys(data).length)return false;
    return Object.keys(data).every(name=>r.results.some(test=>test.path===home+dir+'/'+name&&
      !test.unreadable&&test.ok===!(failed&&name==='izvor/plan.txt')));
  };
  const restoreArm=(dir,incremental)=>{
    const keys=incremental?['i1','i2']:['d2'];
    return {
      title:incremental?'Pokus A · inkrementalni povrat':'Pokus B · diferencijalni povrat',minutes:15,
      theory:(incremental?
        'Inkrementalna kopija sadrži izmjene od prethodne kopije u nizu. Na punu kopiju u `~/A` primijeni prvo izmjene iz T1, zatim iz T2. Ista se putanja pri raspakiravanju prepisuje pa slijedi vremenski redoslijed.':
        'Diferencijalna kopija okuplja sve izmjene od pune kopije. U `~/B` još je početno stanje T0. Ovdje primijeni samo diferencijalnu kopiju iz T2. Rezultat pokusa A ostavi za usporedbu.')+
        '\n`sha256sum -c POPIS` uspoređuje sadržaj s pouzdanim sažecima. Putanje u popisu počinju s `izvor/` i računaju se od trenutačnog direktorija. Prije provjere uđi u direktorij povrata. Svaki `OK` znači da se sadržaj podudara.',
      example:keys.map(k=>'tar -tf ~/'+k+'.tar').concat('cat /srv/t2.sha256'),
      explain:incremental?'`-tf` ispisuje nazive bez raspakiravanja. Usporedi sadržaj arhiva s četiri retka referentnog popisa. Koje se dvije datoteke nisu mijenjale?':
        'Usporedi popis u jednoj arhivi s oba popisa iz A. Provjerit ćeš isti cilj T2 pomoću istog referentnog popisa.',
      tasks:[
        task(incremental?'U `~/A` redom raspakiraj `i1.tar` i `i2.tar`. Ne diraj `~/B`.':
          'U `~/B` raspakiraj `d2.tar` iz osobnog direktorija. Ne prepisuj `~/A`.',
          'Za svaku arhivu koristi `tar -xf ~/IME.tar -C ~/'+dir+'`.',
          keys.map(k=>'tar -xf ~/'+k+'.tar -C ~/'+dir),
          (s,r)=>ok(r,'tar')&&r.args[0].includes('x')&&extracted(s,dir,keys.at(-1))&&restored(s,dir,t2)&&
            (incremental?restored(s,'B',t0):restored(s,'A',t2))),
        task('Iz direktorija `~/'+dir+'` provjeri sve četiri datoteke prema `/srv/t2.sha256`.',
          'Upotrijebi `cd` pa `sha256sum -c`. Ako nedostaju datoteke, provjeri trenutačnu putanju naredbom `pwd`.',
          ['cd ~/'+dir,'sha256sum -c /srv/t2.sha256'],
          (s,r)=>tested(s,r,dir,'/srv/t2.sha256',t2)&&restored(s,dir,t2))
      ]
    };
  };
  A.workshops.push({
    id:'W6',subject:'SIS',ref:'Sigurnosne kopije',title:'Povrat dokumenata za izlet',view:'files',
    intro:'Razred priprema izlet. Vrati istu verziju četiriju dokumenata na dva načina, izradi kopije nakon nove izmjene i otkrij propust u povratu.',
    prerequisites:['OS12','SIS05','SIS07'],
    setup(s){
      A.put(s,home+'izvor');
      const set=data=>Object.entries(data).forEach(([name,value])=>A.put(s,home+name,value));
      // Pripremljene kopije izrađuje isti model tar kojim se koristi učenik.
      set(t2);
      for(const key of ['i1','i2','d2']){
        const result=A.run(s,'tar -cf '+key+'.tar '+Object.keys(archives[key]).join(' '));
        if(result.code)throw Error(result.out);
      }
      set(t0);
      A.put(s,'/srv/t2.sha256',manifest(t2),0o444,'root');
      A.put(s,'/srv/t3.sha256',manifest(t3),0o444,'root');
    },
    phases:[
      {
        title:'Priprema',minutes:15,
        theory:'T0 je početak. U `~/izvor` čeka početno stanje svih četiriju datoteka. U T1 mijenja se samo `plan.txt`, u T2 samo `karta.txt`. Pripremljene inkrementalne kopije i1 i i2 sadrže svaka samo izmjenu iz svojeg koraka. Diferencijalna kopija d2 sadrži obje izmjene od početka. Datoteke se ne brišu niti preimenuju.\nPuna kopija sadrži sve datoteke u trenutku izrade. `tar -cf IME.tar IZVOR` arhivira relativne putanje, a `tar -xf IME.tar -C MAPA` ih vraća u postojeći direktorij. `mkdir -p` priprema direktorije ako nedostaju. Ovdje koristimo školski model arhive bez kompresije. Kopije na istom virtualnom disku služe za vježbu povrata.',
        example:['ls ~/izvor','cat ~/izvor/plan.txt ~/izvor/karta.txt','ls ~'],
        explain:'Na početku izlet kreće u 8 sati stazom A. Arhive s oznakom i nose pojedinačne izmjene, a d2 objedinjuje izmjene do T2.',
        tasks:[
          task('Iz osobnog direktorija spremi početni direktorij `izvor` sa svim datotekama u `~/puna.tar`.',
            'Uđi u `~` pa navedi ime arhive i relativno ime direktorija.',['cd ~','tar -cf puna.tar izvor'],
            (s,r)=>made(s,r,'puna')),
          task('Izradi zasebne direktorije `~/A` i `~/B` pa u svaki raspakiraj punu kopiju. Zasad ostavi oba u stanju T0.',
            'Dva odredišta zahtijevaju dva raspakiravanja iste arhive.',
            ['mkdir -p ~/A ~/B','tar -xf ~/puna.tar -C ~/A','tar -xf ~/puna.tar -C ~/B'],
            (s,r)=>ok(r,'tar')&&r.args[0].includes('x')&&['A','B'].some(dir=>extracted(s,dir,'puna'))&&
              restored(s,'A',t0)&&restored(s,'B',t0))
        ]
      },
      restoreArm('A',true),restoreArm('B',false),
      {
        title:'Samostalna primjena',minutes:25,
        theory:'U T3 mijenja se samo `pravila.txt`. Počni od provjerenog stanja T2. `cp -r` kopira cijeli direktorij i njegov sadržaj, a `echo TEKST > DATOTEKA` zamjenjuje sadržaj jednim retkom. U modelu samostalno biraš izmijenjene datoteke. Iza imena arhive navedi jednu ili više relativnih putanja odvojenih razmakom. Inkrementalnu usporedi s T2, a diferencijalnu s T0. `kontakt.txt` ostaje nepromijenjen.',
        example:['cat ~/A/izvor/plan.txt ~/B/izvor/plan.txt','tar -tf ~/d2.tar','cat ~/A/izvor/pravila.txt'],
        explain:'Plan je isti u oba povrata. Za T3 zamijeni staro pravilo u zasebnoj radnoj kopiji. U arhivama zadrži iste putanje s početkom `izvor/`.',
        tasks:[
          task('Izradi `~/T3` i u njega kopiraj direktorij `~/A/izvor` sa svim dokumentima.',
            'Najprije stvori odredište pa kopiraj direktorij opcijom `-r`.',['mkdir -p ~/T3','cp -r ~/A/izvor ~/T3/'],
            (s,r)=>ok(r,'cp')&&names(s,r,home+'A/izvor')&&restored(s,'T3',t2)&&restored(s,'A',t2)),
          task('U `~/T3/izvor/pravila.txt` zamijeni stari sadržaj jednim retkom `Kaciga obvezna`. Zadrži završni prijelaz u novi redak.',
            'Upotrijebi preusmjeravanje s `>` ili spremi promjenu u `nano`.',
            ['cd ~/T3','echo "Kaciga obvezna" > izvor/pravila.txt'],
            (s,r)=>r.code===0&&(r.redirect===home+'T3/izvor/pravila.txt'||(r.saved===true&&r.path===home+'T3/izvor/pravila.txt'))&&restored(s,'T3',t3)),
          task('Iz `~/T3` izradi inkrementalnu kopiju `~/i3.tar`. Uvrsti samo izmjene od T2.',
            'Zadrži putanju `izvor/` pred nazivom izmijenjene datoteke.',
            ['cd ~/T3','tar -cf ~/i3.tar izvor/pravila.txt'],
            (s,r)=>s.cwd===home+'T3'&&made(s,r,'i3')),
          task('Iz `~/T3` izradi diferencijalnu kopiju `~/d3.tar`. Uvrsti sve izmjene od pune kopije.',
            'Sjeti se što se promijenilo u T1, T2 i T3. Navedi sve tri relativne putanje.',
            ['cd ~/T3','tar -cf ~/d3.tar izvor/plan.txt izvor/karta.txt izvor/pravila.txt'],
            (s,r)=>s.cwd===home+'T3'&&made(s,r,'d3'))
        ]
      },
      {
        title:'Dijagnostika',minutes:20,
        theory:'Pri povratu je preskočena jedna inkrementalna kopija. Ponovi taj propust u zasebnom direktoriju C. Oznaka `FAILED` za čitljivu datoteku znači da se njezin sadržaj razlikuje od referentnog. `FAILED open or read` znači da čitanje nije uspjelo. Otkrij u kojem se trenutku sporna datoteka mijenjala i kako možeš vratiti T3. Popis `/srv/t3.sha256` čuvaj kao neovisan dokaz.',
        example:['tar -tf ~/i2.tar','tar -tf ~/i3.tar','tar -tf ~/d3.tar'],
        explain:'Usporedi nazive datoteka u posljednje dvije inkrementalne kopije s nazivima u posljednjoj diferencijalnoj. Koja je razlika?',
        tasks:[
          task('Izradi `~/C`. Raspakiraj u njega redom `puna.tar`, `i2.tar` i `i3.tar`. Iz `~/C` provjeri `/srv/t3.sha256`. Očekuje se jedna starija verzija.',
            'Namjerno preskoči `i1.tar`. Prije provjere uđi u `~/C`.',
            ['mkdir -p ~/C','tar -xf ~/puna.tar -C ~/C','tar -xf ~/i2.tar -C ~/C','tar -xf ~/i3.tar -C ~/C',
              'cd ~/C','sha256sum -c /srv/t3.sha256'],
            (s,r)=>tested(s,r,'C','/srv/t3.sha256',t3,true)&&restored(s,'C',skipped)&&extracted(s,'C','i3')),
          task('Nadopuni punu kopiju u `~/C` svojom diferencijalnom kopijom T3 pa ponovi istu provjeru. Traži četiri oznake `OK`.',
            'Diferencijalna kopija T3 uključuje i izmjene iz preskočenog koraka.',
            ['tar -xf ~/d3.tar -C ~/C','cd ~/C','sha256sum -c /srv/t3.sha256'],
            (s,r)=>tested(s,r,'C','/srv/t3.sha256',t3)&&restored(s,'C',t3)&&extracted(s,'C','d3'))
        ]
      }
    ],
    predict:{
      q:'Oba povrata polaze od pune kopije T0. U A dodaješ i1 pa i2, a u B samo d2. Što očekuješ pri provjeri za T2?',
      options:['Samo A ima novi plan.','Samo B ima novu kartu.','Oba imaju iste četiri ispravne datoteke.'],
      answer:2,why:'Diferencijalna kopija d2 sadrži i novi plan i novu kartu. Inkrementalni niz vraća te izmjene iz dvije arhive. Pravila i kontakt dolaze iz pune kopije.'
    },
    finish:{
      q:'Nakon nedjeljne pune kopije svaki dan mijenjaš drugu datoteku. Nedostaje inkrementalna kopija od utorka. Kako ćeš vratiti sve dokumente u stanje od srijede?',
      options:['Pomoću pune kopije i samo posljednje inkrementalne kopije.','Pomoću pune kopije i diferencijalne kopije od srijede.','Samo pomoću diferencijalne kopije od srijede.'],
      answer:1,why:'Diferencijalna kopija od srijede sadrži sve izmjene od nedjelje, uključujući utorak. Puna kopija vraća i datoteke koje se nisu mijenjale.'
    },
    verify:[
      {label:'Oba povrata T2 u ~/A i ~/B te puna kopija T0 u ~/puna.tar',check:s=>inside(s,'puna')&&restored(s,'A',t2)&&restored(s,'B',t2)},
      {label:'Ispravne arhive ~/i3.tar i ~/d3.tar te oporavljene četiri datoteke T3 u ~/C',check:s=>inside(s,'i3')&&inside(s,'d3')&&restored(s,'C',t3)}
    ]
  });
})();
