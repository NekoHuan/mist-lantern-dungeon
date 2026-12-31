/* 雕像系統檢查：特殊房出現/花金幣拜/一次一個/技能觸發/冷卻/HUD */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);
await page.click('#btnEnter');await page.waitForTimeout(400);
const r=await page.evaluate(async()=>{
  const g=__game,out={};
  out.count=Object.keys(g.STATUES).length;
  out.price1=g.statuePrice(1,1,0);out.priceDeep=g.statuePrice(3,5,0);
  g.start('normal');
  /* 強制雕像房 */
  g.mapRooms[1].type='statue';g.mapRooms[1].statueId='sorcerer';g.mapRooms[1].statueUsed=false;
  g.setCurRoom(1);g.buildRoom();
  out.room=g.roomType;out.statue=g.statueObj&&g.statueObj.id;
  g.player.coins=100;g.player.x=g.statueObj.x;g.player.y=g.statueObj.y+90;
  out.bought=g.buyStatue();out.coins=g.player.coins;out.owned=g.player.statue;
  out.hud=document.getElementById('statueTag').textContent;
  /* 技能觸發：雙持施放應射出8顆火彈並進冷卻 */
  g.enemies.length=0;g.spawnFoe('chaser',g.player.x+260,g.player.y,false);
  const before=g.bullets.length;
  g.player.skillCd=0;g.trySkill();
  out.bullets=g.bullets.length-before;out.cd=g.player.statueCd;
  out.retrigger=g.triggerStatue();
  /* 取代舊效果 */
  g.mapRooms[1].statueId='paladin';g.mapRooms[1].statueUsed=false;g.buildRoom();
  g.player.x=g.statueObj.x;g.player.y=g.statueObj.y+90;
  out.replaced=g.buyStatue()&&g.player.statue==='paladin';
  g.player.statueCd=0;g.triggerStatue();
  out.shieldT=g.player.statueShieldT;
  const hp=g.player.hp,sh=g.player.shield;g.player.invuln=0;g.player.dashT=0;
  g.hurtPlayer(1,g.player.x+50,g.player.y);
  out.blocked=g.player.hp===hp&&g.player.shield===sh&&g.player.statueShieldT===0;
  /* 守衛雕像 */
  g.player.statue='knight';g.player.statueCd=0;g.triggerStatue();
  out.allies=g.allies.length;
  /* 金幣不足 */
  g.mapRooms[1].statueId='werewolf';g.mapRooms[1].statueUsed=false;g.buildRoom();
  g.player.coins=0;out.poor=g.buyStatue();
  return out;
});
await page.evaluate(()=>{const g=__game;g.start('normal');g.mapRooms[1].type='statue';g.mapRooms[1].statueId='knight';g.mapRooms[1].statueUsed=false;g.setCurRoom(1);g.buildRoom();g.player.coins=80;g.player.x=g.statueObj.x-150;g.player.y=g.statueObj.y+70});
await page.waitForTimeout(500);
await page.screenshot({path:new URL('../../mist-lantern-screenshots/187-statue-room.png',import.meta.url).pathname});
await page.evaluate(()=>{const g=__game;g.player.x=g.statueObj.x-170;g.player.y=g.statueObj.y+80;g.buyStatue();g.spawnFoe('chaser',g.player.x+430,g.player.y-60,false);g.spawnFoe('spitter',g.player.x+470,g.player.y+80,false);g.player.skillCd=0;g.trySkill()});
await page.waitForTimeout(900);
await page.screenshot({path:new URL('../../mist-lantern-screenshots/188-statue-trigger.png',import.meta.url).pathname});
await browser.close();
const ok=r.count===10&&r.price1===15&&r.priceDeep>r.price1&&r.room==='statue'&&r.bought&&r.coins===85
  &&r.owned==='sorcerer'&&r.hud.includes('星火雕像')&&r.bullets>=8&&r.cd>0&&r.retrigger===false
  &&r.replaced&&r.shieldT>0&&r.blocked&&r.allies===1&&r.poor===false&&errs.length===0;
console.log(JSON.stringify({r,errs,ok},null,1));
process.exit(ok?0:1);
