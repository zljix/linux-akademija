(() => {
  'use strict';
  const A = globalThis.LA, c = A.commands;
  const fail = message => { throw new Error(message); };
  const requireRoot = user => { if (user !== 'root') fail('Za ovu je radnju potreban sudo.'); };
  const expect = (ok, syntax) => { if (!ok) fail('Podržani primjer: ' + syntax); };
  const lines = rows => rows.join('\n') + '\n';
  const ip = '192.168.56.20', gateway = '192.168.56.1';
  const uuid = 'bcbe16b7-95b2-42fe-8c43-65ce429e7134';
  const kernel = '6.8.0-48-generic';
  const proc = (pid, user, name, ram, ni=0) => ({pid,user,name,ram,ni});
  const procList = s => [
    ...s.processes, ...Object.entries(s.services).filter(([,v])=>v.active).map(([name,v],i)=>
      proc(v.pid || 190+i,'root',name === 'ssh' ? 'sshd' : name,16))
  ];
  A.processList = procList;
  A.init.push(s=>{
    s.services = {ssh:{active:false,enabled:false,pid:215},smbd:{active:false,enabled:false,pid:217},cron:{active:true,enabled:true,pid:200}};
    s.processes = [proc(1,'root','systemd',60),proc(412,'ucenik','bash',12),proc(421,'ucenik','render',1024),proc(425,'ucenik','indeks',128,5)];
    s.packages = ['bash','coreutils','nano','openssh-server','samba','acl','tar','util-linux','procps'];
    s.updated = false;
    s.disk = {table:null,part:false,fs:null,mount:null,saved:{}};
    const sysFile = (path, text,mode) => A.put(s,path,text,mode || (text===null ? 0o755 : 0o644),'root','root');
    sysFile('/etc/os-release','PRETTY_NAME="Ubuntu 24.04 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nID=ubuntu\n');
    sysFile('/etc/hostname','ubuntu\n');
    sysFile('/etc/fstab','# <file system> <mount point> <type> <options> <dump> <pass>\n/dev/sda1 / ext4 defaults 0 1\n');
    sysFile('/etc/samba',null);
    sysFile('/etc/samba/smb.conf','[razmjena]\n  path = /srv/razmjena\n  read only = yes\n  valid users = ucenik\n');
    sysFile('/srv/razmjena',null);
    sysFile('/srv/razmjena/info.txt','Sljedeći sastanak je u petak.\n');
  });
  c.hostname = ({args:a}) => {
    expect(!a.length || (a.length===1 && a[0]==='-I'),'hostname ili hostname -I');
    return (a.length ? ip : 'ubuntu')+'\n';
  };
  c.uname = ({args:a})=>{
    const f=a.length ? a.join('').replaceAll('-','') : 's';
    expect(a.every(x=>/^-[asnrm]+$/.test(x)),'uname -a ili uname -r');
    return Object.entries({s:'Linux',n:'ubuntu',r:kernel,m:'x86_64'}).filter(([k])=>f.includes(k)||f.includes('a')).map(([,v])=>v).join(' ')+'\n';
  };
  c.lscpu = ({args})=>{
    expect(!args.length,'lscpu');
    return lines(['Architecture:          x86_64','CPU(s):                4','Thread(s) per core:    2','Core(s) per socket:    2','Socket(s):             1','Model name:            Linux Akademija Virtual CPU']);
  };
  c.apt = c['apt-get'] = ({s,args,user})=>{
    const [op,...rest]=args.filter(x=>x!=='-y');
    if(op==='list' && rest.every(x=>x==='--installed')) {
      const pkgs=rest.length?s.packages:[...new Set([...s.packages,'htop'])];
      return lines(['Listing... Done',...pkgs.slice().sort().map(x=>x+'/noble 1.0 amd64'+(s.packages.includes(x)?' [installed]':''))]);
    }
    requireRoot(user);
    if(op==='update' && !rest.length){s.updated=true; return 'Hit:1 file:/lokalni-repozitorij noble InRelease\nReading package lists... Done\n';}
    expect(['install','remove','purge'].includes(op) && rest.length===1,'sudo apt install htop ili sudo apt remove htop');
    if(rest[0]!=='htop'){
      if(s.packages.includes(rest[0]) && op==='install') return rest[0]+' is already installed.\n';
      fail('Samo se paket htop može mijenjati u ovom modelu.');
    }
    if(op==='install'){
      if(s.packages.includes('htop')) return 'htop is already installed.\n';
      s.packages.push('htop'); return 'Unpacking htop ...\nSetting up htop ...\n';
    }
    if(!s.packages.includes('htop'))return 'Package htop is not installed.\n';
    s.packages=s.packages.filter(x=>x!=='htop');return 'Removing htop ...\n';
  };
  c.ps = ({s,args,user})=>{
    const a=args.slice();
    let pid, cols=['pid','user','ni','rss','comm'], all=false;
    while(a.length){
      const f=a.shift();
      if(['-e','-ef','-A','aux','-aux','ax'].includes(f)) all=true;
      else if(f==='-p' && /^\d+$/.test(a[0])) pid=Number(a.shift());
      else if(f==='-o'&&a.length) cols=a.shift().split(',').map(x=>x.toLowerCase());
      else fail('Podržano: ps -e ili ps -p 421 -o pid,ni,rss,comm');
    }
    const keys={pid:'pid',user:'user',ni:'ni',nice:'ni',rss:'rss',comm:'name',cmd:'name',command:'name'};
    if(!cols.every(k=>Object.hasOwn(keys,k)))fail('Stupci: pid,user,ni,rss,comm');
    const chosen=procList(s).filter(p=>pid!==undefined?p.pid===pid:all||p.user===user);
    return {out:lines([cols.join('\t').toUpperCase(),...chosen.map(p=>cols.map(k=>k==='rss'?p.ram*1024:p[keys[k]]).join('\t'))]),code:chosen.length?0:1};
  };
  c.htop=({s})=>{
    if(!s.packages.includes('htop'))fail('htop: command not found. Dostupan paket: htop.');
    return 'htop • snimka procesa, RSS u KiB\n'+c.ps({s,args:['-e']}).out;
  };
  const ownProcess = (s,user,pid)=>{
    const p=s.processes.find(p=>p.pid===Number(pid));
    if(!p) fail('Proces nije pronađen među korisničkim procesima.');
    if(user!=='root'&&user!==p.user)fail('Operation not permitted');
    if(![421,425].includes(p.pid))fail('Mijenjati možeš samo probne procese render i indeks.');
    return p;
  };
  c.renice=({s,user,args})=>{
    const a=args.filter(x=>x!=='-n'&&x!=='-p');
    expect(a.length===2 && /^-?\d+$/.test(a[0]) && +a[0]>=-20 && +a[0]<=19 && /^\d+$/.test(a[1]),'renice -n 10 -p 421');
    const p=ownProcess(s,user,a[1]),old=p.ni;
    if(+a[0]<old&&user!=='root')fail('Permission denied: smanjenje nice vrijednosti zahtijeva sudo.');
    p.ni=+a[0];return p.pid+' (process ID) old priority '+old+', new priority '+p.ni+'\n';
  };
  c.kill=({s,user,args})=>{
    const a=args.slice();
    if(['-TERM','-15','-SIGTERM'].includes(a[0]))a.shift();
    expect(a.length===1 && /^\d+$/.test(a[0]),'kill -TERM 421');
    const p=ownProcess(s,user,a[0]);
    s.processes=s.processes.filter(x=>x!==p);
    return '';
  };
  c.free=({s,args})=>{
    expect(args.length===0 || (args.length===1 && ['-m','-h','-k'].includes(args[0])),'free -m ili free -h');
    const used=procList(s).reduce((a,p)=>a+p.ram,256);
    const fmt=n=>args[0]==='-h'?(n>=1024?(n/1024).toFixed(1)+'Gi':n+'Mi'):args[0]==='-m'?n:n*1024;
    return '       total\tused\tfree\tshared\tbuff/cache\tavailable\nMem:   '+[4096,used,4096-used-512,0,512,4096-used].map(fmt).join('\t')+'\nSwap:  '+[2048,0,2048].map(fmt).join('\t')+'\n';
  };
  c.swapon=({args})=>{
    expect(args.length===1 && args[0]==='--show','swapon --show');
    return 'NAME      TYPE SIZE USED PRIO\n/swap.img file   2G   0B   -2\n';
  };
  c.systemctl=({s,user,args})=>{
    const a=args.filter(x=>x!=='--now' && x!=='--no-pager' && x!=='--type=service');
    if(a[0]==='list-units')return lines(Object.entries(s.services).filter(([,v])=>v.active).map(([n])=>n+'.service loaded active running'));
    const [op,unit]=a, name=(unit||'').replace(/\.service$/,'');
    expect(a.length===2,'systemctl status ssh');
    if(!Object.hasOwn(s.services,name))fail('Unit '+name+'.service could not be found.');
    const v=s.services[name],enabled=v.enabled?'enabled':'disabled',active=v.active?'active':'inactive';
    if(op==='status')return {out:lines([name+'.service','   Loaded: loaded ('+enabled+')','   Active: '+active+(v.active?' (running)':' (dead)')]),code:v.active?0:3};
    if(op==='is-enabled')return {out:enabled+'\n',code:v.enabled?0:1};
    if(op==='is-active')return {out:active+'\n',code:v.active?0:3};
    requireRoot(user);
    if(['start','restart','stop'].includes(op))v.active=op!=='stop';
    else if(['enable','disable'].includes(op)){v.enabled=op==='enable';if(args.includes('--now'))v.active=v.enabled;}
    else fail('Radnje: status, start, restart, stop, enable, disable, is-enabled, is-active');
    return '';
  };
  c.lsblk=({s,args})=>{
    expect(args.every(x=>['-f','--fs'].includes(x)),'lsblk ili lsblk -f');
    const d=s.disk;
    return lines(args.length?['NAME    FSTYPE UUID                                  MOUNTPOINTS','sda','└─sda1  ext4   45634434-d809-4081-a4c6-53aee8379800  /','sdb',...(d.part?['└─sdb1  '+(d.fs?'ext4   '+uuid+'  '+(d.mount||''):'')]:[])]:['NAME     SIZE TYPE MOUNTPOINTS','sda       32G disk','└─sda1    32G part /','sdb       10G disk',...(d.part?['└─sdb1    10G part '+(d.mount||'')]:[])]);
  };
  c.parted=({s,user,args})=>{
    const a=args.filter(x=>!['-s','--script'].includes(x)),d=s.disk;
    requireRoot(user);
    if(a[0]!=='/dev/sdb')fail('Dostupan je samo simulirani dodatni disk /dev/sdb.');
    if(a[1]==='print') return lines(['Disk /dev/sdb: 10 GiB','Partition Table: '+(d.table||'unknown'),...(d.part?['1  1MiB  10GiB  '+(d.fs||'')]:[])]);
    if(a.length===3&&a[1]==='mklabel'&&a[2]==='gpt'){
      if(d.table)fail('Tablica postoji. Simulator čuva postojeće particije.');
      d.table='gpt';return '';
    }
    expect(/^mkpart primary (ext4 )?1MiB 100%$/.test(a.slice(1).join(' ')),'sudo parted /dev/sdb mkpart primary ext4 1MiB 100%');
    if(!d.table)fail('Nedostaje particijska tablica.');
    if(d.part)fail('Na dodatnom disku nema slobodnog prostora.');
    d.part=true;return '';
  };
  c['mkfs.ext4']=({s,user,args})=>{
    requireRoot(user);
    expect(args.length===1&&args[0]==='/dev/sdb1','sudo mkfs.ext4 /dev/sdb1');
    if(!s.disk.part)fail('Ne postoji particija /dev/sdb1.');
    if(s.disk.fs)fail('Datotečni sustav već postoji. Ponovno formatiranje je isključeno.');
    s.disk.fs='ext4';return 'Creating filesystem with 4k blocks\nFilesystem UUID: '+uuid+'\n';
  };
  c.blkid=({s,args,user})=>{
    requireRoot(user);
    expect(!args.length||(args.length===1&&args[0]==='/dev/sdb1'),'sudo blkid /dev/sdb1');
    if(!s.disk.fs)fail('Na /dev/sdb1 nema datotečnog sustava.');
    return '/dev/sdb1: UUID="'+uuid+'" TYPE="ext4"\n';
  };
  c.df=({s,args})=>{
    expect(args.every(x=>['-h','-T','-hT','-Th'].includes(x) || !x.startsWith('-')),'df -hT');
    const h=args.some(x=>x.startsWith('-')&&x.includes('h')), t=args.some(x=>x.startsWith('-')&&x.includes('T'));
    const target=args.find(x=>!x.startsWith('-')), p=target&&A.path(s,target),m=s.disk.mount;
    if(p&&!s.fs[p])fail('No such file or directory');
    const extra=p&&m&&(p===m||p.startsWith(m+'/'));
    return lines(['Filesystem '+(t?'Type ':'')+(h?'Size  Used  Avail':'1K-blocks   Used      Available')+'  Use% Mounted on',
      ...(!extra?['/dev/sda1  '+(t?'ext4 ':'')+(h?' 32G   10G    22G':'33554432    10485760  23068672 ')+'   32% /']:[]),
      ...(m&&(!p||extra)?['/dev/sdb1  '+(t?'ext4 ':'')+(h?' 10G   16M    10G':'10485760    16384     10469376 ')+'    1% '+m]:[])]);
  };
  c.mount=({s,user,args})=>{
    const d=s.disk;
    if(!args.length) return '/dev/sda1 on / type ext4 (rw)\n'+(d.mount?'/dev/sdb1 on '+d.mount+' type ext4 (rw)\n':'');
    requireRoot(user);
    let [dev,path]=args;
    if(dev==='-a'&&args.length===1){
      const entries=A.read(s,'/etc/fstab',user).split('\n').map(l=>l.trim().split(/\s+/)).filter(v=>v[0]&&!v[0].startsWith('#')&&v[1]!=='/');
      if(!entries.length)return '';
      if(entries.length!==1||entries[0][2]!=='ext4')fail('Provjeri jedini dodatni zapis u /etc/fstab.');
      [dev,path]=entries[0];
      if(path&&d.mount===A.path(s,path)&&['/dev/sdb1','UUID='+uuid].includes(dev)){d.fromFstab=true;return '';}
    } else expect(args.length===2,'sudo mount /dev/sdb1 /mnt/podaci');
    if(!d.fs || !['/dev/sdb1','UUID='+uuid].includes(dev))fail('Provjeri uređaj i datotečni sustav.');
    if(d.mount)fail('Uređaj je već montiran na '+d.mount);
    const p=path&&A.path(s,path);
    if(!p||!p.startsWith('/mnt/')||s.fs[p]?.type!=='dir')fail('Izradi praznu točku montiranja unutar /mnt.');
    if(s.cwd===p||Object.keys(s.fs).some(k=>k.startsWith(p+'/')))fail('Za pokus treba slobodan, prazan direktorij.');
    d.mount=p; d.fromFstab=args[0]==='-a';
    d.original=s.fs[p];
    A.put(s,p,null,0o755,'root','root');
    for(const [rel,n] of Object.entries(d.saved))s.fs[p+rel]=n;
    d.saved={};return '';
  };
  c.umount=({s,user,args})=>{
    requireRoot(user);
    const d=s.disk,m=d.mount;
    if(!m||args.length!==1||!['/dev/sdb1',m].includes(A.path(s,args[0])))fail('Navedi montirani uređaj ili točku montiranja.');
    if(s.cwd===m||s.cwd.startsWith(m+'/'))fail('Target is busy. Najprije napusti montirani direktorij.');
    for(const p of Object.keys(s.fs))if(p===m||p.startsWith(m+'/')){d.saved[p.slice(m.length)]=s.fs[p];delete s.fs[p];}
    s.fs[m]=d.original;delete d.original;d.mount=null;return '';
  };
  // Only short, single, read-only commands are interpreted. No shell of the device is used.
  c.bash=({s,user,args})=>{
    const a=args.slice(),lint=a[0]==='-n';
    if(lint)a.shift();
    expect(a.length===1,'bash [-n] pregled.sh');
    const script=A.read(s,a[0],user).split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'));
    if(script.length>20)fail('Skripta smije imati do 20 naredbi.');
    const safe=/^(pwd|ls|cat|echo|whoami|id|hostname|uname|free|ps|lscpu|df|lsblk)(\s|$)/;
    if(script.some(l=>!safe.test(l)||/[|;&<>$`\\"'()]/.test(l)))fail('Skripte podržavaju samo jednostavne retke bez posebnih znakova: pwd, ls, cat, echo, whoami, id, hostname, uname, free, ps, lscpu, df, lsblk.');
    if(lint)return '';
    const copy=JSON.parse(JSON.stringify(s));copy.user=user;
    let out='',code=0;
    for(const l of script){
      const r=A.run(copy,l);
      out+=r.out;code=r.code;
      if(out.length>65536)fail('Predug izlaz skripte.');
    }
    return {out,code};
  };

  // Archives are a readable local data model, never a system tar stream.
  const signature='Linux Akademija • model tar 1\n';
  const safeName=name=>typeof name==='string' && name.length>0 && !name.startsWith('~') && !name.startsWith('-') && !/[\x00-\x1f]/.test(name) && name.split('/').every(k=>k!==''&&k!=='.'&&k!=='..');
  function decode(text){
    if(!text?.startsWith(signature))fail('Ovo nije tar arhiva simulatora.');
    const rows=JSON.parse(text.slice(signature.length));
    if(!Array.isArray(rows)||rows.length>128||!rows.length||rows.some(e=>!Array.isArray(e)||e.length!==2||!safeName(e[0])||!(e[1]===null||typeof e[1]==='string')))fail('Nevaljana arhiva simulatora.');
    return rows;
  }
  A.archiveContents=(s,path)=>{
    try{return decode(s.fs[A.path(s,path)]?.text);}catch{return [];}
  };
  c.tar=({s,args,user})=>{
    let [flags,file,...a]=args;
    expect(file && /^-?(c|t|x)v?f$/.test(flags),'tar -cf kopija.tar datoteka, tar -tf kopija.tar ili tar -xf kopija.tar -C povrat');
    const verbose=flags.includes('v');
    let rows=[];
    if(flags.includes('c')){
      if(!a.length)fail('Navedi barem jednu izvornu datoteku.');
      const paths=new Set();
      for(const src of a){
        const name=src.replace(/^\.\//,'').replace(/\/$/,'');
        if(!safeName(name))fail('Koristi relativan naziv izvora bez ..');
        const p=A.path(s,name);
        if(!s.fs[p])fail('Ne postoji '+name);
        for(const q of Object.keys(s.fs).filter(q=>q===p||q.startsWith(p+'/')).sort()){
          if(paths.has(q))continue;
          if(q===A.path(s,file))fail('Odredište postavi izvan izvora.');
          const dir=s.fs[q].type==='dir';
          if(!A.can(s,q,dir?5:4,user))fail('Pristup odbijen: '+q);
          rows.push([name+q.slice(p.length),dir?null:A.read(s,q,user)]);
          paths.add(q);
          if(rows.length>128)fail('Previše stavki u arhivi (najviše 128).');
        }
      }
      A.write(s,file,signature+JSON.stringify(rows),false,user);
    }else{
      rows=decode(A.read(s,file,user));
      if(flags.includes('x')){
        expect(!a.length||(a.length===2&&a[0]==='-C'),'tar -xf kopija.tar -C povrat');
        const dest=A.path(s,a[1]||'.');
        if(s.fs[dest]?.type!=='dir')fail('Prvo izradi odredišni direktorij.');
        s.extracted={archive:A.path(s,file),target:dest};
        for(const [name,text] of rows){
          const p=A.path(s,dest+'/'+name);
          if(!p.startsWith(dest==='/'?'/':dest+'/'))fail('Nevaljana putanja u arhivi.');
          const parts=name.split('/');
          if(text!==null)parts.pop();
          let q=dest;
          for(const part of parts){
            q=A.path(s,q+'/'+part);
            if(!s.fs[q])c.mkdir({s,args:[q],user,cmd:'mkdir'});
            if(s.fs[q].type!=='dir')fail('Ne postoji direktorij '+q);
          }
          if(text!==null)A.write(s,p,text,false,user);
        }
      } else expect(!a.length,'tar -tf kopija.tar');
    }
    return flags.includes('t')||verbose?lines(rows.map(([name,t])=>name+(t===null?'/':''))):'';
  };

  c.ip=({args})=>{
    if(['a','addr','address','addr show','address show'].includes(args.join(' ')))return lines(['1: lo: <LOOPBACK,UP>','    inet 127.0.0.1/8 scope host lo','2: enp0s3: <BROADCAST,MULTICAST,UP>','    inet '+ip+'/24 scope global enp0s3']);
    if(['r','route','route show'].includes(args.join(' ')))return lines(['default via '+gateway+' dev enp0s3','192.168.56.0/24 dev enp0s3 proto kernel scope link src '+ip]);
    fail('Podržano: ip addr i ip route');
  };
  c.ping=({args})=>{
    const a=args.slice(),count=a[0]==='-c'?Number(a.splice(0,2)[1]):1;
    expect(a.length===1&&Number.isInteger(count)&&count>=1&&count<=5,'ping -c 2 localhost (do 5 zahtjeva)');
    const addr=['localhost','127.0.0.1'].includes(a[0])?'127.0.0.1':a[0];
    if(![ip,gateway,'127.0.0.1'].includes(addr))fail('Simulirani ciljevi: localhost, adresa računala i zadani pristupnik.');
    return lines(['PING '+a[0]+' ('+addr+')',...Array.from({length:count},(_,i)=>'64 bytes from '+addr+': icmp_seq='+(i+1)+' ttl=64 time=0.1 ms'),count+' packets transmitted, '+count+' received, 0% packet loss']);
  };
  c.ssh=({s,user,args})=>{
    const [target,cmd]=args;
    expect(args.length===2 && ['ucenik@localhost','ucenik@127.0.0.1','ucenik@ubuntu'].includes(target)&&['hostname','whoami','pwd'].includes(cmd),'ssh ucenik@localhost hostname');
    if(!s.services.ssh.active)return {out:'ssh: connect to host localhost port 22: Connection refused\n',code:255};
    if(user!=='ucenik')fail('U modelu je pripremljena samo sesija korisnika ucenik.');
    return ({hostname:'ubuntu',whoami:'ucenik',pwd:'/home/ucenik'})[cmd]+'\n';
  };
  c.smbclient=({s,user,args})=>{
    const a=args.slice(),pos=a.indexOf('-U');
    const account=pos>=0?a.splice(pos,2)[1]:user;
    if(!s.services.smbd.active)fail('Connection to localhost failed (NT_STATUS_CONNECTION_REFUSED)');
    if(account!=='ucenik'||user!=='ucenik')fail('NT_STATUS_LOGON_FAILURE');
    if(a.join(' ')==='-L localhost')return 'Sharename    Type\nrazmjena     Disk\n';
    expect(a[0]==='//localhost/razmjena'&&a[1]==='-c'&&a.length===3,'smbclient //localhost/razmjena -U ucenik -c ls');
    const dir='/srv/razmjena';
    if(!A.can(s,dir,5,user))fail('NT_STATUS_ACCESS_DENIED');
    if(a[2]==='ls')return Object.keys(s.fs).filter(k=>A.parent(k)===dir).map(k=>A.base(k)+'\n').join('');
    if(a[2]==='get info.txt'){A.write(s,'info.txt',A.read(s,dir+'/info.txt',user),false,user);s.smbDownload=A.path(s,'info.txt');return 'getting file info.txt\n';}
    fail('Podržane radnje: ls i "get info.txt".');
  };
})();
