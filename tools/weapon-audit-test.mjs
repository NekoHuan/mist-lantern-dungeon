/* 40 把武器全面稽核（2027-01-01 使用者定案常駐把關）：
   每把特殊效果（燃燒/冰凍減速/毒/爆炸/追蹤/回旋/穿透/連鎖/散射/蓄力/劍氣）
   實際觸發、天賦加成（元素/散射/近戰/暴擊/子彈大小/射速/彈跳/法杖）正確套用、
   耗能/射程/射速與定義一致。天賦/技能/關卡屬性改動後必跑（run-all 已納入）。 */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);
await page.click('#btnEnter');await page.waitForTimeout(400);
await page.evaluate(()=>__game.start('normal'));
await page.waitForTimeout(600);

const R=await page.evaluate(async()=>{
  const G=__game,P=G.player,fails=[],notes={};
  const ok=(name,cond,extra)=>{if(!cond)fails.push(name+(extra?' '+JSON.stringify(extra):''))};
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const reset=()=>{G.enemies.length=0;G.bullets.length=0;G.eBullets.length=0;G.setObs([]);
    P.x=320;P.y=360;P.hp=99;P.maxHp=99;P.energy=999;P.maxEnergy=999;P.invuln=99;
    P.crit=0;P.dmgBonus=0;P.fireRateMul=1;P.extraPellets=0;P.bounce=0;P.bulletSizeMul=1;
    P.meleeReachMul=1;P.magicDmgMul=1;P.chargeMul=1;P.charging=false;P.chargeT=0;G.setAtk(false);P.fireDmgMul=1;P.poisonMul=1;
    P.immuneFreeze=false;P.critPierce=false;P.magicCritDmg=0;P.dualT=0;P.weaponBoostT=0;
    P.moveDx=1;P.moveDy=0;P.aim=0;P.target=null};
  const foe=(x,y)=>{const e=G.spawnFoe('chaser',x,y);e.hp=99999;e.maxHp=99999;e.harmless=0;e.speed=0;return e};
  const equip=id=>{P.weapons=[id,null];P.wi=0;P.weapon=id;P.fireCd=0;P.energy=999};

  /* 1) 定義完整性 + 元素標籤 */
  const ids=Object.keys(G.WEAPONS);
  ok('40把',ids.length===40,ids.length);
  for(const id of ids){const w=G.WEAPONS[id];
    ok(id+'定義',w.dmg>0&&w.rate>0&&w.range>0&&w.cost>=0&&w.cost<=5&&(w.melee?w.speed===0:w.speed>0&&w.pellets>=1),w)}
  const elemOf=el=>ids.filter(id=>G.WEAPONS[id].elem===el).sort();
  notes.elem={fire:elemOf('fire'),ice:elemOf('ice'),poison:elemOf('poison')};
  ok('火焰武器',JSON.stringify(notes.elem.fire)===JSON.stringify(['cannon','dragonlamp','flamethrower','pumpkin']),notes.elem);
  ok('冰霜武器',JSON.stringify(notes.elem.ice)===JSON.stringify(['bow','frostshot','snowcannon','staff']),notes.elem);
  ok('毒武器',JSON.stringify(notes.elem.poison)===JSON.stringify(['poisonflask']),notes.elem);
  ok('星核機關炮傷害耗能比照原作約4',Math.abs(G.WEAPONS.starcannon.dmg*G.WEAPONS.starcannon.pellets/G.WEAPONS.starcannon.cost-3.75)<1e-9);
  ok('毒瓶不燃燒',!G.WEAPONS.poisonflask.burn&&G.WEAPONS.poisonflask.poison>0);

  /* 2) 元素/法杖天賦套直擊（scaledDamage 中央入口） */
  reset();
  const base=id=>G.scaledDamage(G.WEAPONS[id].dmg,id,1,0);
  const b0={};ids.forEach(id=>b0[id]=base(id));
  P.fireDmgMul=1.5;
  for(const id of notes.elem.fire)ok(id+'火焰直擊x1.5',Math.abs(base(id)/b0[id]-1.5)<1e-9,base(id)/b0[id]);
  ok('手銃不吃火焰',base('pistol')===b0.pistol);
  P.fireDmgMul=1;P.poisonMul=2;
  ok('毒瓶直擊x2',Math.abs(base('poisonflask')/b0.poisonflask-2)<1e-9);
  P.poisonMul=1;P.immuneFreeze=true;
  ok('冰武直擊不加傷(護符只延長時間)',base('staff')===b0.staff&&base('bow')===b0.bow);
  P.magicDmgMul=1.25;
  for(const id of ids.filter(i=>(G.WEAPONS[i].tags||[]).includes('magic')))
    ok(id+'法杖加強',Math.abs(base(id)/b0[id]-1.25)<1e-9,base(id)/b0[id]);
  ok('非法杖不吃法杖加強',base('pistol')===b0.pistol);
  reset();P.fireDmgMul=1.5;
  ok('武器資訊顯示火焰與加成後傷害',G.weaponInfo(G.WEAPONS.flamethrower).includes('火焰')&&G.weaponDmg(G.WEAPONS.flamethrower)===1.5,G.weaponInfo(G.WEAPONS.flamethrower));

  /* 3) 逐把開火：彈數/耗能/射速/特殊欄位與定義一致 */
  const fired={};
  for(const id of ids){reset();const w=G.WEAPONS[id];
    foe(P.x+(w.melee?110:300),P.y);equip(id);
    const e0=P.energy;G.shoot();
    const bs=G.bullets.slice();
    fired[id]={bullets:bs.length,cost:e0-P.energy,cd:+P.fireCd.toFixed(3)};
    ok(id+'耗能',e0-P.energy===w.cost,{got:e0-P.energy,want:w.cost});
    ok(id+'射速',Math.abs(P.fireCd-w.rate)<.02,{got:P.fireCd,want:w.rate});
    if(w.melee){ok(id+'揮擊',P.meleeT>0);ok(id+'劍氣',bs.length===(w.meleeSpecial==='swordWave'?1:0),bs.length)}
    else{
      ok(id+'彈數',bs.length===w.pellets,{got:bs.length,want:w.pellets});
      const b=bs[0];
      if(b){ok(id+'子彈欄位',b.wid===id&&Math.abs(b.dmg-(w.chargeTime?w.dmg*w.chargeDmg[0]:w.dmg))<1e-9&&(b.boom||0)===(w.boom||0)
        &&(b.chain||0)===(w.chain||0)&&(b.burnChance||0)===(w.burn||0)&&(b.elem||null)===(w.elem||null)
        &&(b.poison||0)===(w.poison||0)&&!!b.ret===!!w.ret&&Math.abs((b.slow||0)-(w.slow||0)*(w.chargeTime?.7:1))<1e-9,b);
        ok(id+'射程壽命',w.ret?b.life>=w.range/w.speed*2:b.life>=w.range/w.speed,{life:b.life,range:w.range});
        if(w.homing)ok(id+'追蹤時間涵蓋射程',b.homingTurn===w.homing&&b.homingT>=w.range/w.speed-.01,b.homingT);
        if(w.pierce>=99)ok(id+'穿透',b.pierce>=99,b.pierce);}
    }
  }
  notes.fired=fired;

  /* 4) 天賦套用：散射/射速/蓄力/子彈大小/彈跳/近戰範圍 */
  reset();foe(620,360);P.extraPellets=2;equip('shotgun');G.shoot();
  ok('散射天賦霰彈+2',G.bullets.length===G.WEAPONS.shotgun.pellets+2,G.bullets.length);
  reset();foe(620,360);P.extraPellets=2;equip('pistol');G.shoot();
  ok('散射天賦不套手銃',G.bullets.length===1,G.bullets.length);
  reset();foe(620,360);P.fireRateMul=2;equip('pistol');G.shoot();
  ok('射速天賦',Math.abs(P.fireCd-G.WEAPONS.pistol.rate/2)<.02,P.fireCd);
  reset();foe(430,360);P.fireRateMul=2;equip('sword');G.shoot();
  ok('射速天賦含近戰揮速',Math.abs(P.fireCd-G.WEAPONS.sword.rate/2)<.02,P.fireCd);
  /* 真蓄力：按住不連射、放開強擊、輕點弱射、滿蓄按住不放、切換取消、雙持兩發 */
  const hold=(sec)=>{G.setAtk(true);for(let t=0;t<sec;t+=.05)G.tryShoot(.05)};
  const release=()=>{G.setAtk(false);G.tryShoot(.016)};
  reset();foe(900,360);equip('bow');hold(.4);
  ok('蓄力中不射擊',G.bullets.length===0&&P.charging&&G.chargeRatio()>.4,{b:G.bullets.length,k:G.chargeRatio()});
  release();ok('蓄力放開一發',G.bullets.length===1&&G.bullets[0].dmg>G.WEAPONS.bow.dmg*.7&&G.bullets[0].critBonus>0,G.bullets[0]);
  reset();foe(900,360);equip('bow');hold(2);
  ok('滿蓄按住不放',G.bullets.length===0&&G.chargeRatio()===1,G.chargeRatio());
  release();ok('冰弓滿蓄傷害x3暴擊+45穿透+1',Math.abs(G.bullets[0].dmg-9)<1e-9&&Math.abs(G.bullets[0].critBonus-.45)<1e-9&&G.bullets[0].pierce===1,G.bullets[0]);
  reset();foe(900,360);equip('sniper');G.shoot();
  ok('狙擊輕點弱射',Math.abs(G.bullets[0].dmg-24*.35)<1e-9,G.bullets[0].dmg);
  reset();foe(900,360);equip('sniper');hold(1.3);release();
  ok('狙擊滿蓄全傷暴擊+35',Math.abs(G.bullets[0].dmg-24)<1e-9&&Math.abs(G.bullets[0].critBonus-.35)<1e-9,G.bullets[0]);
  reset();foe(900,360);P.chargeMul=2;equip('bow');hold(.46);
  ok('蓄力精通兩倍速度',G.chargeRatio()>=.99,G.chargeRatio());release();
  reset();foe(900,360);equip('bow');hold(.3);P.weapons=['bow','pistol'];G.swapWeapon();release();
  ok('切換武器取消蓄力',!P.charging&&G.bullets.length===0,G.bullets.length);
  reset();foe(900,360);P.dualT=5;equip('bow');hold(.9);release();
  ok('雙持蓄力兩發',G.bullets.length===2&&G.bullets.every(b=>Math.abs(b.dmg-9)<1e-9),G.bullets.map(b=>b.dmg));
  reset();equip('bow');hold(.9);release();
  ok('空房可蓄力射',G.bullets.length===1,G.bullets.length);
  reset();foe(900,360);equip('pistol');G.shoot();
  ok('蓄力不套手銃',G.bullets.length===1&&!P.charging,G.bullets.length);
  reset();foe(620,360);P.bulletSizeMul=1.35;equip('pistol');G.shoot();
  ok('子彈大小判定',Math.abs(G.bullets[0].r-6*1.35)<.01,G.bullets[0].r);
  reset();foe(430,360);P.bulletSizeMul=1.35;equip('skyblade');G.shoot();
  ok('子彈大小含劍氣',G.bullets.length===1&&Math.abs(G.bullets[0].r-14*1.35)<.01,G.bullets.map(b=>b.r));
  for(const [id,want] of [['pistol',2],['cannon',0],['bow',0],['blade',0],['orb',4],['pumpkin',0]]){
    reset();foe(620,360);P.bounce=2;equip(id);G.shoot();
    ok(id+'彈跳天賦',G.bullets[0]&&G.bullets[0].bounce===want,G.bullets[0]&&G.bullets[0].bounce)}
  reset();foe(430,360);P.meleeReachMul=1.35;equip('sword');G.shoot();
  ok('近戰範圍天賦',Math.abs(P.meleeReach-(G.WEAPONS.sword.meleeReach||142)*1.35)<1,P.meleeReach);
  reset();foe(430,360);P.dualT=5;equip('skyblade');G.shoot();
  ok('雙持劍氣第一道先出第二把待跟上',G.bullets.length===1&&(P.dualPend||[]).length===1,G.bullets.length);
  await new Promise(r=>setTimeout(r,190)); /* 第二把微小時間差跟上，劍氣同一直線前後跟隨 */
  ok('雙持劍氣兩道',G.bullets.filter(b=>b.wid==='skyblade').length===2,G.bullets.length);

  /* 5) 暴擊/法師元素暴擊/暴擊穿透 */
  reset();let e=foe(620,360);P.crit=1;const h0=e.hp;G.damageFoe(e,10,0,{wid:'pistol'});
  ok('暴擊x2',Math.abs((h0-e.hp)-20)<.01,h0-e.hp);
  reset();e=foe(620,360);P.crit=1;P.magicCritDmg=2.6;const h1=e.hp;G.damageFoe(e,10,0,{wid:'staff'});
  ok('法師法杖暴擊x2.6',Math.abs((h1-e.hp)-26)<.01,h1-e.hp);
  reset();const e1=foe(560,360),e2=foe(700,360);P.crit=1;P.critPierce=true;equip('pistol');G.shoot();await wait(800);
  ok('暴擊穿透打到第二隻',e1.hp<99999&&e2.hp<99999,[e1.hp,e2.hp]);

  /* 6) 特殊效果實際觸發 */
  /* 爆炸範圍：雪球炮減速（霜雪護符延長）、毒瓶中毒不燃燒、龍息燃燒+火焰直擊 */
  reset();e=foe(620,360);P.immuneFreeze=true;
  G.explodeBullet({x:e.x,y:e.y,boom:76,dmg:7,wid:'snowcannon',slow:1.2,elem:'ice',burnChance:0,poison:0});
  ok('雪球炮爆炸減速x1.8',Math.abs((e.slowT||0)-2.16)<.05,e.slowT);
  reset();e=foe(620,360);P.poisonMul=2;const hp0=e.hp;
  G.explodeBullet({x:e.x,y:e.y,boom:84,dmg:6,wid:'poisonflask',slow:0,elem:'poison',burnChance:0,poison:2.5});
  ok('毒瓶爆炸中毒',e.poisonUntil>0&&e.poisonDmg===2&&!e.burnUntil,{pu:e.poisonUntil,pd:e.poisonDmg,bu:e.burnUntil});
  ok('毒瓶爆炸直擊吃毒傷',Math.abs((hp0-e.hp)-12)<.01,hp0-e.hp);
  reset();e=foe(620,360);P.fireDmgMul=1.5;const hp1=e.hp;
  G.explodeBullet({x:e.x,y:e.y,boom:66,dmg:6,wid:'dragonlamp',slow:0,elem:'fire',burnChance:1,poison:0});
  ok('龍息爆炸燃燒+火焰直擊',e.burnUntil>0&&Math.abs((hp1-e.hp)-9)<.01,{bu:e.burnUntil,dmg:hp1-e.hp});
  /* 直擊減速：冰武吃護符、蜂蜜不吃 */
  const slowHit=async(wid,elem,slow)=>{reset();const t=foe(620,360);P.immuneFreeze=true;
    G.bullets.push({x:560,y:360,vx:800,vy:0,r:6,sizeMul:1,dmg:1,pierce:0,bounce:0,t:1,life:1,age:0,
      boom:0,slow,ret:false,returned:false,elem,poison:0,color:'#fff',wid,hitSet:new Set()});
    await wait(350);return t.slowT||0};
  const bowSlow=await slowHit('bow','ice',1.4);ok('冰弓直擊減速x1.8',bowSlow>2.1,bowSlow); /* 等待期間 slowT 遞減 */
  const honeySlow=await slowHit('honey',null,.55);ok('蜂蜜減速不吃霜雪護符',honeySlow>0&&honeySlow<.55,honeySlow);
  /* 穿透法杖一發打兩隻 */
  reset();const s1=foe(560,360),s2=foe(720,360);equip('staff');G.shoot();await wait(800);
  ok('霜紋法杖穿透',s1.hp<99999&&s2.hp<99999,[s1.hp,s2.hp]);
  /* 連鎖電弧跳附近敵人 */
  reset();const c1=foe(620,360),c2=foe(700,300),c3=foe(700,420);equip('arc');G.shoot();await wait(800);
  ok('電弧連鎖', [c1,c2,c3].filter(x=>x.hp<99999).length>=2,[c1.hp,c2.hp,c3.hp]);
  /* 回旋飛刃飛滿射程打到遠處敵人並折返 */
  reset();P.x=260;const r1=foe(860,360);equip('blade');G.shoot();await wait(1300);
  ok('回旋飛刃射程600',r1.hp<99999,r1.hp);
  /* 追蹤槍開槍沒鎖定、途中補鎖 */
  reset();equip('homing');G.shoot();
  const t1=foe(700,240);await wait(900);
  ok('追蹤槍補鎖命中',t1.hp<99999,t1.hp);
  /* 噴燈直擊吃燼火護符（使用者實機情境） */
  reset();e=foe(560,360);P.fireDmgMul=1.5;const hp2=e.hp;G.damageFoe(e,1,0,{wid:'flamethrower'});
  ok('燼火噴燈直擊x1.5',Math.abs((hp2-e.hp)-1.5)<.01,hp2-e.hp);

  /* 6b) 暴擊 x 元素：全武器直擊可暴擊、倍率相乘、持續傷害不暴擊 */
  reset();P.crit=1;P.fireDmgMul=1.5;P.poisonMul=1.5;
  for(const id of ids){const t=foe(620,360),hh=t.hp;
    G.damageFoe(t,G.WEAPONS[id].dmg,0,{wid:id});
    const want=G.scaledDamage(G.WEAPONS[id].dmg,id,1,0)*2;
    ok(id+'暴擊x2含元素倍率',Math.abs((hh-t.hp)-want)<.01,{got:hh-t.hp,want});
    G.enemies.length=0}
  reset();e=foe(620,360);P.crit=1;P.magicCritDmg=2.6;P.magicDmgMul=1.25;P.poisonMul=1.5;const hp3=e.hp;
  G.damageFoe(e,6,0,{wid:'poisonflask'}); /* 法杖加強x毒傷x法師暴擊 全相乘 */
  ok('毒瓶法師暴擊疊加',Math.abs((hp3-e.hp)-6*1.25*1.5*2.6)<.01,hp3-e.hp);
  reset();e=foe(620,360);P.crit=1;P.fireDmgMul=1.5;const hp4=e.hp;
  G.damageFoe(e,1,0,{wid:'flamethrower'});
  ok('噴燈暴擊=火焰x1.5再x2',Math.abs((hp4-e.hp)-3)<.01,hp4-e.hp);
  reset();e=foe(620,360);P.crit=1;P.critBoostT=1;const hp5=e.hp;
  G.damageFoe(e,1,0,{pierce:true,noCrit:true}); /* 燃燒/中毒 tick 同路徑 */
  ok('持續傷害不暴擊',Math.abs((hp5-e.hp)-1)<.01,hp5-e.hp);
  ok('持續傷害不吃翻滾暴擊窗',P.critBoostT===1,P.critBoostT);
  G.damageFoe(e,1,0,{wid:'pistol'});
  ok('直擊消耗翻滾暴擊窗',P.critBoostT===0,P.critBoostT);

  /* 7) 角色被動+天賦重建（續玩不遺失、不重複疊） */
  ok('機關師被動火焰x1.5',G.CHARACTERS.engineer.fireDmgMul===1.5);
  const keepChar=P.char,keepTal=P.talents;
  P.char='engineer';P.talents=['fireGuard','poisonGuard','pierce'];G.applyTalentFlags();
  ok('機關師+燼火護符x2.25',P.fireDmgMul===2.25&&P.poisonMul===1.5&&P.critPierce===true,
    {f:P.fireDmgMul,p:P.poisonMul,cp:P.critPierce});
  P.char='alchemist';P.talents=['poisonGuard'];G.applyTalentFlags();
  ok('藥劑師+毒霧護符x2.25',P.poisonMul===2.25&&P.fireDmgMul===1,{f:P.fireDmgMul,p:P.poisonMul});
  P.char=keepChar;P.talents=keepTal;reset();
  return{fails,notes};
});

