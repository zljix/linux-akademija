/* Hand-drawn sprites. All coordinates use the same integer grid. */
(function(){
'use strict';
const colors={K:'#191932',D:'#312d59',B:'#494472',V:'#7360c3',P:'#a393ff',L:'#cec5ff',W:'#fff',I:'#efecff',Y:'#ffb329',O:'#ee7222',A:'#ffdf4f',F:'#fff199',T:'#33d1a1',G:'#28aa8a',M:'#7bf9c5',R:'#d34c37',S:'#5752ad',U:'#4384ec',C:'#80cffb',N:'#2356ae'};
const col=c=>colors[c]||c;
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+col(c)+'"/>';
const path=(d,c)=>'<path d="'+d+'" fill="'+col(c)+'"/>';
const g=(x,y,s,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+s+'</g>';
const svg=(w,h,s)=>'<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" shape-rendering="crispEdges">'+s+'</svg>';
function sprite(rows){
 return rows.map((row,y)=>Array.from(row.matchAll(/([A-Z])\1*/g),m=>rect(m.index,y,m[0].length,1,m[1])).join('')).join('');
}
const bird=sprite([
'            KKKKKKKK',
'          KKBBBBBBDDKK',
'        KKBBBDDDDDDDDDKK',
'       KBBBDDDDDDDDDDDDDK',
'      KBBBDDDDDDDDDDDDDDDK',
'      KBDDDDDDDDDDDDDDDDDK',
'     KBDDDDWWWWWDDDWWWWDDDK',
'     KBDDDWWWWWWWDDWWWWWDDK',
'     KDDDWWWWWWWWWWWWWWWWDK',
'     KDDDWWWWKKWWWWWWKKWWDK',
'     KDDDWWWWKKWWWWWWKKWWDK',
'     KDDDWWWWKKWWWWWWKKWWDK',
'     KDDDWWWWWWWYYYYWWWWWDK',
'     KDDDIWWWWWYAAAAYWWWWDK',
'    KDDDDIIWWWWWYOOYWWWWWDDK',
'    KDDDDDIWWWWWWWWWWWWWIDDK',
'   KDDDDDDIIWWWWWWWWWWWIIKKDK',
'   KDDDKDIIWWWWWWWWWWWWWIKKDK',
'  KDDDKDIIWWWWWWWWWWWWWWWWKKDK',
'  KDDKKDIIWWWWWWWWWWWWWWWWIKDK',
' KDDKKDIIWWWWWWWWWWWWWWWWWIKKDK',
' KDDKKDIIWWWWWWWWWWWWWWWWWWKKDK',
' KDKKDIIIWWWWWWWWWWWWWWWWWWIKKK',
' KKKKDIIIWWWWWWWWWWWWWWWWWWIKK',
'    KDIIIWWWWWWWWWWWWWWWWWWIKK',
'    KKDIIIWWWWWWWWWWWWWWWWIIKK',
'    KKDIIIIWWWWWWWWWWWWWWIIIKK',
'    KKKDDIIIWWWWWWWWWWWIIIIKKK',
'     KKKDDIIIIIIWWWWIIIIIIKKK',
'     KKOOOKDDIIIIIIIIIIKKOOKK',
'    KOYAAAYOKKKKKKKKKKOYAAAYOK',
'   KOYAAAAAYOKKKKKKKKOYAAAAAYOK',
'   KYYYYYYYYYK       KYYYYYYYYK',
'    KKKKKKKKK         KKKKKKKK']);
const pc=path('M2 4H24V5H25V21H1V5H2Z','D')+rect(2,5,22,14,'B')+rect(3,6,20,12,'K')+rect(3,6,20,1,'D')+path('M6 9h2v1h1v1h1v2H9v1H8v1H6v-2h1v-2H6zM12 14h6v1h-6Z','M')+rect(1,19,24,1,'P')+rect(11,21,4,2,'D')+rect(8,23,10,1,'D');
function server(y){return g(0,y,rect(2,0,22,8,'D')+rect(3,1,20,6,'U')+rect(3,1,20,1,'C')+rect(4,3,18,3,'N')+rect(5,3,2,2,'M')+rect(9,4,1,1,'C')+rect(12,4,1,1,'C')+rect(17,4,4,1,'C'))}
const racks=path('M2 8h1V7h1V6h1V5h1V4h14v1h1v1h1v1h1v1h1v2H2Z','D')+path('M4 8h1V7h1V6h1V5h12v1h1v1h1v1h1v1H4Z','C')+server(8)+server(15)+rect(4,23,3,1,'D')+rect(19,23,3,1,'D');
const shield=path('M12 1h2v1h3v1h3v1h4v11h-1v2h-1v2h-2v2h-2v1h-2v1h-2v2h-2v-1h-2v-1H8v-2H6v-2H4v-2H3v-2H2V4h4V3h3V2h3Z','D')+path('M12 3h2v1h3v1h3v1h2v9h-1v2h-2v2h-2v1h-2v1h-1v1h-2v-1h-2v-1H9v-1H7v-2H5v-2H4V6h2V5h3V4h3Z','O')+path('M12 3h1v19h-1v-1h-2v-1H9v-1H7v-2H5v-2H4V6h2V5h3V4h3Z','Y')+rect(10,9,6,6,'D')+rect(11,8,4,2,'D')+rect(11,10,4,3,'Y')+rect(8,12,10,6,'D')+rect(9,13,8,4,'F')+rect(12,14,2,2,'D');
const consoleArt=path('M0 19H8V17H10V12H11V7H12V2H13V1H39V2H40V6H39V11H38V16H37V21H36V22H1V21H0Z','K')+path('M10 19v-2h1v-5h1V7h1V3h1V2h25v4h-1v5h-1v5h-1v3Z','V')+path('M12 19v-4h1v-5h1V5h1V3h23v3h-1v5h-1v5h-1v3Z','B')+path('M13 18v-3h1v-5h1V5h1V4h21v2h-1v5h-1v5h-1v2Z','D')+rect(1,20,34,1,'B')+rect(2,20,7,1,'L')+rect(12,20,20,1,'V')+path('M20 8h2v1h1v1h1v2h-1v1h-1v1h-2v-2h1v-2h-1zM25 13h5v1h-5z','M');
const cloud=path('M0 10h3V8h4V5h5V3h3V1h9v2h4v3h5v2h4v2h6v2H0Z','#ffffff92')+rect(7,13,15,1,'#ffffff8a');
const spark=(x,y,c='W')=>rect(x-2,y,5,1,c)+rect(x,y-2,1,5,c);
function pine(x,y,c,b){return g(x,y, path('M4 0h1v2h1v2h1v2h1v1H7v2h1v2h1v1H7v2h1v1h1v2H0v-2h1v-1h1v-2H0v-1h1V9h1V7H1V6h1V4h1V2h1Z',c)+rect(4,17,1,3,b)+path('M4 5h1v3h1v3H5v2h1v2h1v2H4Z',b))}
function grass(x,y){return g(x,y,path('M0 1h1v1h1v2h1V0h1v4h1V2h2v1H6v2H0Z','G')+rect(0,1,1,1,'M')+rect(3,0,1,2,'M'))}
function ledge(x,y,w,h){
 let z=rect(1,2,w-2,h,'#39306b')+rect(0,1,w,4,'#423574')+rect(1,0,w-2,4,'G')+rect(2,0,w-4,2,'M');
 for(let i=2;i<w-3;i+=4){
  const n=(i*17+Math.floor(i/5))%7;
  z+=rect(i,5,4,Math.min(h-4,n+3),n<3?'V':'S')+rect(i,3,2,n%4+1,'G')+rect(i,1,2,n%2+1,'T');
  if(n%2) z+=rect(i+1,7,2,2,'B');
 }return g(x,y,z);
}
function scene(){
 let s=g(14,11,cloud,.9)+g(119,4,cloud,.65)+g(153,24,cloud,.8)+g(55,21,cloud,.48);
 for(let [x,y,c] of [[11,33],[64,14,'#9682fc'],[45,38],[109,9],[135,25],[156,13,'#9785f8'],[26,54,'#9785f8'],[124,45,'#9785f8'],[173,47]])s+=spark(x,y,c);
 for(let i=0;i<34;i++)s+=rect(i*31%179,i*17%65+5,1,1,i%3?'W':'#b59efe');
 // Distant terraced mountains and violet pine silhouettes.
 s+=path('M0 80v-4h18v-4h9v-4h8v-5h6v-5h5v-5h4v-3h6v4h4v4h5v5h9v6h23v-5h13v-3h22v-6h10v-4h5v-5h6v-4h6v4h6v5h4v4h7v3h8v22Z','#c7b9ff');
 for(let i=0;i<9;i++)s+=pine(144+i*5,60-(i*7%11),'#aa9af4','#9d8ded');
 s+=g(31,35,pine(1,0,'#8879d7','#6957b3')+pine(9,5,'#9886e9','#7e6dcc')+ledge(-2,20,22,7),.67);
 s+=g(140,12,pine(1,0,'#58cfac','#319a96')+ledge(-4,19,17,7),.72);
 s+=pine(57,42,'#8166da','#614fb5')+pine(63,47,'#9b83ee','#7057c4')+pine(130,38,'#4fc4a5','#358d8a')+pine(137,46,'#78dbb7','#33a68a');
 s+=ledge(48,64,100,18)+ledge(146,69,38,12)+ledge(25,75,38,10)+rect(68,65,57,2,'#36928d')+rect(72,66,50,1,'#345a73');
 for(let x of [51,60,125,133,140])s+=grass(x,60);
 s+=g(64,14,bird,1.5)+g(84,38,consoleArt,1.32);
 const flower=rect(2,2,1,4,'G')+rect(1,0,3,3,'W')+rect(0,1,5,1,'W')+rect(2,1,1,1,'Y');
 s+=g(55,59,flower)+g(129,58,flower)+g(144,60,flower,.7)+g(158,64,flower)+grass(163,65);
 return svg(180,80,s);
}
globalThis.Art={logo:svg(32,34,bird),banner:scene(),tracks:[pc,racks,shield].map(s=>svg(26,26,s))};
})();
