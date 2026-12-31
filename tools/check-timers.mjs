/* 自動檢查：觸發震屏+浮字後必衰減歸零/必消失（2026-12-30 震動拖尾 bug 防重演）
   用法：npm i playwright-core 後 node tools/check-timers.mjs [chromium路徑] */
import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
/* 重複函式定義檢查（2026-12-31 HUD/結算等 6 函式各兩份、後者蓋前者致連戰評級從未生效，防重演） */
{
  const files=['../index.html','../js/effects.js','../js/characters.js','../js/records.js',
    '../js/meta.js','../js/weapons.js','../js/skills.js','../js/talents.js','../js/enemies.js'];
  const seen=new Map(),dups=[];
  for(const f of files){
    const src=readFileSync(new URL(f,import.meta.url),'utf8');
    for(const m of src.matchAll(/^\s*function\s+([A-Za-z0-9_$]+)\s*\(/gm)){
      if(seen.has(m[1]))dups.push(m[1]+' ('+seen.get(m[1])+' + '+f+')');
      else seen.set(m[1],f);
    }
  }
  if(dups.length){console.log(JSON.stringify({dupFunctions:dups,ok:false},null,1));process.exit(1)}
}
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(400);
const lobby=await page.evaluate(()=>({shake:__game.shake,pauseBtn:getComputedStyle(document.getElementById('btnPause')).display}));
await page.evaluate(()=>__game.setAtk(true));await page.waitForTimeout(700);
const lobbyFire=await page.evaluate(()=>__game.shake);
await page.evaluate(()=>{__game.setAtk(false);__game.startBossRush('normal')});
await page.waitForTimeout(1600);
await page.evaluate(()=>{__game.player.hp=99;__game.player.maxHp=99;__game.setAtk(true)});
await page.waitForTimeout(4000);
const during=await page.evaluate(()=>({floats:__game.floats.length,parts:__game.parts.length}));
await page.evaluate(()=>{__game.setAtk(false);__game.enemies.length=0;__game.eBullets.length=0}); /* 清場後不再有新觸發，驗衰減歸零 */
await page.waitForTimeout(1500);
const after=await page.evaluate(()=>({shake:__game.shake,floats:__game.floats.length,parts:__game.parts.length}));
await browser.close();
const ok=lobby.shake===0&&lobby.pauseBtn==='none'&&lobbyFire===0
  &&during.floats<=25&&during.parts<=260
  &&after.shake===0&&after.floats===0&&errs.length===0;
console.log(JSON.stringify({lobby,lobbyFire,during,after,errs,ok},null,1));
process.exit(ok?0:1);
