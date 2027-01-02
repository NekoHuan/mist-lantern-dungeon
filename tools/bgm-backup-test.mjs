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
/* 備份 UI 照元氣騎士：主畫面左下齒輪→設定；小屋可走動齒輪改右上不跟搖桿打架，紀錄地窖不放備份 */
await page.evaluate(()=>__game.enterLobby());await page.waitForTimeout(400);
const gear=await page.evaluate(()=>{const b=document.getElementById('btnSettings');
  const r=b.getBoundingClientRect();return {vis:b.style.display!=='none',topRight:r.top<80&&innerWidth-r.right<110,noMute:!document.getElementById('btnMute')}});
await page.click('#btnSettings');await page.waitForTimeout(300);
const ui=await page.evaluate(()=>({settings:document.getElementById('scrSettings').classList.contains('on'),
  copy:!!document.getElementById('btnBackupCopy'),restore:!!document.getElementById('btnBackupRestore'),
  taVisible:document.getElementById('scrRestore').classList.contains('on')}));
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/226-settings-backup-phone.png'});
/* 點還原才跳貼上框；取消不覆蓋 */
await page.evaluate(()=>localStorage.setItem('mistLanternMetaV1',JSON.stringify({stardust:5})));
await page.click('#btnBackupRestore');await page.waitForTimeout(300);
const pasteShown=await page.evaluate(()=>document.getElementById('scrRestore').classList.contains('on'));
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/227-restore-paste-phone.png'});
await page.click('#btnRestoreCancel');await page.waitForTimeout(200);
const afterCancel=await page.evaluate(()=>localStorage.getItem('mistLanternMetaV1'));
/* 貼上有效備份碼確定還原 */
const code2=await page.evaluate(()=>{localStorage.setItem('mistLanternMetaV1',JSON.stringify({stardust:999}));
  const c=__game.makeBackupCode();
  localStorage.setItem('mistLanternMetaV1',JSON.stringify({stardust:5}));return c});
await page.click('#btnBackupRestore');await page.waitForTimeout(200);
await page.fill('#backupCode',code2);
await page.click('#btnRestoreOk');await page.waitForTimeout(300);
const afterRestore=await page.evaluate(()=>localStorage.getItem('mistLanternMetaV1'));
await page.click('#scrSettings .closeX');await page.waitForTimeout(300);
/* 紀錄地窖總覽不再有備份輸入框 */
await page.evaluate(()=>{const s=__game.lobbySpots().find(s=>s.kind==='lobbyRecords');
  __game.player.x=s.x;__game.player.y=s.y+60;__game.snapCam();});
await page.waitForTimeout(300);
await page.evaluate(()=>__game.doPickup());await page.waitForTimeout(400);
await page.click('#recTabs .recTab[data-tab="stats"]');await page.waitForTimeout(300);
const recClean=await page.evaluate(()=>!document.querySelector('#recordsBody textarea')
  &&!document.querySelector('#recordsBody #btnBackupCopy'));
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/228-records-stats-clean-phone.png'});
const checks={lobby:lobby.track==='lobby',dungeon:dungeon.want==='dungeon'&&dungeon.track==='dungeon',
  boss:boss.want==='boss'&&boss.track==='boss',
  backupPrefix:backup.code==='MLD1.',backupOk:backup.ok===true,backupBad:backup.bad===false,
  backupMeta:backup.meta.includes('777'),backupKills:backup.kills===1234,
  gear:gear.vis&&gear.topRight&&gear.noMute,
  ui:ui.settings&&ui.copy&&ui.restore&&!ui.taVisible,pasteShown,recClean,
  afterCancel:afterCancel.includes('"stardust":5'),afterRestore:afterRestore.includes('999')};
console.log(JSON.stringify({checks,lobby,dungeon,boss,backup,errs},null,1));
await browser.close();
if(errs.length||Object.values(checks).some(v=>!v))process.exit(1);
