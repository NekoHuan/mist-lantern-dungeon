/* 成就系統檢查：81成就分類/10隱藏???/追蹤統計/星屑獎勵、固定面板
   用法：node tools/achievement-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[];const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(700);
const out=await page.evaluate(()=>{
  const checks={};
  checks.milestoneCount=RECORD_MILESTONES.length;
  checks.allRewarded=RECORD_MILESTONES.every(m=>milestoneReward(m.id)>0);
  checks.hiddenCount=RECORD_MILESTONES.filter(m=>m.hidden).length;
  checks.cats=[...new Set(RECORD_MILESTONES.map(m=>m.cat))];
  checks.uniqueIds=new Set(RECORD_MILESTONES.map(m=>m.id)).size===RECORD_MILESTONES.length;
  // 武器收集+稀有度
  for(const id of WEAPON_POOL)recordWeapon(id,WEAPONS[id].rarity);
  let r=loadRecords();
  checks.weaponsSeen=Object.keys(r.weaponsSeen).length;
  checks.raritiesSeen=Object.keys(r.raritiesSeen).length;
  checks.bestRarity=r.bestRarity;
  for(const id of STATUE_IDS)recordStatue(id);
  recordModeClear('hard');recordModeClear('daily');recordModeClear('rush');
  recordStat('eliteKills',50);recordStat('bossKills',10);recordStat('skillUses',100);
  recordStat('statueTriggers',50);recordStat('shopBuys',10);recordStat('gachaRolls',10);
  recordStat('chestsOpened',25);recordStat('cratesBroken',100);recordTypeKill('melee');
  recordBest('endlessWave',20);recordBest('coinsHeld',300);recordFlag('speed20');
  for(const t of TALENTS)recordTalent(t.id);
  r=loadRecords();
  checks.statuesSeen=Object.keys(r.statuesSeen).length;
  checks.modeClears=[r.hardClears,r.dailyClears,r.rushClears];
  const before=metaStardust();
  const got=claimMilestones(r,RECORD_MILESTONES);
  checks.claimed=got.map(g=>g.name);
  checks.stardustGain=metaStardust()-before;
  checks.claimOnce=claimMilestones(r,RECORD_MILESTONES).length===0;
  return checks;
});
await page.click('#btnEnter');await page.waitForTimeout(400);
await page.evaluate(()=>{const s=__game.lobbySpots().find(s=>s.kind==='lobbyRecords');
  __game.player.x=s.x;__game.player.y=s.y+60;__game.snapCam();});
await page.waitForTimeout(400);
await page.evaluate(()=>__game.doPickup());await page.waitForTimeout(500);
const panel={};
for(const tab of ['ach','chars','stats']){
  await page.click(`#recTabs .recTab[data-tab="${tab}"]`);await page.waitForTimeout(300);
  panel[tab]=await page.evaluate(()=>{
    const r=sel=>{const b=document.querySelector(sel).getBoundingClientRect();
      return [b.x,b.y,b.width,b.height].map(v=>Math.round(v*10)/10)};
    return {title:r('#scrRecords .screenTitle'),tabs:r('#recTabs'),panel:r('#recordsBody'),
      head:r('.recHead'),btn:r('#btnRecordsClose'),
      cards:document.querySelectorAll('#recordsBody .recCard').length,
      secretCards:document.querySelectorAll('#recordsBody .recCard.secret').length,
      secretText:[...document.querySelectorAll('#recordsBody .recCard.secret')].map(c=>c.textContent).join('|'),
      truncated:[...document.querySelectorAll('#recordsBody .recCard')].filter(c=>c.scrollWidth>c.clientWidth+1||c.scrollHeight>c.clientHeight+1).length};
  });
  if(tab==='ach')await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/201-achievements-81.png'});
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const panelFixed=['title','tabs','panel','head','btn'].every(k=>same(panel.ach[k],panel.chars[k])&&same(panel.ach[k],panel.stats[k]));
console.log(JSON.stringify({out,panel,panelFixed,errs},null,1));
await browser.close();
const secretOk=panel.ach.secretCards===10&&panel.ach.secretText.includes('???')&&!panel.ach.secretText.includes('挑戰無傷');
if(errs.length||!panelFixed||out.milestoneCount!==81||out.hiddenCount!==10||!out.uniqueIds||out.weaponsSeen!==39||out.statuesSeen!==10||panel.ach.cards!==81||panel.ach.truncated!==0||!secretOk)process.exit(1);
