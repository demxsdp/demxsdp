// usage: node dev/shot.cjs url out.png [w h]
const { chromium } = require('playwright');
(async()=>{const [url,out,w,h]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+(w||1080),height:+(h||1080)}});
p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('[page]',m.text())});p.on('pageerror',e=>console.log('[pageerror]',e.message));
await p.goto(url);await p.waitForFunction('window.done===true',{timeout:120000});
await p.screenshot({path:out});await b.close();})();
