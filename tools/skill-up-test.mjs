/* 角色技能升級檢查：購買扣星屑/每角色獨立/永久保存/六技能升級效果
   用法：node tools/skill-up-test.mjs */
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
out.lobbySpot=await page.evaluate(()=>__game.lobbySpots().map(s=>s.kind));
/* 星屑不足不能買；給足後買騎士，扣300、重複買不扣 */
out.buy=await page.evaluate(()=>{
  const poor=__game.buySkillUp('knight','提燈騎士');
  __game.addStardust(5000);
  const before=__game.metaStardust();
  const r1=__game.buySkillUp('knight','提燈騎士');
  const mid=__game.metaStardust();
  const r2=__game.buySkillUp('knight','提燈騎士');
  return{poorOk:poor.ok,before,mid,after:__game.metaStardust(),r1ok:r1.ok,r2ok:r2.ok,
    owned:__game.skillUpOwned('knight'),other:__game.skillUpOwned('mage'),count:__game.skillUpCount()};
});
/* 買齊六角色，介面顯示已升級 */
out.buyAll=await page.evaluate(()=>{
  for(const c of['ranger','mage','assassin','alchemist','engineer']){
    __game.buyCharUnlock(c,__game.CHARACTERS[c].name);
    __game.buySkillUp(c,__game.CHARACTERS[c].name);}
  __game.openSkillUp();
  return{count:__game.skillUpCount(),stardust:__game.metaStardust(),
    cards:document.querySelectorAll('.skillUpCard.owned').length,
    text:document.getElementById('skillUpText').textContent};
});
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/176-skill-up-lobby.png'});
await page.click('#scrSkillUp .closeX');await page.waitForTimeout(200);
/* 永久保存：重整後仍擁有 */
await page.reload();await page.waitForTimeout(500);
out.persist=await page.evaluate(()=>({count:__game.skillUpCount(),knight:__game.skillUpOwned('knight')}));
await page.click('#btnEnter');await page.waitForTimeout(300);
/* 六技能效果（升級後） */
out.effects=await page.evaluate(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const res={};
  const setChar=async cid=>{localStorage.setItem('mistChar',cid);__game.enterLobby();__game.start('normal');
    __game.player.invuln=99;await sleep(120)};
  /* 騎士雙持：能量回復 */
  await setChar('knight');let p=__game.player;p.energy=10;p.skillCd=0;__game.trySkill();
  const e0=p.energy;await sleep(1100);res.dualEnergy={e0,e1:Math.round(p.energy),dualT:+p.dualT.toFixed(2),up:p.skillUp};
  /* 遊俠翻滾：距離與暴擊窗 */
  await setChar('ranger');p=__game.player;const x0=p.x;p.skillCd=0;p.moveDx=1;p.moveDy=0;__game.setJoy({x:1,y:0});
  __game.trySkill();await sleep(450);__game.setJoy({x:0,y:0});
  res.roll={dist:Math.round(p.x-x0),critWindow:+p.critBoostT.toFixed(2)};
  /* 法師閃電：增傷（單敵兩跳總傷應 > 未升級約17） */
  await setChar('mage');p=__game.player;__game.spawnFoe('chaser',p.x+180,p.y);
  const foe=__game.enemies[__game.enemies.length-1];foe.hp=9999;foe.maxHp=9999;foe.harmless=99;
  p.skillCd=0;__game.trySkill();res.chain={dmg:Math.round(9999-foe.hp),stun:+foe.stunT.toFixed(2)};
  /* 刺客突進：增傷+連擊 */
  await setChar('assassin');p=__game.player;p.aim=0;__game.spawnFoe('chaser',p.x+110,p.y);
  const foe2=__game.enemies[__game.enemies.length-1];foe2.hp=9999;foe2.maxHp=9999;foe2.harmless=99;
  p.skillCd=0;__game.trySkill();res.shadow={dmg:Math.round(9999-foe2.hp),combo:p.shadowCombo};
  /* 藥劑師毒霧：5瓶 */
  await setChar('alchemist');p=__game.player;p.skillCd=0;__game.trySkill();
  res.poison={zones:__game.poisonZones.length};
  /* 機關師炮台：火箭彈參數 */
  await setChar('engineer');p=__game.player;p.skillCd=0;__game.trySkill();
  const t=__game.turrets[__game.turrets.length-1];
  res.turret={up:t&&t.up,dmg:t&&t.dmg};
  return res;
});
out.errs=errs;
out.ok=errs.length===0&&out.lobbySpot.includes('lobbySkillUp')
  &&out.buy.poorOk===false&&out.buy.before-out.buy.mid===300&&out.buy.mid===out.buy.after
  &&out.buy.owned&&!out.buy.other&&out.buyAll.count===6&&out.buyAll.cards===6
  &&out.persist.count===6&&out.effects.dualEnergy.e1>out.effects.dualEnergy.e0+4
  &&out.effects.roll.dist>190&&out.effects.chain.dmg>=24&&out.effects.chain.stun>=.9
  &&out.effects.shadow.dmg>=14&&out.effects.shadow.combo===1
  &&out.effects.poison.zones===5&&out.effects.turret.up===true&&out.effects.turret.dmg>=5;
console.log(JSON.stringify(out,null,1));
await browser.close();
process.exit(out.ok?0:1);
