/* 武器稀有度+擴充池檢查：數量/稀有度/權重/逐把開火/新彈道/商店價格 */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);
await page.click('#btnEnter');await page.waitForTimeout(400);
const base=await page.evaluate(()=>{
  const G=__game,ids=Object.keys(G.WEAPONS);
  const byRarity=[0,0,0,0,0,0];ids.forEach(id=>byRarity[G.WEAPONS[id].rarity||0]++);
  const dist=t=>{const d=[0,0,0,0,0,0];for(let i=0;i<20000;i++)d[G.WEAPONS[G.rollWeapon(G.WEAPON_POOL,t)].rarity]++;return d.map(v=>+(v/200).toFixed(1))};
  return{total:ids.length,pool:G.WEAPON_POOL.length,byRarity,
    chest:dist('chest'),boss:dist('boss'),
    prices:[0,1,2,3,4,5].map(r=>G.RARITIES[r].price),
    costsOk:ids.every(id=>G.WEAPONS[id].cost>=0&&G.WEAPONS[id].cost<=5),
    names:ids.map(id=>G.WEAPONS[id].name)};
});
/* 逐把開火：進遊戲塞敵人，每把武器按住攻擊看子彈/揮擊產生且無錯誤 */
await page.evaluate(()=>__game.start('normal'));
await page.waitForTimeout(600);
const fired=await page.evaluate(async()=>{
  const G=__game,out={};
  G.player.hp=99;G.player.maxHp=99;G.player.energy=999;G.player.maxEnergy=999;
  for(const id of Object.keys(G.WEAPONS)){
    G.enemies.length=0;G.bullets.length=0;
    const e=G.spawnFoe('chaser',G.player.x+320,G.player.y);e.hp=9999;e.maxHp=9999;e.harmless=0;
    G.player.weapons=[id,null];G.player.wi=0;G.player.weapon=id;G.player.fireCd=0;G.player.energy=999;
    G.setAtk(true);
    await new Promise(r=>setTimeout(r,420));
    G.setAtk(false);
    out[id]={bullets:G.bullets.length,meleeT:+G.player.meleeT.toFixed(2),fireCd:+G.player.fireCd.toFixed(2),foeHp:Math.round(e.hp),charging:!!G.player.charging};await new Promise(r=>setTimeout(r,120));
  }
  return out;
});
const chain=await page.evaluate(async()=>{
  const G=__game;G.enemies.length=0;G.bullets.length=0;
  const es=[0,1,2].map(i=>{const e=G.spawnFoe('chaser',G.player.x+300,G.player.y+(i-1)*90);e.hp=999;e.maxHp=999;e.harmless=0;return e});
  G.player.weapons=['arc',null];G.player.wi=0;G.player.weapon='arc';G.player.fireCd=0;G.player.energy=999;
  G.setAtk(true);await new Promise(r=>setTimeout(r,900));G.setAtk(false);
  return es.map(e=>Math.round(e.hp));
});
/* 截圖1：武器一覽（地上武器稀有度光暈+名稱顏色） */
await page.evaluate(()=>{
  const G=__game;G.enemies.length=0;G.bullets.length=0;G.pickups.length=0;
  const ids=Object.keys(G.WEAPONS).sort((a,b)=>(G.WEAPONS[a].rarity||0)-(G.WEAPONS[b].rarity||0));
  ids.forEach((id,i)=>{const col=i%10,row=Math.floor(i/10);
    G.pickups.push({x:82+col*118,y:104+row*112,weapon:id,bob:i,lockUntil:1e9})});
  G.player.x=640;G.player.y=548;G.player.invuln=99;
});
await page.waitForTimeout(500);
await page.screenshot({path:new URL('../../mist-lantern-screenshots/190-weapons-40-lineup.png',import.meta.url).pathname});
/* 截圖2：稀有度掉落（紅/橙/紫武器+玩家持紅武 HUD） */
await page.evaluate(()=>{
  const G=__game;G.pickups.length=0;
  ['stargun','skyblade','laser','sniper','arc','homing'].forEach((id,i)=>{
    G.pickups.push({x:240+i*150,y:300,weapon:id,bob:i*1.3,lockUntil:1e9})});
  G.player.weapons=['stargun','skyblade'];G.player.wi=0;G.player.weapon='stargun';
  G.player.x=640;G.player.y=470;G.swapWeapon();G.swapWeapon();
});
await page.waitForTimeout(500);
await page.screenshot({path:new URL('../../mist-lantern-screenshots/188-rarity-drops.png',import.meta.url).pathname});
await browser.close();
const firedOk=Object.entries(fired).every(([id,v])=>v.bullets>0||v.meleeT>0||v.fireCd>0||v.foeHp<9999||v.charging); /* 蓄力武器按住蓄力中、放開才射 */
const ok=base.total===40&&base.pool===39&&base.byRarity.every(v=>v>0)&&base.costsOk
  &&base.boss[4]+base.boss[5]>base.chest[4]+base.chest[5]&&firedOk
  &&chain.filter(h=>h<999).length>=2&&errs.length===0;
console.log(JSON.stringify({base,fired,chain,errs,ok},null,1));
process.exit(ok?0:1);
