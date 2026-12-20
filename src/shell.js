// Linux Akademija · in-memory teaching shell. No host files, processes or evaluation.
(() => {
  'use strict';
  const A = globalThis.LA = { lessons: [], init: [], commands: Object.create(null) };
  const C = A.commands;
  const encoder = new TextEncoder();
  const size = text => encoder.encode(text).length;
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const parent = p => p.slice(0, p.lastIndexOf('/')) || '/';
  const base = p => p.slice(p.lastIndexOf('/') + 1) || '/';
  const join = (p, name) => p === '/' ? '/' + name : p + '/' + name;
  const under = (p, ancestor) => p === ancestor || p.startsWith(ancestor === '/' ? '/' : ancestor + '/');
  function fail(message, code = 1) { throw Object.assign(new Error(message), { code }); }
  function limit(what) { fail('Prekoračen je kapacitet simulatora (' + what + ').'); }
  const deny = p => fail(p + ': Permission denied (pristup odbijen)');
  const missing = p => fail(p + ': No such file or directory (putanja ne postoji)');
  const notDir = p => fail(p + ': Not a directory (nije direktorij)');
  const isDir = p => fail(p + ': Is a directory (to je direktorij)');
  const usage = what => fail('Uporaba: ' + what, 2);
  function path(s, raw) {
    if (typeof raw !== 'string' || raw === '') fail('Nedostaje putanja.');
    if (/[\x00-\x1f\x7f]/.test(raw)) fail('U putanji nije dopušten kontrolni znak.');
    if (raw === '~' || raw.startsWith('~/')) raw = s.users[s.user].home + raw.slice(1);
    const parts = raw.startsWith('/') ? [] : s.cwd.split('/').filter(Boolean);
    for (const part of raw.split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') parts.pop();
      else {
        if (part.length > 255) limit('duljina naziva');
        parts.push(part);
      }
    }
    const p = '/' + parts.join('/');
    if (parts.length > 48 || p.length > 1024) limit('dubina ili duljina putanje');
    return p;
  }
  function put(s, p, text = null, mode, owner = 'ucenik', group = owner) {
    p = path(s, p);
    const dir = text === null;
    if (!has(s.fs, p) && Object.keys(s.fs).length >= 512) limit('512 stavki');
    if (!dir && size(text) > 65536) limit('64 KiB po datoteci');
    return s.fs[p] = { type: dir ? 'dir' : 'file', text: dir ? '' : String(text),
      mode: mode ?? (dir ? 0o755 : 0o644), owner, group, acl: {} };
  }
  function create() {
    const s = {
      user: 'ucenik', cwd: '/home/ucenik', fs: {}, users: {}, status: 0,
      groups: ['ucenik','sudo','root','ana','marko','iva','projekt'], umask: 0o022
    };
    for (const p of ['/', '/home','/etc','/var','/var/log','/tmp','/srv','/usr','/mnt','/opt'])
      put(s, p, null, p === '/tmp' ? 0o1777 : 0o755, 'root');
    for (const [name, uid, ...extra] of [['root',0],['ucenik',1000,'sudo'],['ana',1001,'projekt'],['marko',1002,'projekt'],['iva',1003]]) {
      const home = name === 'root' ? '/root' : '/home/' + name;
      s.users[name] = { groups: [name, ...extra], home, uid };
      put(s, home, null, name === 'root' ? 0o700 : 0o750, name);
    }
    put(s, '/home/ucenik/Dokumenti');
    put(s, '/home/ucenik/Preuzimanja');
    put(s, '/home/ucenik/pozdrav.txt', 'Dobro došli u Linux Akademiju!\n');
    A.init.forEach(fn => fn(s));
    return s;
  }
  const triplet = bits => (bits&4?'r':'-') + (bits&2?'w':'-') + (bits&1?'x':'-');
  function mode(n) {
    const m = n.mode;
    const a = (triplet(m>>6) + triplet(m>>3) + triplet(m)).split('');
    if (m & 0o4000) a[2] = m&64 ? 's' : 'S';
    if (m & 0o2000) a[5] = m&8 ? 's' : 'S';
    if (m & 0o1000) a[8] = m&1 ? 't' : 'T';
    return (n.type === 'dir' ? 'd' : '-') + a.join('');
  }
  // access.js supplies POSIX ACL evaluation. Every ancestor must be searchable.
  function requirePath(s, p, bits, user) {
    if (!has(s.users, user)) deny(user);
    let a='/';
    for (const name of p.split('/').slice(1)) {
      if (!name) continue;
      if (!s.fs[a]) missing(p);
      if (s.fs[a].type !== 'dir') notDir(a);
      if (!(A.perm(s, a, user) & 1)) deny(p);
      a = join(a,name);
    }
    if (!s.fs[p]) missing(p);
    if ((A.perm(s,p,user) & bits) !== bits) deny(p);
    return s.fs[p];
  }
  function can(s, p, bits, user = s.user) {
    try { requirePath(s, path(s,p), bits, user); return true; }
    catch { return false; }
  }
  function read(s, p, user = s.user) {
    const requireDirectory = p.endsWith('/');
    p = path(s,p);
    const n = requirePath(s,p,4,user);
    if (n.type === 'dir') isDir(p);
    if (requireDirectory) notDir(p);
    return n.text;
  }
  function make(s, p, user, text, requested) {
    const dir = text === null;
    const d = requirePath(s,parent(p),3,user);
    if (d.type !== 'dir') notDir(parent(p));
    if (s.fs[p]) fail(p + ': File exists (već postoji)');
    const gid = Boolean(d.mode & 0o2000);
    const group = gid ? d.group : s.users[user].groups[0];
    const m = (requested ?? ((dir ? 0o777 : 0o666) & ~s.umask)) | (gid && dir ? 0o2000 : 0);
    return put(s,p,text,m,user,group);
  }
  function write(s, p, text, append = false, user = s.user) {
    if (p.endsWith('/') && p !== '/') isDir(p);
    p = path(s,p);
    const n = s.fs[p] && requirePath(s,p,2,user);
    if (n?.type === 'dir') isDir(p);
    text = (append && n ? n.text : '') + String(text);
    if (size(text) > 65536) limit('64 KiB po datoteci');
    if (Object.values(s.fs).reduce((sum,item)=>sum+(item===n?0:size(item.text)),size(text))>512000)
      limit('500 KiB podataka');
    if (!n) return make(s,p,user,text);
    n.text = text;
    return n;
  }
  function children(s,p) {
    return Object.keys(s.fs).filter(x => x !== '/' && parent(x) === p).sort();
  }
  Object.assign(A,{ has, size, base, parent, path, put, create, mode, can, read, write });

  // One simple pipeline per line. Quotes and backslashes protect shell metacharacters.
  function parse(s, line, scope) {
    const words = [];
    let expanded = 0;
    let word = '', started = false, quote = '', glob = false;
    function flush() {
      if (started) words.push({ word, glob });
      word = ''; started = glob = false;
    }
    for (let i=0; i<line.length; i++) {
      const c = line[i];
      if (!quote && /\s/.test(c)) { flush(); continue; }
      if (!quote && c === '#' && !started) break;
      if (!quote && '|<>'.includes(c)) {
        flush();
        if (c === '>' && line[i+1] === '>') { words.push({op:'>>'}); i++; }
        else words.push({op:c});
        continue;
      }
      if (!quote && ';&()'.includes(c)) fail('Unesi po jednu naredbu ili cjevovod u retku.',2);
      if (quote !== "'" && (c === '`' || (c === '$' && line[i+1] === '(')))
        fail('Ugniježđene naredbe nisu podržane.',2);
      if (!started && c === '~' && !quote && (!line[i+1] || /[\s/|<>]/.test(line[i+1]))) {
        word = s.users[s.user].home; started = true; continue;
      }
      started = true;
      if (quote === c) { quote = ''; continue; }
      if (!quote && (c === '"' || c === "'")) { quote = c; continue; }
      if (quote !== "'" && c === '\\') {
        if (i+1 === line.length) fail('Nedovršen obrnuti znak kose crte.',2);
        if (quote && !'\\$"`'.includes(line[i+1])) word += c;
        else word += line[++i];
        continue;
      }
      if (quote !== "'" && c === '$') {
        const match = line.slice(i+1).match(scope
          ? /^(?:\{([A-Za-z_]\w*|[?#0-9])\}|([A-Za-z_]\w*|[?#0-9]))/
          : /^(?:\{([A-Za-z_]\w*|\?)\}|([A-Za-z_]\w*|\?))/);
        if (match) {
          const key = match[1] || match[2];
          const env = { HOME:s.users[s.user].home, USER:s.user, PWD:s.cwd, '?':s.status, SHELL:'/bin/bash' };
          if (!scope && !has(env,key)) fail('Nepodržana varijabla $' + key,2);
          const value = scope?.lint ? 'ARG' : has(env,key) ? String(env[key]) : scope.vars[key] ?? '';
          expanded += value.length;
          if (scope && expanded > 16384) limit('16 KiB zamjena u retku skripte');
          word += value; i += match[0].length; continue;
        }
        if (scope && line[i+1]==='{') fail('Provjeri naziv varijable i zatvori vitičastu zagradu.',2);
        if (scope && /[@*$!-]/.test(line[i+1])) fail('U ovom modelu navedi argumente zasebno kao "$1", "$2" do "$9".',2);
      }
      if (!quote && (c === '*' || c === '?')) glob = true;
      word += c;
    }
    if (quote) fail('Zatvori navodnike.',2);
    flush();
    if (!words.length) return [];
    if (words.length > 128) limit('128 argumenata');
    const stages = [{argv:[]}];
    let stage = stages[0];
    for (let i=0; i<words.length; i++) {
      const token = words[i];
      if (token.op === '|') {
        if (!stage.argv.length || stage.to) fail('Provjeri sintaksu cjevovoda.',2);
        stages.push(stage = {argv:[]});
      } else if (token.op) {
        const field = token.op === '<' ? 'from' : 'to';
        const target = words[++i];
        if (!target || target.op || !target.word || stage[field] || (field==='from' && stages.length>1))
          fail('Provjeri preusmjeravanje i putanju datoteke.',2);
        stage[field] = target.word;
        if (field==='to') stage.append = token.op === '>>';
      } else {
        const args = token.glob && !scope?.lint && !scope?.assignment ? expand(s,token.word) : [token.word];
        stage.argv.push(...args);
        if (stage.argv.length>128) limit('128 argumenata');
      }
    }
    if (!stage.argv.length) fail('Nedostaje naredba.',2);
    if (stages.length > 12) limit('12 naredbi u cjevovodu');
    return stages;
  }

  // Bounded wildcard matching. No user-defined regular expression is evaluated.
  function matches(name, pattern) {
    let i=0, j=0, star=-1, next=0;
    while (i<name.length) {
      if (pattern[j]==='*') { star=j++; next=i; }
      else if (pattern[j]==='?' || pattern[j]===name[i]) { i++; j++; }
      else if (star>=0) { i=++next; j=star+1; }
      else return false;
    }
    while (pattern[j]==='*') j++;
    return j===pattern.length;
  }
  function expand(s, raw) {
    const prefix = raw.slice(0,raw.lastIndexOf('/')+1);
    const pattern = raw.slice(prefix.length);
    const p = path(s,prefix || '.');
    if (!can(s,p,5)) return [raw];
    const found = children(s,p).map(base).filter(x => (!x.startsWith('.') || pattern.startsWith('.')) && matches(x,pattern));
    return found.length ? found.map(x=>prefix+x) : [raw];
  }

  A.parseScriptLine = parse;

  function run(s, line, scope, flow) {
    line = String(line);
    let cmd='', args=[], user=s.user, backup, result={out:'',code:0};
    const pipeline=[];
    try {
      if (line.length>2048) limit('2048 znakova u naredbi');
      if (/[\x00-\x08\x0a-\x1f\x7f]/.test(line)) fail('Unesi samo jedan redak.',2);
      const stages = parse(s,line,scope);
      // A script always runs within its caller's transaction.
      if (scope) scope.check(stages);
      else backup=JSON.stringify(s);
      let input = '';
      for (const stage of stages) {
        const caller=s.user;
        [cmd,...args]=stage.argv;
        user=caller;
        if (cmd==='sudo') {
          if (caller!=='root' && !s.users[caller].groups.includes('sudo')) deny('sudo: '+caller);
          user='root';
          if (args[0]==='-u') { args.shift(); user=args.shift(); }
          if (!user || !has(s.users,user)) fail('sudo: korisnik ne postoji');
          if (args[0]==='--') args.shift();
          cmd=args.shift() || '';
          if (!cmd || cmd==='sudo') usage('sudo [-u korisnik] naredba [argumenti]');
          if (['cd','exit','umask'].includes(cmd)) fail('sudo: '+cmd+' je ugrađena naredba ljuske.');
        }
        const action=has(C,cmd) ? C[cmd] : cmd.includes('/') ? A.runFile : null;
        if (!action) fail((cmd || 'bash')+': command not found (upiši help za popis naredbi)',127);
        if (stages.length>1 && ['cd','su','exit','nano','clear'].includes(cmd))
          fail('Naredbu '+cmd+' izvedi izvan cjevovoda.');
        if (stage.from) input=read(s,stage.from,caller);
        if (stage.to && cmd==='nano') fail('Pokreni nano bez preusmjeravanja.');
        // Bash prepares redirection as the calling user before sudo changes identity.
        const redirectedPath=stage.to && path(s,stage.to);
        const redirected=stage.to && write(s,stage.to,'',stage.append,caller);
        const rv=action({s,cmd,args:args.slice(),user,input,line,redirect:stage.to});
        result=typeof rv==='string' ? {out:rv,code:0} : {out:'',code:0,...rv};
        if (typeof result.out!=='string') fail('Neispravan izlaz naredbe.');
        if (result.out.length>131072) limit('veličina ispisa');
        // Optional transient teaching view. Observe the actual stage once,
        // before any redirect consumes the output. Scripts remain opaque.
        if(flow&&(stages.length>1||stage.from||stage.to)){
          const cut=t=>t.length>520?t.slice(0,520)+'…':t;
          flow.push({cmd,command:cut([cmd,...args.map(v=>/\s/.test(v)?JSON.stringify(v):v)].join(' ')),
            code:result.code,user,from:stage.from,to:redirectedPath,append:stage.append,
            text:cut(result.out),bytes:size(result.out)});
        }
        pipeline.push({cmd,args,user,code:result.code});
        if (redirected) {
          // Keep the opened destination when a built-in changes the current directory or mode.
          if (size(redirected.text+result.out)>65536) limit('64 KiB po datoteci');
          redirected.text+=result.out;
          result.out='';
          result.redirect=redirectedPath;
        }
        input=result.out;
      }
      if (Object.keys(s.fs).length>512 || Object.values(s.fs).reduce((sum,n)=>sum+size(n.text),0)>512000)
        limit('512 stavki ili 500 KiB podataka');
    } catch (e) {
      if (scope) throw e;
      // Atomic recovery is intentional: a failed simulator command never erases a student's work.
      if (backup) {
        for (const key of Object.keys(s)) delete s[key];
        Object.assign(s,JSON.parse(backup));
      }
      const code=Number.isInteger(e.code) ? e.code : 1;
      result={out:(e.message || 'Pogreška pri obradi naredbe.')+'\n', code};
      if(flow){
        flow.push({cmd,command:cmd||'Obrada retka',code,user,error:true,text:result.out.slice(0,520)});
      }
      pipeline.push({cmd,args,user,code});
    }
    s.status=result.code;
    return {...result,line,cmd,args,user,pipeline};
  }
  A.run=run;

  function flags(args, allowed = '') {
    let stop = false;
    const opt = {}, files = [];
    for (const arg of args) {
      if (!stop && arg === '--') stop = true;
      else if (!stop && arg.startsWith('-') && arg !== '-') {
        for (const c of arg.slice(1)) {
          if (!allowed.includes(c)) fail('Nepodržana opcija -' + c, 2);
          opt[c] = true;
        }
      } else files.push(arg);
    }
    return { opt, files };
  }
  function lines(rows) { return rows.length ? rows.join('\n') + '\n' : ''; }
  function rows(text) { return text ? text.replace(/\n$/,'').split('\n') : []; }
  function bounded(text) {
    if (text.length > 131072) limit('veličina ispisa');
    return text;
  }
  C.help = () => 'Naredbe simulatora\n' + Object.keys(C).sort().join('  ') +
    '\n\nUpiši jednu naredbu ili cjevovod, npr. ls -l | grep txt\n' +
    'Čitanje: cat pozdrav.txt    Pisanje: echo Bok > biljeska.txt\n' +
    'Dopuna: echo Opet >> biljeska.txt    Sadržaj mape: ls -la\n' +
    'grep traži doslovni tekst. Upiši jednu naredbu ili cjevovod po retku.\n' +
    'Podržan je odabir opcija iz lekcija. Nema pristupa stvarnom računalu.\n';
  C.clear = () => ({clear:true});
  C.sudo = () => usage('sudo [-u korisnik] naredba [argumenti]');
  C.pwd = ({s,args}) => {
    if (args.length) usage('pwd');
    return s.cwd+'\n';
  };
  C.cd = ({s,args,user}) => {
    if (args.length>1) usage('cd [direktorij]');
    const dest = args[0]==='-' ? s.oldpwd : args[0] ?? s.users[user].home;
    if (!dest) fail('Prethodni direktorij nije zabilježen.');
    const p = path(s,dest);
    if (requirePath(s,p,1,user).type!=='dir') notDir(p);
    s.oldpwd = s.cwd;
    s.cwd = p;
    return args[0]==='-' ? p+'\n' : '';
  };
  C.ls = ({s,args,user}) => {
    const {opt,files} = flags(args,'lAad1h');
    if (!files.length) files.push('.');
    function detail(p,label) {
      if (!opt.l) return label;
      const n = requirePath(s,p,0,user);
      const mark = Object.keys(n.acl || {}).length ? '+' : '';
      const bytes=n.type==='dir'?4096:size(n.text);
      const displaySize=opt.h && bytes>=1024 ? (bytes/1024).toFixed(bytes<10240?1:0)+'K' : bytes;
      return [mode(n)+mark, '1', n.owner, n.group, displaySize, label].join(' ');
    }
    const result = [];
    for (const file of files) {
      const p=path(s,file), node=requirePath(s,p,0,user);
      if (node.type==='dir' && !opt.d) {
        requirePath(s,p,opt.l ? 5 : 4,user);
        if (files.length>1) result.push(file+':');
        if (opt.a) result.push(detail(p,'.'),detail(parent(p),'..'));
        for (const child of children(s,p)) {
          if (!opt.a && !opt.A && base(child).startsWith('.')) continue;
          result.push(detail(child,base(child)));
        }
      } else result.push(detail(p,file));
    }
    return lines(result);
  };
  C.mkdir = ({s,args,user}) => {
    let requested;
    const i=args.indexOf('-m');
    if (i>=0) {
      if (!/^[0-7]{3,4}$/.test(args[i+1])) usage('mkdir [-p] [-m 750] direktorij');
      requested=parseInt(args[i+1],8);
      args.splice(i,2);
    }
    const {opt,files}=flags(args,'p');
    if (!files.length) usage('mkdir [-p] direktorij');
    for (const file of files) {
      const p=path(s,file);
      if (opt.p) {
        let cur='/';
        for (const name of p.split('/').filter(Boolean)) {
          cur=join(cur,name);
          if (!s.fs[cur]) make(s,cur,user,null,cur===p?requested:undefined);
          else if (requirePath(s,cur,0,user).type!=='dir') notDir(cur);
        }
      } else make(s,p,user,null,requested);
    }
    return '';
  };
  C.touch = ({s,args,user}) => {
    const {files}=flags(args);
    if (!files.length) usage('touch datoteka');
    for (const file of files) {
      const p=path(s,file);
      if (!s.fs[p]) write(s,file,'',false,user);
      else {
        const node=requirePath(s,p,0,user);
        if (node.owner!==user && !can(s,p,2,user)) deny(p);
      }
    }
    return '';
  };
  function removable(s,p,user) {
    if (under(s.cwd,p) || (s.disk?.mount && under(s.disk.mount,p)))
      fail(p+': direktorij je u uporabi.');
    const n=requirePath(s,p,0,user);
    const d=requirePath(s,parent(p),3,user);
    if ((d.mode&0o1000) && !['root',n.owner,d.owner].includes(user)) deny(p);
  }
  C.rm = C.rmdir = ({s,cmd,args,user}) => {
    const {opt,files}=flags(args,cmd==='rm'?'frR':'');
    if (!files.length && !opt.f) usage(cmd+' putanja');
    for (const file of files) {
      const p=path(s,file);
      if (!s.fs[p] && opt.f) continue;
      if (file.endsWith('/') && s.fs[p]?.type==='file') notDir(p);
      if (['.','..'].includes(file.replace(/\/+$/,'').split('/').pop()))
        fail('Odaberi naziv datoteke ili direktorija.');
      removable(s,p,user);
      if (s.fs[p].type==='dir') {
        if (cmd==='rm' && !(opt.r || opt.R)) isDir(p);
        if (cmd==='rmdir' && children(s,p).length) fail(p+': Directory not empty (direktorij nije prazan)');
      } else if (cmd==='rmdir') notDir(p);
      const paths=Object.keys(s.fs).filter(x=>under(x,p));
      for (const x of paths) {
        removable(s,x,user);
        if (cmd==='rm' && s.fs[x].type==='dir' && children(s,x).length) requirePath(s,x,5,user);
      }
      for (const x of paths) delete s.fs[x];
    }
    return '';
  };
  C.cp = C.mv = ({s,cmd,args,user}) => {
    const moving=cmd==='mv';
    const {opt,files}=flags(args,moving?'fn':'frRn');
    if (files.length<2) usage(cmd+' izvor odredište');
    const target=files.pop(), dest=path(s,target);
    const into=s.fs[dest]?.type==='dir';
    if (!into && (files.length>1 || target.endsWith('/'))) notDir(dest);
    for (const file of files) {
      const p=path(s,file), n=requirePath(s,p,0,user);
      const to=into ? join(dest,base(p)) : dest;
      if (under(to,p)) fail('Izvor i odredište su isti ili je odredište unutar izvora.');
      if (s.fs[to] && opt.n) continue;
      if (moving) {
        removable(s,p,user);
        requirePath(s,parent(to),3,user);
        if (s.fs[parent(to)].type!=='dir') notDir(parent(to));
        if (s.fs[to]) {
          removable(s,to,user);
          if (n.type!==s.fs[to].type || children(s,to).length) fail('Odredište se ne može zamijeniti.');
        }
        for (const x of Object.keys(s.fs).filter(x=>under(x,p))) {
          const y=path(s,to+x.slice(p.length));
          s.fs[y]=s.fs[x];
          delete s.fs[x];
        }
      } else {
        if (n.type==='dir' && !(opt.R || opt.r)) fail('cp: za kopiranje direktorija koristi -r.');
        const keys=Object.keys(s.fs).filter(x=>under(x,p)).sort();
        for (const x of keys) {
          const y=path(s,to+x.slice(p.length)), src=s.fs[x];
          const rights=(src.mode & 0o777) & ~s.umask;
          if (src.type==='dir') {
            requirePath(s,x,5,user);
            if (!s.fs[y]) make(s,y,user,null,rights);
            else if (s.fs[y].type!=='dir') notDir(y);
          } else {
            const text=read(s,x,user);
            if (s.fs[y]) {
              if (!opt.n) write(s,y,text,false,user);
            } else make(s,y,user,text,rights);
          }
        }
      }
    }
    return '';
  };
  C.nano = ({s,args,user}) => {
    if (args.length!==1) usage('nano datoteka');
    const p=path(s,args[0]);
    if (!s.fs[p]) requirePath(s,parent(p),3,user);
    return {editor:{path:p,text:s.fs[p] ? read(s,p,user) : '',user}};
  };
  C.echo = ({args}) => {
    let newline=true, escapes=false;
    while (/^-[neE]+$/.test(args[0])) {
      for (const option of args.shift().slice(1)) {
        if (option==='n') newline=false;
        else escapes=option==='e';
      }
    }
    let text=args.join(' ');
    if (escapes) text=text.replace(/\\([nt\\])/g,(_,v)=>v==='n'?'\n':v==='t'?'\t':'\\');
    return text+(newline?'\n':'');
  };
  function sources(s,files,user,input) {
    return (files.length?files:['-']).map(name=>[name,name==='-'?input:read(s,name,user)]);
  }
  C.cat = ({s,args,user,input}) => {
    const {files,opt}=flags(args,'n');
    let text='';
    for (const [,body] of sources(s,files,user,input)) text=bounded(text+body);
    return opt.n ? lines(rows(text).map((l,i)=>(i+1)+'\t'+l)) : text;
  };
  C.grep = ({s,args,user,input}) => {
    const {files,opt}=flags(args,'FivncxHh');
    if (!files.length) usage('grep [-Fivncx] uzorak [datoteka]');
    const pattern=files.shift();
    const transform=x=>opt.i ? x.toLowerCase() : x;
    const needle=transform(pattern);
    let count=0, out='';
    for (const [file,body] of sources(s,files,user,input)) {
      const prefix=opt.H || (files.length>1 && !opt.h) ? file+':' : '';
      let found=0;
      rows(body).forEach((line,i)=>{
        const test=opt.x ? transform(line)===needle : transform(line).includes(needle);
        if (test===Boolean(opt.v)) return;
        found++;
        if (!opt.c) out=bounded(out+prefix+(opt.n?(i+1)+':':'')+line+'\n');
      });
      if (opt.c) out+=prefix+found+'\n';
      count+=found;
    }
    return {out,code:count ? 0 : 1};
  };
  C.head = C.tail = ({s,cmd,args,user,input}) => {
    let n=10;
    if (args[0]==='-n') { args.shift(); n=args.shift(); }
    else if (/^-(n)?\d+$/.test(args[0])) n=args.shift().replace(/^-n?/,'');
    if (!/^\d+$/.test(n)) usage(cmd+' [-n broj] [datoteka]');
    const {files}=flags(args);
    let out='';
    for (const [file,body] of sources(s,files,user,input)) {
      const list=rows(body);
      const chunk=cmd==='head' ? list.slice(0,+n) : +n ? list.slice(-n) : [];
      let content=lines(chunk);
      if (!body.endsWith('\n') && (cmd==='tail'||chunk.length===list.length)) content=content.slice(0,-1);
      out=bounded(out+(files.length>1?'==> '+file+' <==\n':'')+content);
    }
    return out;
  };
  C.wc = ({s,args,user,input}) => {
    const {opt,files}=flags(args,'lwcm');
    const counts=[];
    const fields=Object.keys(opt).length ? ['l','w','m','c'].filter(k=>opt[k]) : ['l','w','c'];
    for (const [name,text] of sources(s,files,user,input)) {
      const n={l:(text.match(/\n/g)||[]).length,w:(text.match(/\S+/g)||[]).length,
        m:[...text].length,c:size(text)};
      counts.push(fields.map(key=>n[key]));
    }
    if (counts.length>1) {
      counts.push(fields.map((_,i)=>counts.reduce((sum,row)=>sum+row[i],0)));
      files.push('ukupno');
    }
    return lines(counts.map((row,i)=>row.join(' ')+(files.length?' '+files[i]:'')));
  };
  C.sort = C.uniq = ({s,cmd,args,user,input}) => {
    const {files,opt}=flags(args,cmd==='sort'?'run':'c');
    if (cmd==='uniq' && files.length>1) usage('uniq [-c] [datoteka]');
    let all=[];
    for (const [,body] of sources(s,files,user,input)) {
      all=all.concat(rows(body));
      if (all.length>65536) limit('broj redaka');
    }
    if (cmd==='sort') {
      all.sort(opt.n ? (a,b)=>(parseFloat(a)||0)-(parseFloat(b)||0) : undefined);
      if (opt.r) all.reverse();
      if (opt.u) all=[...new Set(all)];
      return lines(all);
    }
    const groups=[];
    for (const text of all) {
      const last=groups[groups.length-1];
      if (last && last.text===text) last.count++;
      else groups.push({text,count:1});
    }
    return lines(groups.map(g=>(opt.c?g.count+' ':'')+g.text));
  };
  C.find = ({s,args,user}) => {
    const start=args.length && !args[0].startsWith('-') ? args.shift() : '.';
    let pattern='*', ignoreCase=false, type='';
    while (args.length) {
      const op=args.shift();
      if (op==='-print') continue;
      if (!args.length) usage('find [direktorij] [-type f|d] [-name uzorak]');
      if (op==='-name'||op==='-iname') {
        pattern=args.shift(); ignoreCase=op==='-iname';
        if (ignoreCase) pattern=pattern.toLowerCase();
      } else if (op==='-type' && ['d','f'].includes(args[0])) type=args.shift();
      else fail('find: podržani su -name, -iname, -type i -print');
    }
    const p=path(s,start), result=[];
    requirePath(s,p,0,user);
    function walk(node,label) {
      const n=s.fs[node];
      const name=base(node);
      if ((!type || n.type.startsWith(type)) && matches(ignoreCase?name.toLowerCase():name,pattern)) result.push(label);
      if (n.type==='dir') {
        requirePath(s,node,5,user);
        for (const child of children(s,node)) walk(child,join(label,base(child)));
      }
    }
    walk(p,start.replace(/\/+$/,'') || '/');
    return lines(result);
  };
})();
