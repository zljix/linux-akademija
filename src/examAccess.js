/* SIS1 · Primopredaja pristupa školskim evidencijama. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(skill,review,goal,solution,check)=>({skill,review,goal,solution,check});
  const variants={
    A:{
      title:'Smjena u školskom stakleniku',
      context:'Završava berba. Nova smjena vodi raspored zalijevanja, a zadruga treba uvid u količinu povrća.',
      root:'/srv/staklenik',team:'vrtlari',departing:'ana',keeper:'marko',future:'dora',
      shared:'zalijevanje.txt',sharedText:'Ponedjeljak, gredice 1 i 2\n',sharedWrite:true,
      guest:'berba.txt',guestText:'Rajčice 8 kg\nPaprike 4 kg\n',guestWrite:false,
      dual:'sadnice.txt',dualText:'Presađivanje bosiljka u petak\n',editor:'marko',reader:'iva',
      personal:'sjeme.txt',personalText:'Provjeriti rok na pakiranju salate.\n',log:'Sjetva',entry:'grah.txt',
      questions:[
        {q:'Lana više nije članica grupe koja čita raspored. Vlasnik je drugi korisnik. Lana još ima imenovani ACL zapis `user:lana:r--`, uz masku `r--`. Može proći kroz sve mape na putanji. Što vrijedi za čitanje?',
          options:['Više ne može čitati jer je uklonjena iz grupe.','Još može čitati preko osobnog ACL zapisa.','Može čitati samo ako i ostali imaju pravo čitanja.'],
          answer:1,why:'Imenovani zapis daje Lani čitanje neovisno o članstvu u grupi, a maska to pravo dopušta.',review:'SIS04'},
        {q:'Na drugom računalu nova obična datoteka polazi od `666`. Uz `umask 027` i bez zadanog ACL-a, koja prava dobiva?',
          options:['`640`','`750`','`660`'],answer:0,
          why:'Maska grupi uklanja pisanje, a ostalima sva prava. Početna datoteka nema pravo izvođenja.',review:'SIS08'}
      ],
      reflect:'Kako možeš na primjeru berbe dokazati da račun `iva` smije čitati, ali ne smije mijenjati podatke i da je račun `ana` izgubio pristup? Navedi provjere i očekivane rezultate.'
    },
    B:{
      title:'Smjena u školskoj radionici',
      context:'Stiže novi raspored popravaka. Tim treba pregled rasporeda, a osoba zadužena za opremu mora ažurirati nalaze pregleda.',
      root:'/srv/radionica',team:'majstori',departing:'marko',keeper:'ana',future:'vid',
      shared:'popravci.txt',sharedText:'Četvrtak, zamjena kotača na kolicima\n',sharedWrite:false,
      guest:'pregled.txt',guestText:'Kolica 3, pregled okvira završen\n',guestWrite:true,
      dual:'motori.txt',dualText:'Model B, mjerenje u srijedu\n',editor:'iva',reader:'ana',
      personal:'alat.txt',personalText:'Preuzeti dva ključa iz spremišta.\n',log:'Pregledi',entry:'stol.txt',
      questions:[
        {q:'Tin je član grupe koja na datoteci ima `rw-`. Za njega postoji imenovani zapis `user:tin:r--`, maska je `rw-`, a vlasnik je netko drugi. Može proći kroz sve mape na putanji. Što Tin smije?',
          options:['Čitati i pisati zbog članstva u grupi.','Samo pisati jer je čitanje izdvojeno u ACL zapis.','Samo čitati prema svojem imenovanom zapisu.'],
          answer:2,why:'Imenovani korisnički zapis ima prednost pred grupom. Maska može ograničiti taj zapis, ali mu ne dodaje pisanje.',review:'SIS04'},
        {q:'Na drugom računalu nova mapa polazi od `777`. Uz `umask 007` i bez zadanog ACL-a, koja prava dobiva?',
          options:['`660`','`770`','`700`'],answer:1,
          why:'Maska uklanja sva prava ostalima. Vlasniku i grupi ostaju čitanje, pisanje i prolazak.',review:'SIS08'}
      ],
      reflect:'Kako možeš na primjeru nalaza pregleda dokazati da račun `iva` smije čitati i pisati, a račun `marko` više nema pristup? Navedi provjere i očekivane rezultate.'
    }
  };

  // Prava na rasporedu boduju se neovisno o pravima na nadređenoj mapi.
  function plain(s,path,type,mode,owner,group,text='') {
    const n=s.fs[path];
    return n?.type===type && n.mode===mode && n.owner===owner && n.group===group &&
      n.text===text && !Object.keys(n.acl).length && A.perm(s,path,owner)===(mode>>6);
  }
  function delegated(s,path,text,rights) {
    const n=s.fs[path], names=Object.keys(rights), mask=Object.values(rights).reduce((a,b)=>a|b);
    return n?.type==='file' && n.text===text && n.owner==='ucenik' && n.group==='ucenik' &&
      n.mode===(0o600 | mask<<3) && n.acl['g:']===0 && n.acl['m:']===mask &&
      Object.keys(n.acl).length===names.length+2 &&
      names.every(name=>n.acl['u:'+name]===rights[name] && A.can(s,path,rights[name],name));
  }

  for (const v of ['A','B']) {
    const data=variants[v];
    const {root,team,departing,keeper,future,editor,reader}=data;
    const home='/home/'+future, dir=root+'/smjena', shared=dir+'/'+data.shared;
    const guest=root+'/'+data.guest, dual=root+'/'+data.dual, personal=root+'/'+data.personal;
    const log='/home/ucenik/'+data.log, entry=log+'/'+data.entry;
    const sharedMode=data.sharedWrite ? 0o660 : 0o640, guestMode=data.guestWrite ? 'rw-' : 'r--';
    A.assessments.push({
      id:'SIS1'+v, set:'SIS1', variant:v, subject:'SIS', title:data.title, view:'files',
      intro:data.context+' Radi kao `ucenik`. Sačuvaj sadržaj i vlasništvo zatečenih datoteka osim izričito zadanih promjena. Prošireni ACL koristi samo na dvjema evidencijama koje već imaju ACL.',
      setup(s) {
        A.run(s,'sudo groupadd '+team);
        for (const name of [departing,keeper]) A.run(s,'sudo usermod -aG '+team+' '+name);
        A.put(s,root,null,0o755,'root');
        A.put(s,dir);
        A.put(s,shared,data.sharedText,0o666);
        A.put(s,guest,data.guestText,0o600);
        A.put(s,dual,data.dualText,0o600);
        A.put(s,personal,data.personalText,0o644,'root');
        A.run(s,'setfacl -m u:'+departing+':rw- '+guest);
        A.run(s,'setfacl -m u:'+editor+':rw-,u:'+reader+':r--,m::r-- '+dual);
      },
      tasks:[
        task('Članstvo u grupama','SIS09',
          `Ukloni račun \`${departing}\` iz grupe \`${team}\`. Jedini član neka ostane \`${keeper}\`. Oba računa moraju zadržati svoje primarne grupe i članstvo u \`projekt\`, bez novih članstava.`,
          ['sudo usermod -G projekt '+departing],
          s=>s.groups.includes(team) && Object.values(s.users).filter(u=>u.groups.includes(team)).length===1 &&
            [departing,keeper].every(name=>{
              const groups=s.users[name]?.groups;
              return groups?.[0]===name && groups.includes('projekt') &&
                (name===keeper ? groups.length===3 && groups.includes(team) : groups.length===2);
            })),
        task('Privatni korisnički račun','OS08',
          `Za iduću smjenu otvori račun \`${future}\` s ljuskom \`/bin/bash\` i samo istoimenom primarnom grupom. Mapa \`${home}\` neka pripada tom računu i grupi, sa svim pravima samo za vlasnika.`,
          ['sudo useradd -m '+future,'sudo chmod 700 '+home],
          s=>s.users[future]?.home===home && s.users[future].shell==='/bin/bash' &&
            s.users[future].groups.length===1 && s.users[future].groups[0]===future &&
            plain(s,home,'dir',0o700,future,future)),
        task('Pristup mapi','SIS03',
          `Na mapi \`${dir}\` ostavi sva prava vlasniku \`ucenik\`. Za vlasničku grupu postavi \`${team}\` i omogući joj samo popisivanje i prolazak. Ostalima uskrati sva prava.`,
          ['sudo chgrp '+team+' '+dir,'chmod 750 '+dir],
          s=>plain(s,dir,'dir',0o750,'ucenik',team)),
        task('Najmanje ovlasti za datoteku','SIS02',
          `Na \`${shared}\` vlasniku \`ucenik\` ostavi čitanje i pisanje. Kao grupu postavi \`${team}\` i omogući joj ${data.sharedWrite?'čitanje i pisanje':'samo čitanje'}. Bez izvođenja i bez prava za ostale.`,
          ['sudo chgrp '+team+' '+shared,'chmod '+sharedMode.toString(8)+' '+shared],
          s=>plain(s,shared,'file',sharedMode,'ucenik',team,data.sharedText)),
        task('Prijenos ACL iznimke','SIS04',
          `Na \`${guest}\` ukloni iznimku za \`${departing}\`. Jedina iznimka neka bude račun \`iva\` s pravima \`${guestMode}\` i jednakom ACL maskom. Vlasniku ostavi čitanje i pisanje, grupi i ostalima ništa.`,
          ['setfacl -x u:'+departing+' '+guest,'setfacl -m u:iva:'+guestMode+' '+guest],
          s=>delegated(s,guest,data.guestText,{iva:data.guestWrite?6:4})),
        task('Učinkovita ACL prava','OS10',
          `Na \`${dual}\` popravi samo ACL masku tako da \`${editor}\` može čitati i pisati, a \`${reader}\` samo čitati. Maska mora dopustiti upravo čitanje i pisanje. Sačuvaj sve druge zapise.`,
          ['setfacl -m m::rw- '+dual],
          s=>delegated(s,dual,data.dualText,{[editor]:6,[reader]:4})),
        task('Predaja vlasništva','OS09',
          `Predaj \`${personal}\` računu \`${keeper}\` i istoimenoj grupi. Samo vlasnik smije čitati i pisati. Nitko ne treba pravo izvođenja.`,
          ['sudo chown '+keeper+':'+keeper+' '+personal,'sudo chmod 600 '+personal],
          s=>plain(s,personal,'file',0o600,keeper,keeper,data.personalText)),
        task('Privatne početne dozvole','SIS08',
          `U sadašnjoj ljusci ostavi \`umask\` koji uklanja sva prava grupi i ostalima, a vlasniku ništa. Za račun i grupu \`ucenik\` izradi mapu \`${log}\` s pravima \`700\` i u njoj praznu datoteku \`${data.entry}\` s pravima \`600\`.`,
          ['umask 077','mkdir '+log,'touch '+entry],
          s=>s.umask===0o077 && plain(s,log,'dir',0o700,'ucenik','ucenik') &&
            plain(s,entry,'file',0o600,'ucenik','ucenik'))
      ],
      questions:data.questions, reflect:data.reflect
    });
  }
})();
