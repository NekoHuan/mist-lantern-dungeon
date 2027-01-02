import {chromium} from 'playwright-core';
import {readFileSync} from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const errs=[];
const base=new URL('../index.html',import.meta.url).href;
/* 正常連結：沒有測試入口 */
{
 const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
 page.on('pageerror',e=>errs.push('normal:'+e));
 await page.goto(base);await page.waitForTimeout(600);
 const r=await page.evaluate(()=>({testMode:__game.testMode,title:document.title,
   appleTitle:document.getElementById('appleTitle').content,
   favicon:document.getElementById('favicon').getAttribute('href'),
   appleIcon:document.getElementById('appleIcon').getAttribute('href').slice(0,30),
   manifest:document.getElementById('manifestLink').getAttribute('href'),
   btn:getComputedStyle(document.getElementById('btnTestWeapons')).display,
   picker:document.getElementById('scrTest').classList.contains('on')}));
 console.log('normal',JSON.stringify(r));
 if(r.testMode||r.btn!=='none'||r.picker||r.title!=='霧燈地牢'||r.appleTitle!=='霧燈地牢'||r.favicon!=='icon.svg'||!r.appleIcon.startsWith('data:image/png')||r.manifest!=='manifest.json')errs.push('normal link branding changed');
 await page.close();
}
/* 隱藏連結：選武器面板 40 把、木樁、能量無限、不寫存檔 */
{
 const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
 page.on('pageerror',e=>errs.push('lab:'+e));
 await page.goto(base+'?lab=i3067cc5apd9bx');await page.waitForTimeout(800);
 const r=await page.evaluate(()=>({testMode:__game.testMode,mode:__game.mode,roomType:__game.roomType,title:document.title,
   appleTitle:document.getElementById('appleTitle').content,
   favicon:document.getElementById('favicon').getAttribute('href'),
   appleIcon:document.getElementById('appleIcon').getAttribute('href').slice(0,30),
   manifest:document.getElementById('manifestLink').getAttribute('href'),
   picker:document.getElementById('scrTest').classList.contains('on'),
   count:document.querySelectorAll('#testGrid .testWep').length,
   dummies:__game.enemies.filter(e=>e.dummy).length,
   save:localStorage.getItem('mistLanternSaveV1')}));
 console.log('lab',JSON.stringify(r));
 if(!r.testMode||r.mode!=='test'||!r.picker||r.count!==40||r.dummies!==4||r.save)errs.push('lab entry');
 if(r.title!=='霧燈地牢・武器測試'||r.appleTitle!=='霧燈地牢・武器測試'||r.favicon!=='icon-test.svg'||!r.appleIcon.startsWith('data:image/png')||r.manifest!=='manifest-test.json')errs.push('lab branding');
 const mf=JSON.parse(readFileSync(new URL('../manifest-test.json',import.meta.url),'utf8'));
 console.log('manifest-test',JSON.stringify({name:mf.name,short_name:mf.short_name,start_url:mf.start_url,icons:mf.icons.map(i=>i.src.slice(0,22))}));
 if(mf.name!=='霧燈地牢・武器測試'||mf.start_url!=='./test.html'||mf.id!=='./test.html'||!mf.icons.some(i=>i.src.startsWith('data:image/png')))errs.push('manifest-test content');
 await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/246-test-picker-branding-phone.png'});
 /* 換冰晶短弓（蓄力）與飛盤刃，射木樁看累計傷害與能量 */
 await page.click('#testGrid .testWep[data-wid="frisbee"]');await page.waitForTimeout(300);
 const shot=await page.evaluate(async()=>{
   const sleep=ms=>new Promise(r=>setTimeout(r,ms));
   __game.player.x=430;__game.player.y=__game.RH/2;
   for(let i=0;i<6;i++){__game.shoot();await sleep(650)}
   return {weapon:__game.player.weapon,dmg:__game.testDmgTotal,
     energy:__game.player.energy,maxEnergy:__game.player.maxEnergy,
     dummies:__game.enemies.filter(e=>e.dummy).length,
     dummyHp:__game.enemies.filter(e=>e.dummy).map(e=>e.hp),
     save:localStorage.getItem('mistLanternSaveV1'),
     records:localStorage.getItem('mistLanternRecordsV1')};
 });
 console.log('shot',JSON.stringify(shot));
 if(shot.weapon!=='frisbee'||shot.dmg<=0||shot.energy!==shot.maxEnergy||shot.dummies!==4||shot.save)errs.push('shoot dummy');
 await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/243-test-room-phone.png'});
 /* 逐把換上 40 把不報錯 */
 const all=await page.evaluate(()=>{
   const ids=Object.keys(__game.WEAPONS);let ok=0;
   for(const id of ids){__game.equipTestWeapon(id);if(__game.player.weapon===id)ok++}
   return {ok,total:ids.length};
 });
 console.log('all',JSON.stringify(all));
 if(all.ok!==40)errs.push('equip all');
 /* 右上選武器重開、X 關閉 */
 await page.click('#btnTestWeapons');await page.waitForTimeout(300);
 const reopen=await page.evaluate(()=>document.getElementById('scrTest').classList.contains('on'));
 await page.click('#scrTest .closeX');await page.waitForTimeout(300);
 const closed=await page.evaluate(()=>({on:document.getElementById('scrTest').classList.contains('on'),state:__game.state}));
 console.log('reopen/close',reopen,JSON.stringify(closed));
 if(!reopen||closed.on||closed.state!=='play')errs.push('picker reopen/close');
 await page.close();
}

