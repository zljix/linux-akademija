/* A second, entirely simulated classroom computer. Never contacts a network. */
(() => {
  'use strict';
  const A = globalThis.LA;
  const ports = {apache2:80, ssh:22, smbd:445};

  // One incoming TCP request on the classroom LAN. Loopback commands stay
  // separate. Evaluate filtering before listening so two faults can coexist.
  A.networkCheck = (s, service) => {
    if (!Object.hasOwn(ports,service)) throw new Error('Nepoznat servis u školskoj mreži.');
    const port = ports[service], active = Boolean(s.services[service]?.active);
    const {rules, policy, active:filter} = s.ufw;
    const i = rules.findIndex(rule => rule.port === port);
    const allowed = !filter || (i < 0 ? policy : rules[i].action) === 'allow';
    const reason = !filter ? 'UFW je isključen.'
      : (i < 0 ? 'Zadana politika' : 'Pravilo ' + (i+1)) +
        (allowed ? ' dopušta vezu.' : ' blokira vezu.');
    return {port,active,allowed,reachable:allowed && active,reason};
  };

  const help = [
    'klijent je oznaka simulatora za drugo računalo u učionici.',
    'Klijent 192.168.56.10 provjerava samo pripremljeni Ubuntu 192.168.56.20.',
    'klijent curl http://ubuntu',
    'klijent ssh ucenik@ubuntu hostname',
    'klijent smbclient -L ubuntu',
    'Usporedi s lokalnom provjerom curl http://localhost na poslužitelju.',
    'Sve se odvija u pregledniku bez stvarne mrežne veze.'
  ].join('\n') + '\n';
  const server = name => name === 'ubuntu' || name === '192.168.56.20';
  A.commands.klijent = ({s,args}) => {
    if (!args.length || (args.length===1 && args[0]==='--help')) return help;
    const [tool, target, param] = args;
    let service;
    if (args.length===2 && tool==='curl' &&
        /^http:\/\/(?:ubuntu|192\.168\.56\.20)(?::80)?\/?$/.test(target)) service='apache2';
    else if (args.length===3 && tool==='ssh' && target.startsWith('ucenik@') &&
             server(target.slice(7)) && ['hostname','whoami','pwd'].includes(param)) service='ssh';
    else if (args.length===3 && tool==='smbclient' && target==='-L' && server(param)) service='smbd';
    else return {code:2,out:'Nepodržan oblik naredbe.\n'+help};

    const network = {service,...A.networkCheck(s,service)};
    const {port,allowed,reachable} = network;
    const banner = '[Simulacija · klijent 192.168.56.10 · ubuntu '+port+'/tcp]\n';
    const result = (code, text) => ({code,out:banner+text,network});
    if (!reachable) {
      // Only show what the simulated client can observe. The learner can check
      // the server's status and rules independently before drawing conclusions.
      const error = allowed ? 'Connection refused (veza je odbijena)'
        : 'Connection timed out (isteklo je vrijeme čekanja)';
      const code = service==='apache2' ? (allowed ? 7 : 28) : service==='ssh' ? 255 : 1;
      return result(code, tool+' · '+error+'\n');
    }
    // A prepared classroom account is used only for the two fixed client
    // queries. No user-provided text is evaluated as a remote command.
    if (service==='apache2') return result(0, A.commands.curl({s,args:['http://localhost']}));
    if (service==='ssh') return result(0, A.commands.ssh({s,user:'ucenik',args:['ucenik@localhost',param]}));
    return result(0, A.commands.smbclient({s,user:'ucenik',args:['-L','localhost']}));
  };
})();
