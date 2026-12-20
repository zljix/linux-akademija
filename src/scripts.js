/*
 * A deliberately small Bash teaching language, interpreted by the virtual
 * shell only. Parse and validate both branches before the first write.
 * Expanded values stay in argv. They are never evaluated as source text.
 */
(() => {
  'use strict';
  const A = globalThis.LA;
  const allowed = new Set(('pwd cd ls stat cat echo whoami id groups hostname uname free ps lscpu df lsblk ' +
    'grep head tail sort uniq wc find umask getfacl test mkdir touch cp tar sha256sum').split(' '));
  const fail = (message,code=2) => { throw Object.assign(new Error(message), {code}); };
  const supported = tag => {
    if (!allowed.has(tag)) fail('U skripti nije podržana naredba ' + tag + '. Za popis upiši bash --help.');
  };
  function check(stages) {
    for (const stage of stages) {
      supported(stage.argv[0]);
      if (stages.length>1 && ['cd','umask'].includes(stage.argv[0]))
        fail('Za cd ili umask koristi zaseban redak bez cjevovoda.');
    }
  }
  const help = () => [
    'Bash u simulatoru · do 40 redaka s naredbama, bez petlji i poziva drugih skripti',
    'bash -n ime.sh     provjera podržane sintakse bez izvođenja',
    'bash ime.sh ulaz   izvođenje uz argument $1 (do devet argumenata)',
    './ime.sh ulaz      izravno pokretanje uz pravo čitanja i izvršavanja',
    'Svaku naredbu piši u svoj redak. Uvjeti se ne mogu ugnijezditi.',
    'Primjer sadržaja skripte:',
    'datoteka="$1"',
    'if test -f "$datoteka"; then',
    '  grep -F OK "$datoteka" | wc -l > broj.txt',
    'else',
    '  echo "Provjeri ime datoteke."',
    'fi',
    'Vrijednosti varijabli tretiraju se kao jedan argument. Koristi dvostruke navodnike.',
    'Podržane naredbe: ' + [...allowed].sort().join('  '),
    ''
  ].join('\n');

  // Use one additional, non-executing parse for assignment values. This
  // preserves spaces, quoting and escapes without wildcard expansion.
  function assigned(s,line,scope) {
    const stages = A.parseScriptLine(s,line,{...scope,assignment:true});
    const first = stages[0];
    if (stages.length!==1 || first.argv.length!==1 || first.to || first.from)
      fail('Piši jednu dodjelu po retku, primjerice naziv="Moji podaci".');
    const value = first.argv[0].slice(first.argv[0].indexOf('=')+1);
    if (A.size(value)>4096) fail('Vrijednost varijable prelazi 4 KiB.');
    return value;
  }
  function at(i,fn) {
    try { return fn(); }
    catch (err) { fail('bash: redak '+i+': '+err.message,Number.isInteger(err.code)?err.code:2); }
  }
  function plan(s,source) {
    const code = [], scan={lint:true};
    let branch=null, count=0;
    for (const [i,raw] of source.split('\n').entries()) {
      const row=i+1, line=raw.trim();
      if (!line || line.startsWith('#')) continue;
      at(row,()=>{
        if (++count>40) fail('Skripta može imati do 40 redaka s naredbama.');
        if (line.length>2048 || /[\x00-\x08\x0a-\x1f\x7f]/.test(line)) fail('Provjeri znakove i duljinu retka (do 2048 znakova).');
        if (branch?.needsThen) {
          if (!/^then(?:\s+#.*)?$/.test(line)) fail('Nakon uvjeta u sljedeći redak upiši then.');
          branch.needsThen=false;
          return;
        }
        if (/^if(?:\s|$)/.test(line)) {
          if (branch) fail('Prvo zatvori prethodni uvjet s fi. Ugniježđeni uvjeti nisu podržani.');
          const inline=/\s*;\s*then(?:\s+#.*)?$/;
          let condition=line.slice(2).trim().replace(inline,'');
          if (condition.startsWith('[ ')) {
            if (!/\s\]$/.test(condition)) fail('Provjeri razmake i zatvori uvjet znakom ].');
            condition='test '+condition.slice(1,-1).trim();
          }
          const stages=A.parseScriptLine(s,condition,scan), first=stages[0];
          if (stages.length!==1 || first.from || first.to || first.argv[0]!=='test' ||
            first.argv.length!==3 || !/^-[fedrwx]$/.test(first.argv[1]))
            fail('Primjer uvjeta: if test -f "$1"; then');
          branch={row,needsThen:!inline.test(line),step:'then',body:false};
          code.push({op:'if',row,line:condition});
          return;
        }
        if (/^(else|fi)(?:\s+#.*)?$/.test(line)) {
          const op=line.split(/\s/)[0];
          if (!branch || op==='else' && branch.step==='else') fail('Neočekivan '+op+'. Provjeri redoslijed if, then, else i fi.');
          if (!branch.body) fail('Nedostaje naredba između '+branch.step+' i '+op+'.');
          branch=op==='fi'?null:{...branch,step:'else',body:false};
          code.push({op,row});
          return;
        }
        if (branch) branch.body=true;
        const key=line.match(/^([A-Za-z_]\w*)=/)?.[1];
        if (key) {
          if (['HOME','USER','PWD','SHELL'].includes(key)) fail('Za svoju varijablu odaberi drugo ime. '+key+' je u modelu rezervirano.');
          assigned(s,line,scan);
          code.push({op:'set',row,line,key});
        } else {
          check(A.parseScriptLine(s,line,scan));
          code.push({op:'exec',row,line});
        }
      });
    }
    if (branch) fail('bash: redak '+branch.row+': nedovršen uvjet. Provjeri then i završni fi.');
    return code;
  }

  function runScript(s,user,name,args,lint,direct) {
    if (!name || name.startsWith('-') || args.length>9)
      fail('Uporaba: bash [-n] ime.sh [argumenti]. Za primjere upiši bash --help.');
    const path=A.path(s,name);
    if (direct && !s.fs[path]) fail(name+': No such file or directory (putanja ne postoji)',127);
    if (direct && !A.can(s,path,1,user)) fail(name+': Permission denied (provjeri dozvolu x)',126);
    if (direct && !A.can(s,path,4,user)) fail(name+': Permission denied (provjeri dozvolu r)',126);
    if (direct && s.fs[path].type==='dir') fail(name+': Is a directory (to je direktorij)',126);
    const source=A.read(s,name,user);
    if (direct && source.startsWith('#!') && !/^#!\s*(?:\/bin\/bash|\/usr\/bin\/(?:bash|env\s+bash))\s*$/.test(source.split('\n',1)[0]))
      fail('Za izravno pokretanje u ovom modelu koristi #!/bin/bash na vrhu skripte.',126);
    const script={path,args,lint,steps:[]};
    const code=plan(s,source);
    if (lint) return {out:'',code:0,script};
    const vars=Object.create(null), scope={vars,check};
    vars[0]=name;
    vars['#']=String(args.length);
    args.forEach((v,i)=>{vars[i+1]=v;});
    // A script shares its files with the caller but has a private working
    // directory, process identity, status, mask and variables.
    const caller={user:s.user,cwd:s.cwd,umask:s.umask,status:s.status};
    if (A.has(s,'oldpwd')) caller.oldpwd=s.oldpwd;
    let active=true, taken=false, out='';
    try {
      s.user=user;
      s.status=0;
      for (const stmt of code) {
        const {op,line,row,key}=stmt;
        if (op==='else') {active=!taken;continue;}
        if (op==='fi') {if (!active && !taken) s.status=0;active=true;continue;}
        if (!active) continue;
        at(row,()=>{
          if (op==='set') {
            vars[key]=assigned(s,line,scope);
            s.status=0;
            return;
          }
          const result=A.run(s,line,scope);
          for (const stage of result.pipeline) script.steps.push({line:row,...stage});
          if (op==='if') {
            taken=result.code===0;
            active=taken;
          }
          out+=result.out;
          if (A.size(out)>65536) fail('Ispis skripte prelazi 64 KiB.');
        });
      }
      return {out,code:s.status,script};
    } finally {
      if (!A.has(caller,'oldpwd')) delete s.oldpwd;
      Object.assign(s,caller);
    }
  }
  A.commands.bash=({s,user,args})=>{
    if (args.length===1 && args[0]==='--help') return help();
    const lint=args[0]==='-n';
    const [name,...params]=lint ? args.slice(1) : args;
    return runScript(s,user,name,params,lint,false);
  };
  A.runFile=({s,user,cmd,args})=>runScript(s,user,cmd,args,false,true);
})();
