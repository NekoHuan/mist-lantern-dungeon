/* 星屑最小版檢查：結算只發一次/扭蛋扣費與待領/保險箱升級/成就領獎/開局套用
   用法：node tools/meta-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.evaluate(()=>localStorage.clear());
await page.reload();await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(400);
const out={};
out.lobbySpots=await page.evaluate(()=>__game.lobbySpots().map(s=>s.kind));
out.startStardust=await page.evaluate(()=>__game.metaStardust());
/* 結算：模擬通關 endGame，只發一次 */
out.settle=await page.evaluate(()=>{
  __game.start('normal');
  const p=__game.player; /* kills 內部變數不可寫，改直接驗 settleStardust 計算 */
  const before=__game.metaStardust();
  const st=__game.settleStardust({win:true,mode:'main',kills:200,act:3,stage:5,bossKills:3,hard:false});
  return{before,gain:st.gain,total:st.total,after:__game.metaStardust()};
});
/* 扭蛋：扣 50、待領或返還 */
out.gacha=await page.evaluate(()=>{
  const before=__game.metaStardust();
  const r=__game.rollGacha(['shotgun','staff'],{shotgun:'散星霰彈',staff:'霜紋法杖'});
  return{before,after:__game.metaStardust(),kind:r&&r.kind,pending:__game.pendingText()};
});
/* 保險箱升級 */
out.safe=await page.evaluate(()=>{
  __game.addStardust(200);
  const r=__game.upgradeSafe();
  return{ok:r.ok,msg:r.msg,info:__game.safeInfo(),stardust:__game.metaStardust()};
});
/* 開局套用：保險箱金幣＋待領只套一次 */
out.apply=await page.evaluate(()=>{
  __game.start('normal');
  const coins1=__game.player.coins,weapons=[...__game.player.weapons];
  __game.start('normal');
  return{coins1,weapons,coins2:__game.player.coins,pending:__game.pendingText()};
});
/* 成就領獎只領一次 */
out.milestone=await page.evaluate(()=>{
  const rec={kills:150,clears:1,charClears:{}};
  const ms=[{id:'kills100',name:'初亮燈火',goal:100,get:r=>r.kills},
            {id:'clear1',name:'奪回星核',goal:1,get:r=>r.clears}];
  const first=__game.claimMilestones(rec,ms);
  const second=__game.claimMilestones(rec,ms);
  return{first,second,stardust:__game.metaStardust()};
});
/* endGame 結算文字含星屑且不重複發 */
out.endGame=await page.evaluate(()=>{
  __game.start('normal');
  const before=__game.metaStardust();
  __game.endGame(false);__game.endGame(false);
  return{before,after:__game.metaStardust(),
    text:document.getElementById('endText').textContent+' '+document.getElementById('endStardust').textContent};
});
out.errs=errs;
out.ok=errs.length===0&&out.settle.gain===50+60+36+40&&out.safe.ok&&out.apply.coins1>=10
  &&out.milestone.first.length===2&&out.milestone.second.length===0
  &&out.endGame.text.includes('星屑')&&out.lobbySpots.includes('lobbyGacha')
  &&out.lobbySpots.includes('lobbySafe');
console.log(JSON.stringify(out,null,1));
await browser.close();
process.exit(out.ok?0:1);
