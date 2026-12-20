// usage: node dev/frames.cjs out_prefix t1,t2,... [q]  → renders frames in render mode & saves contact sheet
const { chromium } = require('playwright');
(async()=>{const [pre,ts,q]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('console',m=>{if(m.type()==='error')console.log('[page]',m.text())});p.on('pageerror',e=>console.log('[pageerror]',e.message));
await p.goto('http://localhost:5173/index.html?render=1');
await p.waitForFunction('window.FILM && (window.FILM.ready||window.FILM.error)',{timeout:300000});
const err=await p.evaluate('window.FILM.error');if(err){console.log(err);process.exit(1);}
const fs=require('fs');
for(const t of ts.split(',')){const t0=Date.now();const b64=await p.evaluate(f=>window.FILM.capture(f),Math.round(+t*30));
fs.writeFileSync(`${pre}_${t}.png`,Buffer.from(b64,'base64'));const info=await p.evaluate('window.FILM.info()');console.log(t,'ms',Date.now()-t0,JSON.stringify(info));}
await b.close();})();
