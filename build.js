/* node build.js creates the exact file served by GitHub Pages and used offline. */
const fs = require('node:fs');
const modules = ['art','shell','access','system','security','scripts','network','envelope','hosts','manual','inspector','inspectorView','basics','os','sis','practice','assessment','examFiles','examAdmin','examAccess','examDefence','examView','experiments','workshops','labOS','labSIS','labFiles','labIntro','labService','labAccounts','labJournal','labPipes','labBaseline','labPackages','labHosts','labConditions','labInheritance','labEvidence','labRules','workView','submissions','teacher','app'];
const scripts = modules.map(m => {
  const js = fs.readFileSync(__dirname+'/src/'+m+'.js','utf8');
  if (/<\/script/i.test(js)) throw Error(m+' contains embedded script terminator');
  new (require('node:vm').Script)(js,{filename:m+'.js'});
  return '<script>\n'+js+'\n</script>';
}).join('\n');
const css = fs.readFileSync(__dirname+'/src/style.css','utf8');
const page = `<!doctype html>
<html lang="hr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#6350cf">
<meta name="description" content="Vježbaj Linux u pregledniku. Osnove terminala, administracija sustava i sigurnost kroz praktične zadatke.">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>Linux Akademija</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23222336' rx='6'/%3E%3Cpath d='M6 9l7 7-7 7m10 0h9' stroke='%237bf9c5' stroke-width='3' fill='none'/%3E%3C/svg%3E">
<style>\n${css}\n</style>
</head>
<body>
<header id="top"></header>
<main id="main"></main>
<dialog id="modal"></dialog>
<div id="toast" role="status" hidden></div>
<noscript>Uključi JavaScript za pokretanje Linux Akademije.</noscript>
${scripts}
</body>
</html>\n`;
fs.writeFileSync(__dirname+'/index.html',page);
console.log('Linux Akademija • index.html • '+Buffer.byteLength(page)+' B');
