/* 守護神殿退出/結算檢查（照元氣騎士經典守護神殿）：
   暫停回小屋＝暫離可繼續、不結算；回小屋不想繼續可在傳送門放棄並結算（先確認、取消保留），暫停也可放棄/重新開始先確認；倒下/星核石破/主動放棄跳總結算且星屑只發一次。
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

/* 4) 回小屋不想繼續：傳送門選放棄 -> 再確認；取消保留，確定才結算 */
{
  const page=await page0();
  const r=await page.evaluate(()=>{
    const g=window.__game;g.startEndless();
    g.shrine.wave=7;g.shrine.completed=6;g.player.coins=321;
    const before=g.metaStardust();
    g.setPause(true);document.getElementById('btnHome').click();
    const spot=g.lobbySpots().find(x=>x.kind==='lobbyEndless');
    g.player.x=spot.x;g.player.y=spot.y;g.doPickup();
    const choice={title:document.getElementById('confirmTitle').textContent,
      ok:document.getElementById('btnConfirmOk').textContent,
      alt:document.getElementById('btnConfirmAlt').textContent,
      altHidden:document.getElementById('btnConfirmAlt').hidden};
    document.getElementById('btnConfirmAlt').click();
    const confirmTitle=document.getElementById('confirmTitle').textContent;
    document.getElementById('btnConfirmCancel').click();
    const keptAfterCancel=!!g.shrineSuspend&&g.metaStardust()===before;
    g.doPickup();
    document.getElementById('btnConfirmAlt').click();
    document.getElementById('btnConfirmOk').click();
    return {before,choice,confirmTitle,keptAfterCancel,
      suspendAfter:!!g.shrineSuspend,reason:g.shrine&&g.shrine.defeatReason};
  });
  await page.waitForTimeout(1000);
  const end=await page.evaluate(()=>{
    const on=document.getElementById('scrEnd').classList.contains('on');
    const title=document.getElementById('endTitle').textContent;
    const text=document.getElementById('endText').textContent;
    const dust=document.getElementById('endStardust').textContent;
    const after=window.__game.metaStardust();
    document.getElementById('btnEndHome').click();
    const label=(window.__game.lobbySpots().find(x=>x.kind==='lobbyEndless')||{}).label||'';
    return {on,title,text,dust,after,label};
  });
  checks.lobbyAbandonChoice=r.choice.title.includes('繼續守護')&&r.choice.ok.includes('繼續')
    &&r.choice.alt.includes('放棄')&&!r.choice.altHidden&&r.confirmTitle.includes('放棄');
  checks.lobbyAbandonCancelKeeps=r.keptAfterCancel;
  checks.lobbyAbandonSettles=!r.suspendAfter&&r.reason==='abandon'&&end.on&&end.title.includes('結算')
    &&end.text.includes('主動放棄')&&end.dust.includes('星屑結算')&&end.after>r.before
    &&!end.label.includes('繼續守護');
  await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/303-shrine-abandon-lobby-phone.png'});
  await page.close();
}
/* 5) 暫停重新開始/放棄：都先確認，取消回暫停不丟進度 */
{
  const page=await page0();
  const r=await page.evaluate(()=>{
    const g=window.__game;g.startEndless();
    g.shrine.wave=9;g.shrine.completed=8;g.player.coins=180;
    const before=g.metaStardust();
    g.setPause(true);
    const abandonVisible=!document.getElementById('btnAbandonShrine').hidden;
    document.getElementById('btnRestart').click();
    const restartTitle=document.getElementById('confirmTitle').textContent;
    document.getElementById('btnConfirmCancel').click();
    const backToPause=g.state==='pause'&&document.getElementById('scrPause').classList.contains('on')
      &&g.shrine.wave===9&&g.metaStardust()===before;
    document.getElementById('btnAbandonShrine').click();
    const abandonTitle=document.getElementById('confirmTitle').textContent;
    document.getElementById('btnConfirmOk').click();
    return {before,abandonVisible,restartTitle,backToPause,abandonTitle,
      reason:g.shrine&&g.shrine.defeatReason};
  });
  await page.waitForTimeout(1000);
  const end=await page.evaluate(()=>({on:document.getElementById('scrEnd').classList.contains('on'),
    text:document.getElementById('endText').textContent,
    after:window.__game.metaStardust()}));
  checks.pauseAbandonVisible=r.abandonVisible&&r.restartTitle.includes('重新開始')
    &&r.abandonTitle.includes('放棄');
  checks.pauseAbandonCancelKeeps=r.backToPause;
  checks.pauseAbandonSettles=r.reason==='abandon'&&end.on&&end.text.includes('主動放棄')&&end.after>r.before;
  await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/304-shrine-abandon-pause-phone.png'});
  await page.close();
}

console.log(JSON.stringify({checks,errs},null,1));
await browser.close();
if(errs.length||Object.values(checks).some(v=>!v))process.exit(1);
