/* 難度流程檢查：大廳櫃台切換一次、進主線大門不再第二次詢問；
   挑戰照吊炸天通關解鎖、所有傷害+1、Boss 精英型
   用法：node tools/difficulty-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.evaluate(()=>localStorage.clear());
await page.reload();await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(400);
const out={};
/* 未通關：挑戰鎖定，櫃台切不過去，標籤顯示解鎖條件 */
out.locked=await page.evaluate(()=>{
  const spot=__game.lobbySpots().find(s=>s.kind==='lobbyDiff');
  __game.setSelectedDiff('hard');
  return{unlocked:__game.hardUnlocked(),selected:__game.selectedDiff,label:spot.label,
    scrDiff:!!document.getElementById('scrDiff')};
});
await page.evaluate(()=>{const s=__game.lobbySpots().find(s=>s.kind==='lobbyDiff');
  __game.player.x=s.x-150;__game.player.y=s.y+90;__game.snapCam()});
await page.waitForTimeout(900);
await page.evaluate(()=>__game.snapCam());
await page.waitForTimeout(350);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/179-difficulty-locked-lobby.png'});
/* 進主線大門：直接進關，不跳難度畫面 */
out.enterGate=await page.evaluate(async()=>{
  const s=__game.lobbySpots().find(s=>s.kind==='lobbyMain');
  __game.player.x=s.x;__game.player.y=s.y+60;__game.snapCam();
  await new Promise(r=>setTimeout(r,250));
  __game.doPickup();
  await new Promise(r=>setTimeout(r,400));
  return{roomType:__game.roomType,difficulty:__game.difficulty,selected:__game.selectedDiff,
    scrDiff:!!document.getElementById('scrDiff'),state:__game.state};
});
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/180-enter-gate-no-diff-ask.png'});
/* 已通關紀錄：自動解鎖，櫃台可切挑戰，進門沿用挑戰 */
await page.evaluate(()=>{localStorage.setItem('mistLanternRecordsV1',
  JSON.stringify({kills:10,clears:1,charClears:{}}))});
await page.reload();await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(400);
out.unlocked=await page.evaluate(async()=>{
  const before={unlocked:__game.hardUnlocked(),
    label:__game.lobbySpots().find(s=>s.kind==='lobbyDiff').label};
  const c=__game.lobbySpots().find(s=>s.kind==='lobbyDiff');
  __game.player.x=c.x;__game.player.y=c.y+60;__game.snapCam();
  await new Promise(r=>setTimeout(r,250));__game.doPickup();
  const afterToggle=__game.selectedDiff;
  const g=__game.lobbySpots().find(s=>s.kind==='lobbyMain');
  /* 等互動冷卻0.8秒遊戲時間過去（headless幀率低，遊戲時間比真實時間慢）：
     重試到確認框出現或已進關為止，避免慢幀時誤判大門沒反應 */
  for(let i=0;i<24;i++){
    __game.player.x=g.x;__game.player.y=g.y+60;__game.snapCam();
    await new Promise(r=>setTimeout(r,250));__game.doPickup();
    if(document.getElementById('scrConfirm').classList.contains('on')||__game.roomType!=='lobby')break;
  }
  return{...before,afterToggle,confirm:document.getElementById('scrConfirm').classList.contains('on')};
});
/* 有進行中存檔：主線大門先確認覆蓋，確定才進關（難度仍不第二次詢問） */
if(out.unlocked.confirm){await page.click('#btnConfirmOk');await page.waitForTimeout(500)}
out.unlocked={...out.unlocked,...await page.evaluate(()=>({roomType:__game.roomType,difficulty:__game.difficulty}))};
/* 挑戰所有傷害 +1：基礎 1 點打掉護盾 2；Boss 精英型 */
out.hardRules=await page.evaluate(()=>{
  const p=__game.player;p.shield=6;p.maxShield=6;p.hp=p.maxHp;p.invuln=0;p.dashT=0;
  __game.hurtPlayer(1,p.x-50,p.y);
  const shieldAfter=p.shield;
  __game.enemies.length=0;
  const boss=__game.spawnFoe('boss',__game.W/2,200);
  return{shieldAfter,bossElite:boss.elite,bossHp:boss.maxHp};
});
out.errs=errs;
out.ok=errs.length===0
  &&out.locked.unlocked===false&&out.locked.selected==='normal'
  &&out.locked.label.includes('通關一次解鎖')&&out.locked.scrDiff===false
  &&out.enterGate.roomType!=='lobby'&&out.enterGate.difficulty==='normal'
  &&out.enterGate.scrDiff===false
  &&out.unlocked.unlocked===true&&out.unlocked.afterToggle==='hard'
  &&out.unlocked.roomType!=='lobby'&&out.unlocked.difficulty==='hard'
  &&out.hardRules.shieldAfter===4&&out.hardRules.bossElite===true;
console.log(JSON.stringify(out,null,1));
await browser.close();
process.exit(out.ok?0:1);
