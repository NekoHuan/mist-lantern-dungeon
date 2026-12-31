/* 角色解鎖檢查：預設騎士/未解鎖不可選/購買/技能升級需先解鎖/既有紀錄自動解鎖 */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);await page.waitForTimeout(500);
await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(400);
const out=await page.evaluate(()=>{
  const G=__game,r={};
  r.defaultUnlocked=['knight','ranger','mage'].map(c=>G.charUnlocked(c));
  r.costs=Object.keys(G.CHARACTERS).map(c=>G.charUnlockCost(c));
  localStorage.setItem('mistChar','mage');G.enterLobby();r.lockedFallback=G.player.char;
  r.skillLocked=G.buySkillUp('mage','星紋法師').ok;
  r.poor=G.buyCharUnlock('ranger','霧原遊俠').ok;
  G.addStardust(1000);const before=G.metaStardust();
  r.buy=G.buyCharUnlock('ranger','霧原遊俠');r.spent=before-G.metaStardust();
  r.buyAgain=G.buyCharUnlock('ranger','霧原遊俠').ok;
  localStorage.setItem('mistChar','ranger');G.enterLobby();r.selected=G.player.char;
  recordClear('assassin');r.clearAuto=G.charUnlocked('assassin');
  r.count=G.unlockedCharCount();
  const s=G.lobbySpots().find(x=>x.kind==='lobbyChar'&&x.char==='mage');
  G.player.x=950;G.player.y=560;G.snapCam();
  return r;
});
await page.waitForTimeout(500);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/191-char-unlock-lobby.png'});
console.log(JSON.stringify({out,errs},null,1));
await browser.close();
const ok=errs.length===0&&out.defaultUnlocked.join()==='true,false,false'&&out.lockedFallback==='knight'
&&out.skillLocked===false&&out.poor===false&&out.buy.ok&&out.spent===120&&out.buyAgain===false
&&out.selected==='ranger'&&out.clearAuto===true&&out.count===3;
process.exit(ok?0:1);
