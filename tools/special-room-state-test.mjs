/* 主線特殊房狀態保存：商店/寶箱/雕像離開回來不刷新不複製
   用法：node tools/special-room-state-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[],R={};
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(700);
function assert(name,cond,info){R[name]=info;if(!cond){console.log('FAIL',name,JSON.stringify(info));process.exitCode=1}}
await page.evaluate(()=>{localStorage.clear();__game.start()});
await page.waitForTimeout(400);
R.shop=await page.evaluate(()=>{
  const g=__game,p=g.player;
  const shopIdx=g.mapRooms.findIndex((r,i)=>i>0);g.mapRooms[shopIdx].type='shop';
  const otherIdx=g.mapRooms.findIndex((r,i)=>i!==shopIdx);
  g.setCurRoom(shopIdx);g.buildRoom();
  const w0=g.shopItems.find(it=>it.kind==='weapon');
  const first={weapon:w0.weapon,price:w0.price,prices:g.shopItems.map(it=>it.price)};
  g.stashGroundWeapons();g.setCurRoom(otherIdx);g.buildRoom();
  g.setCurRoom(shopIdx);g.buildRoom();
  const w1=g.shopItems.find(it=>it.kind==='weapon');
  const back={weapon:w1.weapon,price:w1.price,prices:g.shopItems.map(it=>it.price)};
  p.coins=9999;p.weapons=['pistol','sword'];p.wi=0;p.weapon='pistol';
  g.buyItem(w1);
  const groundAfterBuy=g.pickups.filter(q=>!q.chest).map(q=>q.weapon);
  g.stashGroundWeapons();g.setCurRoom(otherIdx);g.buildRoom();
  g.setCurRoom(shopIdx);g.buildRoom();
  const w2=g.shopItems.find(it=>it.kind==='weapon');
  return{first,back,groundAfterBuy,soldBack:w2.sold,weaponBack:w2.weapon,
    groundBack:g.pickups.filter(q=>!q.chest).map(q=>q.weapon),
    shopCount:g.shopItems.length};
});
assert('shopNoRefresh',R.shop.first.weapon===R.shop.back.weapon&&JSON.stringify(R.shop.first.prices)===JSON.stringify(R.shop.back.prices),R.shop);
assert('shopBuyNoDuplicate',R.shop.soldBack&&R.shop.weaponBack===R.shop.first.weapon&&R.shop.groundBack.length===1&&R.shop.shopCount===3,R.shop);
R.chestStatue=await page.evaluate(()=>{
  const g=__game,p=g.player;
  const chestIdx=g.mapRooms.findIndex((r,i)=>i>0&&r.type!=='shop');
  const otherIdx=g.mapRooms.findIndex((r,i)=>i!==chestIdx);
  g.mapRooms[chestIdx].type='chest';delete g.mapRooms[chestIdx].pickupState;
  g.setCurRoom(chestIdx);g.buildRoom();
  const c0=g.pickups.find(q=>q.chest);
  const first=c0&&c0.weapon;
  g.stashGroundWeapons();g.setCurRoom(otherIdx);g.buildRoom();
  g.setCurRoom(chestIdx);g.buildRoom();
  const chestsBack=g.pickups.filter(q=>q.chest);
  const back=chestsBack[0]&&chestsBack[0].weapon;
  p.x=chestsBack[0].x;p.y=chestsBack[0].y;g.doPickup();
  g.stashGroundWeapons();g.setCurRoom(otherIdx);g.buildRoom();
  g.setCurRoom(chestIdx);g.buildRoom();
  const afterOpen=g.pickups.filter(q=>q.chest).map(q=>({weapon:q.weapon,opened:q.opened}));
  const statueIdx=otherIdx;g.mapRooms[statueIdx].type='statue';
  delete g.mapRooms[statueIdx].statueId;delete g.mapRooms[statueIdx].statueUsed;
  g.setCurRoom(statueIdx);g.buildRoom();
  const s0=g.statueObj.id;p.coins=9999;g.buyStatue();
  g.stashGroundWeapons();g.setCurRoom(chestIdx);g.buildRoom();
  g.setCurRoom(statueIdx);g.buildRoom();
  return{first,back,chestCount:chestsBack.length,afterOpen,statueFirst:s0,statueBack:g.statueObj.id,statueUsed:g.statueObj.used};
});
assert('chestNoRefresh',R.chestStatue.first===R.chestStatue.back&&R.chestStatue.chestCount===1,R.chestStatue);
assert('chestOpenNoDuplicate',R.chestStatue.afterOpen.every(q=>q.opened),R.chestStatue);
assert('statuePersists',R.chestStatue.statueFirst===R.chestStatue.statueBack&&R.chestStatue.statueUsed,R.chestStatue);
R.eliteChests=await page.evaluate(()=>{
  const g=__game;
  const idx=g.mapRooms.findIndex((r,i)=>i>0);const other=g.mapRooms.findIndex((r,i)=>i!==idx);
  g.mapRooms[idx].type='elite';g.mapRooms[idx].cleared=true;g.mapRooms[idx].rewarded=true;
  g.mapRooms[idx].pickupState=[{x:400,y:300,weapon:'bow',chest:true,opened:false},{x:600,y:300,whiteChest:true,chest:true,big:true,opened:false}];
  g.setCurRoom(idx);g.buildRoom();
  const first=g.pickups.filter(q=>q.chest).map(q=>q.weapon||'white');
  g.stashGroundWeapons();g.setCurRoom(other);g.buildRoom();
  g.setCurRoom(idx);g.buildRoom();
  const back=g.pickups.filter(q=>q.chest).map(q=>q.weapon||'white');
  return{first,back};
});
assert('eliteChestsPersist',JSON.stringify(R.eliteChests.first)===JSON.stringify(R.eliteChests.back)&&R.eliteChests.back.length===2,R.eliteChests);
assert('noPageError',errs.length===0,errs);
console.log(JSON.stringify(R,null,1));
await browser.close();
