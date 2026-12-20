/* GnuPG classroom simulation. Each packet names a snapshot of ordinary text.
   This is a lookup table in virtual memory. It provides NO encryption. */
(() => {
  'use strict';
  const A = globalThis.LA;
  const notice = '[Simulacija GnuPG-a] Nema stvarnog šifriranja. Ne unosi lozinke ni osobne podatke.\n';
  const usage = 'Podržano je gpg -c DATOTEKA ili gpg -o POVRAT -d DATOTEKA.gpg.';
  const fail = text => { throw new Error(notice + 'gpg: ' + text); };
  // This public example is also present in the original SIS06 model.
  const legacy = '[SIMULACIJA GnuPG · školski primjer 1 · bez kriptografske zaštite]\n';
  const lessonText = 'Radionica je u petak.\n';
  A.init.push(s => { s.envelopes = []; });

  function lookup(s, token) {
    if (token === legacy) return lessonText;
    return s.envelopes?.find(record => record.token === token)?.text;
  }
  A.envelopeMatches = (s, path, text) => {
    const packet = s.fs[A.path(s, path)];
    return typeof text === 'string' && packet?.type === 'file' && lookup(s, packet.text) === text;
  };

  function snapshot(s, text) {
    const entries = s.envelopes ??= [];
    if (entries.length >= 100 || entries.reduce((n, item) => n + A.size(item.text), A.size(text)) > 512000)
      fail('Dosegnuta je granica od 100 školskih paketa ili 500 KiB njihovih tekstova. Pokreni novi pokušaj.');
    // The existing checksum library provides a reproducible label for replay.
    // No password or key is involved. Packet contents are not real GPG bytes.
    const label = A.sha256(JSON.stringify([entries.length, text])).slice(0, 24);
    const token = '[SIMULACIJA GnuPG · paket ' + label + ' · bez kriptografske zaštite]\n';
    entries.push({token, text});
    return token;
  }

  A.commands.gpg = ({s, user, args, redirect}) => {
    if (redirect) fail('Za zasebnu izlaznu datoteku koristi opciju -o umjesto preusmjeravanja.');
    if (args.length === 1 && args[0] === '--version') return notice;
    let action, input, output;
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (arg === '--output' || arg === '-o') {
        if (output || !args[i+1] || args[i+1].startsWith('-')) fail(usage);
        output = args[++i];
      } else if (['--symmetric', '-c', '--decrypt', '-d'].includes(arg)) {
        if (action) fail(usage);
        action = arg === '--symmetric' || arg === '-c' ? 'encrypt' : 'decrypt';
      } else {
        if (input || !arg || arg.startsWith('-')) fail(usage);
        input = arg;
      }
    }
    if (!action || !input) fail(usage);
    const source = A.path(s, input);
    const read = A.read(s, input, user);
    if (!output && action === 'encrypt') output = input + '.gpg';
    const target = output ? A.path(s, output) : null;
    const envelope = {action, source, target};
    if (target && s.fs[target]) fail('Odredište već postoji. Odaberi drugo ime.');
    const text = action === 'encrypt' ? snapshot(s, read) : lookup(s, read);
    if (text === undefined) fail('Paket je izmijenjen ili ne pripada ovoj vježbi. Provjeri izvornu kopiju.');
    if (!target) return {out:notice + text, envelope};
    const node = A.write(s, output, text, false, user);
    node.mode = 0o600;
    return {out:notice + 'Spremljeno u ' + output + '\n', envelope, path:target};
  };
})();
