const { chromium } = require('playwright');
(async()=>{const [t,code]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('[pageerror]',e.message));
await p.goto('http://localhost:5173/index.html?render=1');
await p.waitForFunction('window.FILM && (window.FILM.ready||window.FILM.error)',{timeout:300000});
console.log(await p.evaluate(`(async()=>{const f=window.FILM.renderAt(${t});${code}})()`));
await b.close();})();
