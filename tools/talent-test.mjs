/* 天賦對照元氣騎士檢查：純隨機不依職業/武器、已滿不再出現、
   射速含法杖實射、散射只霰彈/毒霧瓶不含法杖、新天賦效果
   用法：node tools/talent-test.mjs */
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
out.pool=await page.evaluate(()=>{
  __game.start('normal');
  return{count:__game.TALENTS.length,ids:__game.TALENTS.map(t=>t.id)};
});
/* 抽取機率：不同職業/武器各抽 6000 組，分布應接近等機率且不重複 */
out.draw=await page.evaluate(()=>{
  const dist=()=>{
    const c={};let dup=0;
    for(let i=0;i<6000;i++){const d=__game.drawTalents(3).map(t=>t.id);
      if(new Set(d).size<3)dup++;for(const id of d)c[id]=(c[id]||0)+1}
    const vals=Object.values(c);
    return{n:Object.keys(c).length,dup,min:Math.min(...vals),max:Math.max(...vals),
      expect:6000*3/__game.TALENTS.length};
  };
  __game.start('normal');const knight=dist();
  __game.player.char='mage';__game.player.weapon='staff';const mageStaff=dist();
  __game.player.char='alchemist';__game.player.weapon='orb';const alch=dist();
  /* 已達上限不再出現 */
  __game.player.talents=['discount','dash','extraWeapon','frostGuard'];
  const pool=__game.talentPool().map(t=>t.id);
  return{knight,mageStaff,alch,
    cappedGone:['discount','dash','extraWeapon','frostGuard'].every(id=>!pool.includes(id))};
});
/* 射速含法杖：實射量 fireCd；散射不含法杖、含霰彈 */
out.fire=await page.evaluate(()=>{
  __game.start('normal');const p=__game.player;
  p.energy=999;p.maxEnergy=999;p.x=400;p.y=300;p.aim=0;
  const shoot=wid=>{p.weapon=wid;p.weapons=[wid,null];p.fireCd=0;p.dualT=0;
    const before=__game.bullets.length;__game.shoot();
    return{cd:p.fireCd,bullets:__game.bullets.length-before}};
  const staffBase=shoot('staff');
  p.fireRateMul=1.15;const staffFast=shoot('staff');
  p.extraPellets=1;const staffScatter=shoot('staff');
  const shotgunScatter=shoot('shotgun');
  const bowBase=shoot('bow');p.chargeMul=1.35;const bowCharge=shoot('bow');
  const swordBase=shoot('sword');
  return{staffBase,staffFast,staffScatter,shotgunScatter,bowBase,bowCharge,swordBase};
});
/* 毒霧瓶吃散射：3+1 瓶 */
out.poison=await page.evaluate(()=>{
  __game.start('normal');const p=__game.player;
  p.char='alchemist';p.skill='poison';p.extraPellets=1;p.skillCd=0;p.aim=0;
  const before=__game.poisonZones.length;__game.trySkill();
  return{bottles:__game.poisonZones.length-before};
});
/* 新天賦效果抽查 */
out.effects=await page.evaluate(()=>{
  __game.start('normal');const p=__game.player;
  const apply=id=>__game.TALENTS.find(t=>t.id===id).apply();
  apply('extraWeapon');const slots=p.weapons.length;
  p.weapons=['pistol','staff','bow'];p.wi=0;p.weapon='pistol';
  __game.swapWeapon();const swap1=p.weapon;__game.swapWeapon();const swap2=p.weapon;
  apply('potionBoost');apply('stardustGain');apply('slowBullet');
  const settle=__game.settleStardust({win:true,mode:'main',kills:0,act:1,stage:1,bossKills:0,mul:p.stardustMul});
  /* 護盾衝擊 */
  apply('shieldBlast');p.shield=1;p.hp=5;p.invuln=0;p.x=400;p.y=300;
  __game.eBullets.push({x:430,y:300,vx:0,vy:0,r:8,dmg:1,t:3});
  __game.hurtPlayer(2,300,300);
  const blastCleared=__game.eBullets.every(b=>b.t<=0);
  /* 近戰反彈 */
  apply('meleeReflect');__game.bullets.length=0;__game.eBullets.length=0;p.weapon='sword';p.weapons=['sword',null,null];p.wi=0;p.aim=0;p.fireCd=0;
  __game.eBullets.push({x:p.x+60,y:p.y,vx:-300,vy:40,r:8,dmg:2,t:3});
  const bb=__game.bullets.length;__game.shoot();
  const rb=__game.bullets[bb];
  /* 追蹤彈只能打掉不能反彈（照原作） */
  p.fireCd=0;__game.eBullets.push({x:p.x+60,y:p.y,vx:-300,vy:0,r:8,dmg:1,t:3,homing:1});
  const bb2=__game.bullets.length;__game.shoot();
  const homingNoReflect=__game.bullets.length===bb2;
  /* 刺客被動本身反彈、天賦池不再出近戰反彈；近戰範圍天賦照原作+20% */
  p.char='assassin';p.talents=[];__game.applyTalentFlags();
  const assassinReflect=p.meleeReflect===true&&!__game.talentPool().some(t=>t.id==='meleeReflect');
  p.meleeReachMul=1;apply('meleeReach');const reachMul=p.meleeReachMul;
  /* 雙持期間切換武器立即結束雙持（照原作） */
  p.weapons=['sword','pistol'];p.wi=0;p.weapon='sword';p.dualT=5;__game.swapWeapon();
  const swapEndsDual=p.dualT===0&&p.weapon==='pistol';
  return{slots,swap1,swap2,potionMul:p.potionMul,settleGain:settle.gain,
    slowBullet:p.slowBullet,blastCleared,reflectBullets:__game.bullets.length-bb,
    reflectVx:rb&&rb.vx,reflectVy:rb&&rb.vy,reflectDmg:rb&&rb.dmg,homingNoReflect,
    assassinReflect,reachMul,swapEndsDual};
});
/* 文案稽核：照原作短句直述，無括號標示；效果對齊抽查 */
out.audit=await page.evaluate(()=>{
  __game.start('normal');const p=__game.player;
  const noParen=__game.TALENTS.every(t=>!/[（）()]/.test(t.name+t.desc));
  const apply=id=>__game.TALENTS.find(t=>t.id===id).apply();
  const hp0=p.hp,maxHp0=p.maxHp;apply('hp');
  const shield0=p.maxShield;apply('shield');
  const en0=p.maxEnergy;apply('energy');
  p.skill='dual';apply('dash');const dualCd=p.skillCdMax;
  apply('multishot');apply('pierce');apply('kenergy');
  return{noParen,hpKept:p.hp===hp0&&p.maxHp===maxHp0+1,shieldPlus:p.maxShield===shield0+1,
    energyPlus:p.maxEnergy===en0+55,dualCd,pellets:p.extraPellets,critPierce:p.critPierce,killEnergy:p.killEnergy};
});
/* 原作免疫天賦效果＋舊存檔遷移 */
out.guards=await page.evaluate(()=>{
  __game.start('normal');const p=__game.player;
  const apply=id=>__game.TALENTS.find(t=>t.id===id).apply();
  const oldGone=['speed','dmg','bspd','bigbullet','sregen'].every(id=>!__game.TALENTS.some(t=>t.id===id));
  apply('fireGuard');apply('frostGuard');apply('poisonGuard');apply('shieldGuard');apply('trapGuard');
  p.shield=2;p.hp=5;p.invuln=0;__game.hurtPlayer(1,0,0,{fire:true});const fireHp=p.hp,fireShield=p.shield;
  p.invuln=0;__game.hurtPlayer(1,0,0,{contact:true});const contactShield=p.shield;
  p.invuln=0;p.shield=1;p.hp=5;__game.hurtPlayer(3,0,0);const overflowHp=p.hp; /* 護盾破裂溢傷不扣血 */
  const migrated=__game.migrateTalents(['speed','dmg','bspd','sregen','bigbullet','hp']);
  return{oldGone,flags:[p.immuneFire,p.immuneFreeze,p.immunePoison,p.immuneTrap,p.armorBlock],fireHp,fireShield,contactShield,overflowHp,migrated,poisonMul:p.poisonMul};
});
out.errs=errs;
const ok=!errs.length
  &&out.draw.knight.dup===0&&out.draw.cappedGone
  &&Math.abs(out.fire.staffFast.cd-out.fire.staffBase.cd/1.15)<.001
  &&out.fire.staffScatter.bullets===1&&out.fire.shotgunScatter.bullets===6
  &&out.poison.bottles===4
  &&out.effects.slots===3&&out.effects.swap2==='bow'
  &&out.effects.blastCleared&&out.effects.reflectBullets>=1&&out.effects.reflectVx===300&&out.effects.reflectVy===-40&&out.effects.reflectDmg===2&&out.effects.homingNoReflect&&out.effects.assassinReflect&&Math.abs(out.effects.reachMul-1.2)<.001&&out.effects.swapEndsDual
  &&out.audit.noParen&&out.audit.hpKept&&out.audit.shieldPlus&&out.audit.energyPlus
  &&out.guards.oldGone&&out.guards.flags.every(Boolean)&&out.guards.fireShield===2&&out.guards.contactShield===2&&out.guards.overflowHp===5&&out.guards.migrated.join()=='fireGuard,frostGuard,poisonGuard,shieldGuard,trapGuard,hp'&&out.audit.dualCd===7&&out.audit.pellets===2&&out.audit.critPierce&&out.audit.killEnergy===2;
console.log(JSON.stringify({...out,ok},null,1));
await browser.close();
process.exit(ok?0:1);
