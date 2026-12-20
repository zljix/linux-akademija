/* Identiteti, vlasništvo, klasične dozvole i pristupni ACL u modelu Linuxa. */
(() => {
  'use strict';
  const LA = globalThis.LA, c = LA.commands;
  const fail = msg => { throw new Error(msg); };
  const requireRoot = user => {
    if (user !== 'root') fail('Operation not permitted — potrebne su administratorske ovlasti.');
  };
  const record = (s, name) => {
    if (!Object.hasOwn(s.users, name)) fail('Nepoznat korisnik: ' + name);
    return s.users[name];
  };
  const checkGroup = (s, name) => {
    if (!s.groups.includes(name)) fail('Nepoznata grupa: ' + name);
    return name;
  };
  const newName = name => {
    if (!/^[a-z_][a-z0-9_-]{0,31}$/.test(name) || Object.hasOwn(Object.prototype, name) || name === 'prototype')
      fail('Odaberi naziv do 32 znaka. Počni malim slovom, koristi mala slova, znamenke, - ili _.');
    return name;
  };
  const usage = example => fail('Uporaba: ' + example);
  const gid = (s, group) => {
    if (group === 'root') return 0;
    if (group === 'sudo') return 27;
    const i = s.groups.filter(g => !['root','sudo'].includes(g)).indexOf(group);
    return i < 0 ? '?' : 1000 + i;
  };
  const uid = (s, name) => Object.hasOwn(s.users, name) ? s.users[name].uid : '?';
  const names = (s, db) => db === 'group' ? s.groups : Object.keys(s.users);
  function entry(s, db, name) {
    if (db === 'group') {
      const members = Object.keys(s.users).filter(u => s.users[u].groups.slice(1).includes(name));
      return [name, 'x', gid(s, name), members.join(',')].join(':');
    }
    const u = s.users[name];
    return [name,'x',u.uid,gid(s, u.groups[0]),'',u.home,u.shell || '/bin/bash'].join(':');
  }
  function sync(s) {
    for (const db of ['passwd', 'group']) {
      const data = names(s, db).map(name => entry(s, db, name)).join('\n') + '\n';
      const path = '/etc/' + db;
      if (s.fs[path]?.type === 'file') s.fs[path].text = data;
      else LA.put(s, path, data, 0o644, 'root', 'root');
    }
  }
  LA.init.push(sync);
  c.getent = ({s,args}) => {
    const [db, key] = args;
    if (!['passwd','group'].includes(db) || args.length > 2) usage('getent passwd|group [ime]');
    const matches = names(s, db).filter(n => key === undefined || n === key || String(db === 'group' ? gid(s,n) : uid(s,n)) === key);
    return matches.length ? matches.map(name => entry(s,db,name)).join('\n') + '\n' : {out:'', code:2};
  };
  c.whoami = ({args,user}) => args.length ? usage('whoami') : user + '\n';
  c.groups = ({s,args,user}) => (args.length ? args : [user]).map(name =>
    (args.length ? name + ' : ' : '') + record(s,name).groups.join(' ') + '\n').join('');
  c.id = ({s,args,user}) => {
    const flags = args.filter(a => a.startsWith('-')).map(a => a.slice(1)).join('');
    const params = args.filter(a => !a.startsWith('-'));
    if (params.length > 1 || (flags && !/^(?:n?[ugG]|[ugG]n)$/.test(flags))) usage('id [-u|-g|-G] [-n] [korisnik]');
    const who = params[0] ?? user, u = record(s,who), primary = u.groups[0];
    const label = g => gid(s,g) + '(' + g + ')';
    if (flags.includes('u')) return (flags.includes('n') ? who : u.uid) + '\n';
    if (flags.includes('g')) return (flags.includes('n') ? primary : gid(s,primary)) + '\n';
    if (flags.includes('G')) return u.groups.map(g => flags.includes('n') ? g : gid(s,g)).join(' ') + '\n';
    return 'uid=' + u.uid + '(' + who + ') gid=' + label(primary) + ' groups=' + u.groups.map(label).join(',') + '\n';
  };
  c.su = ({s,args,user}) => {
    const login = ['-', '-l', '--login'].includes(args[0]);
    const target = args[login ? 1 : 0] ?? 'root';
    if (args.length > (login ? 2 : 1)) usage('su [-] korisnik');
    const u = record(s, target);
    if (user !== 'root' && !record(s,user).groups.includes('sudo') && user !== target)
      fail('Promjena računa u ovoj simulaciji moguća je iz grupe sudo ili kao root. Za povrat upiši exit.');
    if (u.shell === '/usr/sbin/nologin' || u.shell === '/bin/false') fail('This account is currently not available.');
    const stack = s.sessions ||= [];
    if (stack.length >= 12) fail('Previše otvorenih sesija. Upiši exit za povrat.');
    stack.push({user:s.user,cwd:s.cwd,oldpwd:s.oldpwd,umask:s.umask});
    s.user = target;
    if (login) {
      delete s.oldpwd;
      s.umask = 0o022;
      if (s.fs[u.home]?.type !== 'dir' || !LA.can(s,u.home,1,target))
        return 'su: warning: cannot change directory to ' + u.home + '\n';
      s.cwd = u.home;
    }
    return '';
  };
  c.exit = ({s,args}) => {
    if (args.length) usage('exit');
    if (!s.sessions?.length) return 'Otvorena je početna sesija simulatora.\n';
    const old = s.sessions.pop();
    s.user = old.user;
    s.cwd = s.fs[old.cwd]?.type === 'dir' ? old.cwd : '/';
    if (old.oldpwd) s.oldpwd = old.oldpwd;
    else delete s.oldpwd;
    s.umask = old.umask;
    return 'exit\n';
  };
  c.groupadd = c.addgroup = ({s,args,user}) => {
    requireRoot(user);
    if (args.length !== 1) usage('groupadd grupa');
    const name = newName(args[0]);
    if (s.groups.includes(name)) fail('Grupa već postoji: ' + name);
    if (s.groups.length >= 64) fail('Dosegnuta je granica od 64 grupe.');
    s.groups.push(name);
    sync(s);
    return '';
  };
  function account({s,args,cmd,user}) {
    requireRoot(user);
    const edit = cmd === 'usermod', add = cmd === 'adduser';
    if (add && args.length === 2 && !args.some(a => a.startsWith('-'))) {
      const u = record(s,args[0]), group = checkGroup(s,args[1]);
      if (!u.groups.includes(group)) u.groups.push(group);
      sync(s);
      return '';
    }
    const pattern = edit ? 'usermod [-a] -G grupe korisnik' : cmd + ' [-m] [-s ljuska] [-g grupa] [-G grupe] korisnik';
    let name, shell, primary, extra, append = false, home = add, privateGroup = false;
    for (let i = 0; i < args.length; i++) {
      const item = args[i];
      if (!item.startsWith('-')) {
        if (name !== undefined) usage(pattern);
        name = item;
      } else if (['-aG','-G','--groups'].includes(item)) {
        if (item === '-aG') append = true;
        const raw = args[++i];
        if (raw === undefined) usage(pattern);
        extra = raw ? raw.split(',').map(g => checkGroup(s,g)) : [];
      } else if (item === '-a' || item === '--append') append = true;
      else if (item === '-g' || item === '--gid') primary = checkGroup(s,args[++i]);
      else if (item === '-s' || item === '--shell') {
        shell = args[++i];
        if (!['/bin/bash','/bin/sh','/usr/sbin/nologin','/bin/false'].includes(shell)) fail('Nepodržana ljuska.');
      } else if (!edit && (item === '-m' || item === '--create-home')) home = true;
      else if (!edit && (item === '-M' || item === '--no-create-home')) home = false;
      else if (!edit && ['-U','-mU','-Um','--user-group'].includes(item)) {
        privateGroup = true;
        if (item.includes('m')) home = true;
      } else if (add && item === '--disabled-password') continue;
      else usage(pattern);
    }
    if (!name || (privateGroup && primary) || (append && (!edit || !extra))) usage(pattern);
    if (edit) {
      if (!extra && !primary && !shell) usage(pattern);
      const u = record(s,name);
      const base = primary || u.groups[0];
      const others = extra && !append ? extra : u.groups.slice(1).concat(extra || []);
      u.groups = [...new Set([base, ...others])];
      if (shell) u.shell = shell;
    } else {
      newName(name);
      if (Object.hasOwn(s.users, name)) fail('Korisnik već postoji: ' + name);
      if (Object.keys(s.users).length >= 40) fail('Dosegnuta je granica od 40 korisnika.');
      if (!primary && s.groups.includes(name)) fail('Grupa već postoji. Odaberi je pomoću -g ' + name + '.');
      if (!primary && s.groups.length >= 64) fail('Dosegnuta je granica od 64 grupe.');
      const dir = '/home/' + name;
      if (home && (s.fs[dir] || s.fs['/home']?.type !== 'dir')) fail('Nije moguće izraditi novi direktorij ' + dir);
      const base = primary || name;
      const next = Math.max(1000, ...Object.values(s.users).map(v => v.uid)) + 1;
      if (home) LA.put(s,dir,null,0o750,name,base);
      if (!primary) s.groups.push(base);
      s.users[name] = {uid:next, home:dir, groups:[...new Set([base, ...(extra || [])])], shell:shell || '/bin/bash'};
    }
    sync(s);
    return '';
  }
  c.useradd = c.adduser = c.usermod = account;

  // Zapisi vlasnika i ostalih su u mode. Prošireni ACL čuva osnovnu grupu
  // odvojeno jer grupna trojka u mode tada predstavlja masku.
  const bits = n => (n & 4 ? 'r' : '-') + (n & 2 ? 'w' : '-') + (n & 1 ? 'x' : '-');
  const groupBits = n => (n.mode >> 3) & 7;
  const extended = n => n.acl && Object.hasOwn(n.acl,'m:');
  const rawGroup = n => n.acl?.['g:'] ?? groupBits(n);
  const masked = (n,rights) => rights & (n.acl?.['m:'] ?? 7);
  LA.perm = (s,path,user=s.user) => {
    const n = s.fs[path];
    if (!n || !Object.hasOwn(s.users,user)) return 0;
    if (user === 'root') return n.type === 'dir' || (n.mode & 0o111) ? 7 : 6;
    if (n.owner === user) return (n.mode >> 6) & 7;
    const named = n.acl?.['u:' + user];
    if (named !== undefined) return masked(n,named);
    const member = s.users[user].groups;
    let group = member.includes(n.group) ? rawGroup(n) : -1;
    for (const g of member) {
      const rights = n.acl?.['g:' + g];
      if (rights !== undefined) group = Math.max(0,group) | rights;
    }
    return group < 0 ? n.mode & 7 : masked(n,group);
  };
  function node(s,name,user,ownerOnly=false) {
    const path = LA.path(s,name), n = s.fs[path];
    if (!n) fail(name + ': No such file or directory');
    if (!LA.can(s,path,0,user)) fail(name + ': Permission denied');
    if (ownerOnly && user !== 'root' && n.owner !== user) fail(name + ': Operation not permitted');
    return n;
  }
  c.test = ({s,user,args}) => {
    const [flag,name] = args;
    if (args.length !== 2 || !/^-[rwxfde]$/.test(flag)) usage('test -r|-w|-x|-e|-f|-d putanja');
    if (!name) return {out:'',code:1};
    const path = LA.path(s,name), n = s.fs[path];
    const need = {'-r':4,'-w':2,'-x':1}[flag] || 0;
    const ok = n && LA.can(s,path,need,user) && (flag !== '-f' || n.type === 'file') && (flag !== '-d' || n.type === 'dir');
    return {out:'',code:ok ? 0 : 1};
  };
  c.stat = ({s,args,user}) => {
    let fmt, paths = args;
    if (args[0] === '-c' || args[0] === '--format') {
      fmt = args[1]; paths = args.slice(2);
    } else if (args[0]?.startsWith('--format=')) {
      fmt = args[0].slice(9); paths = args.slice(1);
    }
    if (!paths.length || paths[0].startsWith('-')) usage('stat [-c "%A %a %U %G %n"] putanja');
    return paths.map(name => {
      const n = node(s,name,user);
      const row = {n:name,U:n.owner,G:n.group,a:n.mode.toString(8),A:LA.mode(n).slice(0,10),u:uid(s,n.owner),g:gid(s,n.group),s:n.type === 'dir' ? 4096 : LA.size(n.text),F:n.type === 'dir' ? 'directory' : 'regular file','%':'%'};
      if (fmt !== undefined) return fmt.replace(/%(.)/g, (_,tag) => {
        if (!Object.hasOwn(row,tag)) fail('Nepodržana oznaka formata: %' + tag);
        return row[tag];
      }) + '\n';
      return '  File: ' + row.n + '\n  Size: ' + row.s + '\t' + row.F + '\nAccess: (' + row.a.padStart(4,'0') + '/' + row.A + ')  Uid: (' + row.u + '/' + row.U + ')   Gid: (' + row.g + '/' + row.G + ')\n';
    }).join('');
  };
  c.chown = c.chgrp = ({s,user,cmd,args}) => {
    if (args.length < 2 || args[0].startsWith('-')) usage(cmd === 'chown' ? 'chown [vlasnik][:grupa] putanja' : 'chgrp grupa putanja');
    const parts = cmd === 'chgrp' ? ['',args[0]] : args[0].split(':');
    const [owner, label] = parts;
    if (parts.length > 2 || (!owner && !label)) fail('Nepodržan zapis vlasnika ili grupe.');
    if (owner) record(s,owner);
    const group = label === '' ? s.users[owner].groups[0] : label;
    if (group) checkGroup(s,group);
    for (const name of args.slice(1)) {
      const n = node(s,name,user,true);
      if (user !== 'root' && ((owner && owner !== user) || (group && !s.users[user].groups.includes(group))))
        fail(name + ': Operation not permitted');
      if (owner) n.owner = owner;
      if (group) n.group = group;
      if (n.type !== 'dir') n.mode &= ~0o6000;
    }
    return '';
  };
  function symbolic(mode, spec, dir, mask) {
    for (const part of spec.split(',')) {
      const m = /^([ugoa]*)([+=-])([rwxXst]*|[ugo])$/.exec(part);
      if (!m || (!m[3] && m[2] !== '=')) fail('Neispravan simbolički zapis: ' + part);
      const [,who,op,what] = m;
      const all = !who || who.includes('a');
      const rights = what === 'u' ? (mode >> 6) & 7 : what === 'g' ? (mode >> 3) & 7 : what === 'o' ? mode & 7 :
        (what.includes('r') ? 4 : 0) | (what.includes('w') ? 2 : 0) |
        (what.includes('x') || (what.includes('X') && (dir || mode & 0o111)) ? 1 : 0);
      let value = 0, clear = 0;
      for (const [letter,shift,special] of [['u',6,0o4000],['g',3,0o2000],['o',0,0o1000]]) {
        if (!all && !who.includes(letter)) continue;
        const specialSet = what.includes(letter === 'o' ? 't' : 's');
        value |= rights << shift;
        if (specialSet) value |= special;
        clear |= 7 << shift;
        if (letter === 'o' || !dir || specialSet) clear |= special;
      }
      if (!who) value &= ~mask;
      if (op === '=') mode &= ~clear;
      mode = op === '-' ? mode & ~value : mode | value;
    }
    return mode;
  }
  c.chmod = ({s,user,args}) => {
    const [spec,...paths] = args;
    if (!paths.length) usage('chmod 640 datoteka ili chmod g+w datoteka');
    for (const name of paths) {
      const n = node(s,name,user,true);
      const dir = n.type === 'dir';
      let mode;
      if (/^0?[0-7]{1,4}$/.test(spec)) {
        mode = parseInt(spec,8);
        if (dir && spec.length < 5) mode |= n.mode & 0o6000;
      } else mode = symbolic(n.mode,spec,dir,s.umask);
      if (user !== 'root' && !s.users[user].groups.includes(n.group)) mode &= ~0o2000;
      n.mode = mode;
      if (extended(n)) n.acl['m:'] = groupBits(n);
    }
    return '';
  };
  c.umask = ({s,args}) => {
    if (!args.length) return s.umask.toString(8).padStart(4,'0') + '\n';
    if (args.length !== 1) usage('umask [0022]');
    if (args[0] === '-S') return ['u','g','o'].map((who,i) => who + '=' + bits((~s.umask) >> (6-3*i)).replace(/-/g,'')).join(',') + '\n';
    if (/^0?[0-7]{1,3}$/.test(args[0])) s.umask = parseInt(args[0],8);
    else if (/^[ugoa+=rwx,-]+$/.test(args[0])) s.umask = 0o777 & ~symbolic(0o777 & ~s.umask,args[0],false,0);
    else usage('umask [0022]');
    return '';
  };
  function getAcl(n,name,brief) {
    const acl = n.acl || {};
    const lines = brief ? [] : ['# file: ' + name,'# owner: ' + n.owner,'# group: ' + n.group];
    const add = (label,value) => {
      const effective = masked(n,value);
      lines.push(label + bits(value) + (effective === value ? '' : '\t#effective:' + bits(effective)));
    };
    const named = (type,prefix) => {
      const keys = Object.keys(acl).filter(k => k.startsWith(type + ':') && k.length > 2);
      for (const k of keys.sort()) add(prefix + ':' + k.slice(2) + ':',acl[k]);
    };
    lines.push('user::' + bits(n.mode >> 6));
    named('u','user');
    add('group::',rawGroup(n));
    named('g','group');
    if (extended(n)) lines.push('mask::' + bits(acl['m:']));
    lines.push('other::' + bits(n.mode));
    return lines.join('\n') + '\n';
  }
  c.getfacl = ({s,user,args}) => {
    const brief = args.includes('-c');
    const paths = args.filter(a => a !== '-p' && a !== '-c');
    if (!paths.length || paths.some(a => a.startsWith('-'))) usage('getfacl [-c] [-p] putanja');
    return paths.map(name => getAcl(node(s,name,user),name,brief)).join('\n');
  };
  function parseEntry(s,part,remove) {
    const fields = part.split(':');
    const letter = fields[0][0];
    if (!['u','user','g','group','m','mask','o','other'].includes(fields[0])) fail('Neispravan tip ACL zapisa.');
    if (['m','o'].includes(letter) && fields.length === (remove ? 1 : 2)) fields.splice(1,0,'');
    if (fields.length !== (remove ? 2 : 3)) fail('Očekuje se npr. u:ana:r-- ili m::r-x.');
    const [,name,raw] = fields;
    if (name) {
      if (letter === 'u') record(s,name);
      else if (letter === 'g') checkGroup(s,name);
      else fail('Maska i ostali ne primaju ime.');
    }
    const key = letter + ':' + name;
    if (remove) {
      if (!name && letter !== 'm') fail('Osnovni ACL zapis ne može se ukloniti.');
      return {key};
    }
    if (!/^[rwx-]{1,3}$/.test(raw) && !/^[0-7]$/.test(raw)) fail('Neispravne ACL dozvole: ' + raw);
    const value = /^[0-7]$/.test(raw) ? Number(raw) :
      (raw.includes('r') ? 4 : 0) | (raw.includes('w') ? 2 : 0) | (raw.includes('x') ? 1 : 0);
    return {key,value};
  }
  function applyAcl(n,edits,remove,keepMask) {
    const acl = {...n.acl,'g:':rawGroup(n)};
    let mode = n.mode;
    for (const {key,value} of edits) {
      if (remove) delete acl[key];
      else if (key === 'u:') mode = (mode & ~0o700) | (value << 6);
      else if (key === 'o:') mode = (mode & ~7) | value;
      else acl[key] = value;
    }
    const named = Object.keys(acl).filter(k => k.length > 2);
    const explicit = edits.some(e => e.key === 'm:');
    if (remove && explicit && named.length) fail('Maska je obvezna uz imenovane zapise.');
    if (named.length || Object.hasOwn(acl,'m:')) {
      if (!explicit && !keepMask) acl['m:'] = named.reduce((v,k) => v | acl[k],acl['g:']);
      if (acl['m:'] === undefined) acl['m:'] = acl['g:'];
      n.acl = acl;
    } else n.acl = {};
    n.mode = (mode & ~0o070) | ((acl['m:'] ?? acl['g:']) << 3);
  }
  c.setfacl = ({s,user,args}) => {
    let list = args.slice(), keepMask = false;
    if (list[0] === '-n' || list[0] === '--no-mask') { keepMask = true; list.shift(); }
    const action = list.shift(), remove = action === '-x';
    if (!['-m','-x','-b'].includes(action) || list.length < (action === '-b' ? 1 : 2))
      usage('setfacl [-n] -m u:ana:r-- datoteka, setfacl -x u:ana datoteka ili setfacl -b datoteka');
    const edits = action === '-b' ? [] : list.shift().split(',').map(p => parseEntry(s,p,remove));
    for (const name of list) {
      const n = node(s,name,user,true);
      if (action === '-b') {
        n.mode = (n.mode & ~0o070) | (rawGroup(n) << 3);
        n.acl = {};
      } else applyAcl(n,edits,remove,keepMask);
    }
    return '';
  };
})();
