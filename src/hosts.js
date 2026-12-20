/* Lokalni imenik simulatora. Samo getent hosts i ping čitaju ovu datoteku. */
(() => {
  'use strict';
  const A=globalThis.LA, c=A.commands;
  const getent=c.getent, ping=c.ping;
  const path='/etc/hosts';
  const defaults=[
    ['127.0.0.1','localhost'],
    ['192.168.56.20','ubuntu'],
    ['192.168.56.1','pristupnik']
  ];
  const addresses=new Set(defaults.map(([ip])=>ip));
  A.init.push(s=>A.put(s,path,defaults.map(row=>row.join(' ')+'\n').join(''),0o644,'root','root'));

  // In this IPv4 model only the three built-in addresses can have aliases.
  // Never look up a name outside the current virtual filesystem.
  const valid=name=>/^[a-z0-9][a-z0-9.-]{0,252}$/i.test(name) && /[a-z]/i.test(name);
  A.hostRows=(s,user=s.user)=>{
    const rows=[];
    if(!s.fs[path])return rows;
    for(const line of A.read(s,path,user).split('\n')){
      const [address,...names]=line.split('#',1)[0].trim().split(/\s+/);
      if(!addresses.has(address) || !names.length || !names.every(valid))continue;
      rows.push({address,names});
    }
    return rows;
  };
  const lookup=(s,user,key)=>A.hostRows(s,user).find(row=>
    row.names.some(name=>name.toLowerCase()===key.toLowerCase()));

  c.getent=ctx=>{
    const {s,args,user}=ctx;
    if(args[0]!=='hosts')return getent(ctx);
    if(args.length!==2 || !valid(args[1]))return {code:1,out:'Uporaba: getent hosts IME\n'};
    const row=lookup(s,user,args[1]);
    return row?row.address+' '+row.names.join(' ')+'\n':{code:2,out:''};
  };

  c.ping=ctx=>{
    const {s,args,user}=ctx, target=args.at(-1);
    // Keep numeric targets, argument errors and echo generation in system.js.
    const count=Number(args[1]);
    const counted=args.length===3 && args[0]==='-c' && Number.isInteger(count) && count>=1 && count<=5;
    if((args.length!==1 && !counted) || !valid(target))return ping(ctx);
    const row=lookup(s,user,target);
    if(!row)return {code:2,out:'ping: '+target+': Name or service not known (nepoznato lokalno ime)\n'};
    const out=ping({...ctx,args:[...args.slice(0,-1),row.address]});
    return out.replace('PING '+row.address+' (','PING '+target+' (');
  };
})();
