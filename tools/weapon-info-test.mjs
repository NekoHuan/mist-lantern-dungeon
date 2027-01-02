/* 武器資訊照元氣騎士參數種類：威力/耗能/暴擊加成/散布，不顯示射速、不硬加材料消耗；
   地上/商店/暫停/測試頁共用 weaponInfo，雙持說明為兩手各拿一把 */
import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href+'?lab=i3067cc5apd9bx');
await page.waitForTimeout(800);
const r=await page.evaluate(()=>{
  const infos=Object.values(__game.WEAPONS).map(w=>__game.weaponInfo(w));
  return {infos,
    picker:[...document.querySelectorAll('#testGrid .testInfo')].map(e=>e.textContent),
    dual:__game.SKILLS.dual.name+' '+__game.SKILLS.dual.desc,
    knight:__game.CHARACTERS.knight.desc};
});
const bad=r.infos.filter(s=>!/威力 .+ · 耗能 \d+ · 暴擊 \+\d+(～\d+)?% · 散布 ±\d+(～\d+)?°$/.test(s)||/射速|材料/.test(s));
console.log(JSON.stringify({sample:r.infos.slice(0,3),pickerCount:r.picker.length,dual:r.dual,knight:r.knight,bad},null,1));
if(r.infos.length!==40||bad.length)errs.push('weaponInfo format');
if(r.picker.length!==40||r.picker.some(s=>!/威力/.test(s)||/射速/.test(s)))errs.push('test picker info');
if(!r.dual.includes('兩手各拿一把')||/雙倍射速|雙持連射/.test(r.dual+r.knight))errs.push('dual desc');
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/287-weapon-info-test-phone.png'});
await browser.close();
if(errs.length){console.log('FAILED',errs);process.exit(1)}
console.log('weapon-info-test OK');
