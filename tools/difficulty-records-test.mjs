import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[];const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(String(e)));
await page.addInitScript(()=>{localStorage.setItem('mistLanternRecordsV1',JSON.stringify({kills:1500,clears:3,charClears:{knight:3},hardClears:1}))});
await page.goto(new URL('../index.html',import.meta.url).href);await page.waitForTimeout(700);
const out=await page.evaluate(()=>{
  const r=loadRecords();const checks={legacyGold:r.charHardClears.knight,hardClears:r.hardClears};
  recordClear('ranger',false);recordClear('mage',true);recordModeClear('hard');
  for(let i=0;i<5;i++)recordKill(true);
  const r2=loadRecords();checks.ranger=[r2.charClears.ranger,r2.charHardClears.ranger||0];
  checks.mage=[r2.charClears.mage,r2.charHardClears.mage];checks.hardKills=r2.hardKills;
  checks.milestones=RECORD_MILESTONES.filter(m=>m.id.startsWith('hard')).map(m=>[m.id,m.get(r2),m.goal,milestoneReward(m.id)]);
  return checks;
});
await page.click('#btnEnter');await page.waitForTimeout(400);
await page.evaluate(()=>{const s=__game.lobbySpots().find(s=>s.kind==='lobbyRecords');__game.player.x=s.x;__game.player.y=s.y+60;__game.snapCam();});
await page.waitForTimeout(400);await page.evaluate(()=>__game.doPickup());await page.waitForTimeout(500);
const shots={};
for(const tab of ['chars','ach','stats']){
  await page.click(`#recTabs .recTab[data-tab="${tab}"]`);await page.waitForTimeout(300);
  shots[tab]=await page.evaluate(()=>document.querySelector('#recordsBody').innerText.slice(0,1000)
    +(document.querySelector('.recChar.gold')?' 金框':''));
  if(tab==='chars')await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/199-records-chars-difficulty.png'});
  if(tab==='ach')await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/200-records-ach-difficulty.png'});
}
console.log(JSON.stringify({out,shots,errs},null,1));await browser.close();
if(errs.length||out.legacyGold!==1||out.mage[1]!==1||out.hardKills!==5||!shots.chars.includes('金框')||!shots.chars.includes('挑戰 1')||!shots.stats.includes('挑戰通關'))process.exit(1);
