/* 武器圖鑑圖示檢查：39 把完整置中留邊、不裁切（照元氣騎士地窖陳列）
   用法：node tools/weapon-icon-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[];
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);
await page.evaluate(()=>{
  const seen={};for(const id of __game.WEAPON_POOL)seen[id]=true;
  localStorage.setItem('mistLanternRecordsV1',JSON.stringify({kills:707,clears:1,charClears:{knight:1},weaponsSeen:seen}));
});
await page.reload();await page.waitForTimeout(600);
await page.click('#btnEnter');await page.waitForTimeout(400);
await page.evaluate(()=>{const s=__game.lobbySpots().find(s=>s.kind==='lobbyRecords');
  __game.player.x=s.x;__game.player.y=s.y+60;__game.snapCam();});
await page.waitForTimeout(400);
await page.evaluate(()=>__game.doPickup());
await page.waitForTimeout(500);
await page.click('#recTabs .recTab[data-tab="weapons"]');
await page.waitForTimeout(400);
const out=await page.evaluate(()=>[...document.querySelectorAll('#recWepGrid .recWep')].map(card=>{
  const cv=card.querySelector('canvas'),g=cv.getContext('2d');
  const img=g.getImageData(0,0,cv.width,cv.height).data;
  let x0=cv.width,y0=cv.height,x1=-1,y1=-1;
  for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++)
    if(img[(y*cv.width+x)*4+3]>8){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  return {id:card.dataset.wid,name:card.querySelector('b').textContent,
    margins:[x0,y0,cv.width-1-x1,cv.height-1-y1],
    centerOff:[Math.round(((x0+x1)/2-cv.width/2)*10)/10,Math.round(((y0+y1)/2-cv.height/2)*10)/10]};
}));
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/221-weapon-icons-phone.png'});
const bad=out.filter(w=>w.margins.some(m=>m<6)||Math.abs(w.centerOff[0])>2||Math.abs(w.centerOff[1])>2);
console.log(JSON.stringify({count:out.length,bad,errs,
  minMargin:Math.min(...out.flatMap(w=>w.margins))},null,1));
await browser.close();
if(errs.length||out.length!==39||bad.length)process.exit(1);
