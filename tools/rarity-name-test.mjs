/* 稀有度名稱照元氣騎士只分白/綠/藍/紫/橙/紅六色，不用普通/精良/稀有/史詩/傳說/神話
   用法：node tools/rarity-name-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[];
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);
await page.evaluate(()=>{
  const seen={};Object.keys(__game.WEAPONS).forEach(id=>seen[id]=true);
  localStorage.setItem('mistLanternRecordsV1',JSON.stringify({kills:2351,clears:3,weaponsSeen:seen,bestRarity:5,raritiesSeen:{0:1,1:1,2:1,3:1,4:1,5:1}}));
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
const out=await page.evaluate(()=>({
  names:__game.RARITIES.map(r=>r.name),
  colors:__game.RARITIES.map(r=>r.color),
  cards:[...document.querySelectorAll('#recordsBody .recWep span')].map(e=>e.textContent),
  bodyHasOld:/普通武器|精良武器|稀有武器|史詩武器|傳說武器|神話武器/.test(document.body.innerText),
  achOld:__game.ACHIEVEMENTS?__game.ACHIEVEMENTS.some(a=>/史詩|傳說武器|神話/.test(a.name+a.desc)):null,
}));
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/241-rarity-colors-phone.png'});
const checks={
  names:out.names.join('/')==='白色/綠色/藍色/紫色/橙色/紅色',
  cardsColorOnly:out.cards.length===39&&out.cards.every(t=>/^(白色|綠色|藍色|紫色|橙色|紅色)武器$/.test(t)),
  noOldNames:!out.bodyHasOld,
};
console.log(JSON.stringify({checks,out,errs},null,1));
await browser.close();
if(errs.length||Object.values(checks).some(v=>!v))process.exit(1);
