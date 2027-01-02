/* 守護神殿退出/結算檢查（照元氣騎士經典守護神殿）：
   暫停回小屋＝暫離可繼續、不結算；倒下/星核石破才跳總結算且星屑只發一次。
   用法：node tools/shrine-exit-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[],checks={};
async function page0(){
  const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
  page.on('pageerror',e=>errs.push(String(e)));
  await page.goto(new URL('../index.html',import.meta.url).href);
  await page.waitForTimeout(500);
  await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(500);
  return page;
}
/* 1) 暫停回小屋：不結算、傳送門標繼續、回來進度保留 */
{
  const page=await page0();
  const r=await page.evaluate(()=>{
    const g=window.__game;g.startEndless();
    g.shrine.wave=7;g.shrine.completed=6;g.player.coins=321;
    g.shrine.buildings.push({kind:'turret',x:1600,y:1120,hp:50,maxHp:50,level:1,cd:0,burstLeft:0,burstT:0,ang:0,flash:0,weapon:null});
    const before=g.metaStardust();
    g.setPause(true);
    const homeLabel=document.getElementById('btnHome').textContent;
    document.getElementById('btnHome').click();
    const lobbyLabel=(g.lobbySpots().find(s=>s.kind==='lobbyEndless')||{}).label||'';
    const suspended=!!g.shrineSuspend,afterHome=g.metaStardust();
    const resumed=g.resumeShrine();
    return {before,afterHome,homeLabel,lobbyLabel,suspended,resumed,
      wave:g.shrine&&g.shrine.wave,completed:g.shrine&&g.shrine.completed,
      coins:g.player.coins,buildings:g.shrine&&g.shrine.buildings.length,
      endOn:document.getElementById('scrEnd').classList.contains('on')};
  });
  checks.homeNoSettle=r.before===r.afterHome&&!r.endOn;
  checks.homeLabelResume=r.homeLabel.includes('可繼續守護');
  checks.lobbyLabelContinue=r.lobbyLabel.includes('繼續守護')&&r.lobbyLabel.includes('7');
  checks.resumeKeepsProgress=r.suspended&&r.resumed&&r.wave===7&&r.completed===6&&r.coins===321&&r.buildings===1;
  await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/300-shrine-resume-phone.png'});
  await page.close();
}
/* 2) 星核石破：總結算畫面＋星屑明細 */
{
  const page=await page0();
  await page.evaluate(()=>{const g=window.__game;g.startEndless();
    g.shrine.completed=10;g.shrine.stoneHp=0;g.shrine.defeatReason='stone';g.player.coins=200;g.endGame(false);});
  await page.waitForTimeout(1000);
  const r=await page.evaluate(()=>({on:document.getElementById('scrEnd').classList.contains('on'),
    title:document.getElementById('endTitle').textContent,
    text:document.getElementById('endText').textContent,
    dust:document.getElementById('endStardust').textContent,
    stats:document.getElementById('endStats').textContent}));
  checks.stoneSettlement=r.on&&r.title.includes('結算')&&r.text.includes('星核石')&&r.dust.includes('星屑結算')&&r.stats.includes('守住波次');
  await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/301-shrine-settle-stone-phone.png'});
  await page.close();
}
/* 3) 角色倒下：總結算畫面 */
{
  const page=await page0();
  await page.evaluate(()=>{const g=window.__game;g.startEndless();
    g.shrine.completed=4;g.player.hp=1;g.player.shield=0;g.player.invuln=0;g.hurtPlayer(5,g.player.x+50,g.player.y,{});});
  await page.waitForTimeout(1000);
  const r=await page.evaluate(()=>({on:document.getElementById('scrEnd').classList.contains('on'),
    title:document.getElementById('endTitle').textContent,
    text:document.getElementById('endText').textContent}));
  checks.deathSettlement=r.on&&r.title.includes('結算')&&r.text.includes('倒下');
  await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/302-shrine-settle-death-phone.png'});
  await page.close();
}
console.log(JSON.stringify({checks,errs},null,1));
await browser.close();
if(errs.length||Object.values(checks).some(v=>!v))process.exit(1);