/* 截圖：元素武器與燃燒敵人 */
await page.evaluate(async()=>{
  const G=__game,P=G.player;G.enemies.length=0;G.bullets.length=0;G.pickups.length=0;G.setObs([]);
  P.x=360;P.y=400;P.hp=99;P.maxHp=99;P.energy=999;P.maxEnergy=999;P.invuln=99;P.crit=0;P.fireDmgMul=1.5;
  ['flamethrower','dragonlamp','snowcannon','poisonflask'].forEach((id,i)=>
    G.pickups.push({x:300+i*200,y:180,weapon:id,bob:i,lockUntil:1e9}));
  const e=G.spawnFoe('chaser',760,400);e.hp=9999;e.maxHp=9999;e.harmless=0;e.speed=0;
  P.weapons=['flamethrower',null];P.wi=0;P.weapon='flamethrower';P.fireCd=0;
  G.setAtk(true);await new Promise(r=>setTimeout(r,700));G.setAtk(false);
});
await page.waitForTimeout(250);
await page.screenshot({path:new URL('../../mist-lantern-screenshots/203-weapon-audit.png',import.meta.url).pathname});
await browser.close();
const ok=R.fails.length===0&&errs.length===0;
console.log(JSON.stringify({elem:R.notes.elem,fails:R.fails,errs,ok},null,1));
process.exit(ok?0:1);
