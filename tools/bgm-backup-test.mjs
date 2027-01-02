/* 背景音樂三段切換＋存檔備份碼＋Boss血條效能檢查 */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const errs=[];const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);
await page.click('#btnEnter');await page.waitForTimeout(600);
const lobby=await page.evaluate(()=>({track:__game.bgmTrack,want:__game.desiredBgm()}));
await page.evaluate(()=>__game.start());await page.waitForTimeout(600);
const dungeon=await page.evaluate(()=>({track:__game.bgmTrack,want:__game.desiredBgm(),room:__game.roomType}));
await page.evaluate(()=>__game.spawnFoe(__game.bossOf(1).type,__game.RW/2,__game.RH/2));await page.waitForTimeout(800);
const boss=await page.evaluate(()=>({track:__game.bgmTrack,want:__game.desiredBgm(),foes:__game.enemies.map(e=>e.type)}));
/* 備份碼往返 */
const backup=await page.evaluate(()=>{
  localStorage.setItem('mistLanternMetaV1',JSON.stringify({stardust:777}));
  localStorage.setItem('mistLanternRecordsV1',JSON.stringify({kills:1234,clears:2}));
  const code=__game.makeBackupCode();
  localStorage.setItem('mistLanternMetaV1',JSON.stringify({stardust:1}));
  localStorage.removeItem('mistLanternRecordsV1');
  const ok=__game.applyBackupCode(code);
  const bad=__game.applyBackupCode('MLD1.garbage');
  return {code:code.slice(0,5),ok,bad,meta:localStorage.getItem('mistLanternMetaV1'),
    kills:__game.loadRecords().kills};
});
/* 備份 UI 在總覽頁籤 */
await page.evaluate(()=>__game.enterLobby());await page.waitForTimeout(400);
await page.evaluate(()=>{const s=__game.lobbySpots().find(s=>s.kind==='lobbyRecords');
  __game.player.x=s.x;__game.player.y=s.y+60;__game.snapCam();});
await page.waitForTimeout(300);
await page.evaluate(()=>__game.doPickup());await page.waitForTimeout(400);
await page.click('#recTabs .recTab[data-tab="stats"]');await page.waitForTimeout(300);
const ui=await page.evaluate(()=>({ta:!!document.getElementById('backupCode'),
  copy:!!document.getElementById('btnBackupCopy'),restore:!!document.getElementById('btnBackupRestore')}));
await page.click('#btnBackupCopy');await page.waitForTimeout(300);
const copied=await page.evaluate(()=>document.getElementById('backupCode').value.slice(0,5));
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/225-backup-stats-phone.png'});
/* 還原先確認：點還原跳確認框，取消不覆蓋 */
await page.evaluate(()=>localStorage.setItem('mistLanternMetaV1',JSON.stringify({stardust:5})));
await page.click('#btnBackupRestore');await page.waitForTimeout(300);
const confirmShown=await page.evaluate(()=>document.getElementById('scrConfirm').classList.contains('on'));
await page.click('#btnConfirmCancel');await page.waitForTimeout(200);
const afterCancel=await page.evaluate(()=>localStorage.getItem('mistLanternMetaV1'));
const checks={lobby:lobby.track==='lobby',dungeon:dungeon.want==='dungeon'&&dungeon.track==='dungeon',
  boss:boss.want==='boss'&&boss.track==='boss',
  backupPrefix:backup.code==='MLD1.',backupOk:backup.ok===true,backupBad:backup.bad===false,
  backupMeta:backup.meta.includes('777'),backupKills:backup.kills===1234,
  ui:ui.ta&&ui.copy&&ui.restore,copied:copied==='MLD1.',
  confirmShown,afterCancel:afterCancel.includes('"stardust":5')};
console.log(JSON.stringify({checks,lobby,dungeon,boss,backup,errs},null,1));
await browser.close();
if(errs.length||Object.values(checks).some(v=>!v))process.exit(1);