/* 獨立 test.html 入口（主畫面情境：網址沒有任何參數）直接進測試房 */
{
 const {createServer}=await import('http');
 const {readFile}=await import('fs/promises');
 const {extname,join}=await import('path');
 const root=new URL('..',import.meta.url).pathname;
 const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.txt':'text/plain'};
 const srv=createServer(async(req,res)=>{try{
   let p=decodeURIComponent(new URL(req.url,'http://x').pathname);if(p==='/')p='/index.html';
   const data=await readFile(join(root,p));
   res.writeHead(200,{'Content-Type':types[extname(p)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
 }catch(e){res.writeHead(404);res.end()}});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const port=srv.address().port;
 const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
 page.on('pageerror',e=>errs.push('test.html:'+e));
 await page.goto('http://127.0.0.1:'+port+'/test.html');await page.waitForTimeout(1200);
 const r=await page.evaluate(()=>({url:location.pathname+location.search,testMode:__game.testMode,mode:__game.mode,
   title:document.title,appleTitle:document.getElementById('appleTitle').content,
   favicon:document.getElementById('favicon').getAttribute('href'),
   manifest:document.getElementById('manifestLink').getAttribute('href'),
   picker:document.getElementById('scrTest').classList.contains('on'),
   count:document.querySelectorAll('#testGrid .testWep').length,
   dummies:__game.enemies.filter(e=>e.dummy).length}));
 console.log('test.html',JSON.stringify(r));
 if(r.url!=='/test.html'||!r.testMode||r.mode!=='test'||!r.picker||r.count!==40||r.dummies!==4)errs.push('test.html entry');
 if(r.title!=='霧燈地牢・武器測試'||r.appleTitle!=='霧燈地牢・武器測試'||r.favicon!=='icon-test.svg'||r.manifest!=='manifest-test.json')errs.push('test.html branding');
 await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/249-test-html-picker-phone.png'});
 /* 同伺服器正常版不受影響 */
 await page.goto('http://127.0.0.1:'+port+'/');await page.waitForTimeout(800);
 const n=await page.evaluate(()=>({testMode:__game.testMode,title:document.title,
   picker:document.getElementById('scrTest').classList.contains('on')}));
 console.log('http normal',JSON.stringify(n));
 if(n.testMode||n.picker||n.title!=='霧燈地牢')errs.push('http normal affected');
 await page.close();srv.close();
}
console.log('errs',errs);await browser.close();if(errs.length)process.exit(1);
