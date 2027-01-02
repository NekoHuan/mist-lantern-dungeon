/* 提燈小屋全面稽核檢查（2027-01-01 使用者要求全部確認）
   花星屑都要二次確認：解鎖角色/保險箱/扭蛋/技能升級，點一下不直接扣、取消不扣、確定才扣；
   主線大門有進行中存檔時確認才覆蓋；技能升級頁左選中右詳情、選中不花錢。
   用法：node tools/lobby-confirm-test.mjs */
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
const confirmOn=()=>page.evaluate(()=>document.getElementById('scrConfirm').classList.contains('on'));
const stardust=()=>page.evaluate(()=>__game.metaStardust());
await page.evaluate(()=>__game.addStardust(5000));

/* 解鎖角色：靠近遊俠點互動→確認框，取消不扣、確定才扣 120 */
await page.evaluate(()=>{const g=__game,sp=g.lobbySpots().find(s=>s.kind==='lobbyChar'&&s.char==='ranger');
  g.player.x=sp.x;g.player.y=sp.y+40;g.doPickup()});
out.charConfirm=await confirmOn();out.charBefore=await stardust();
await page.click('#btnConfirmCancel');await page.waitForTimeout(150);
out.charCancel={stardust:await stardust(),unlocked:await page.evaluate(()=>__game.charUnlocked('ranger'))};
await page.evaluate(()=>__game.doPickup());
await page.click('#btnConfirmOk');await page.waitForTimeout(200);
out.charOk={stardust:await stardust(),unlocked:await page.evaluate(()=>__game.charUnlocked('ranger'))};

/* 保險箱：取消不扣、確定升級扣費 */
await page.evaluate(()=>{const g=__game,sp=g.lobbySpots().find(s=>s.kind==='lobbySafe');
  g.player.x=sp.x;g.player.y=sp.y+40;g.doPickup()});
out.safeConfirm=await confirmOn();const safeBefore=await stardust();
await page.click('#btnConfirmCancel');await page.waitForTimeout(150);
out.safeCancel={stardust:await stardust(),lv:await page.evaluate(()=>__game.safeInfo().lv)};
await page.evaluate(()=>__game.doPickup());
await page.click('#btnConfirmOk');await page.waitForTimeout(200);
out.safeOk={spent:safeBefore-(await stardust()),lv:await page.evaluate(()=>__game.safeInfo().lv)};

/* 扭蛋：按抽一次先確認，取消不扣、確定扣 50 */
await page.evaluate(()=>__game.openGacha());
await page.click('#btnGachaRoll');await page.waitForTimeout(150);
out.gachaConfirm=await confirmOn();const gachaBefore=await stardust();
await page.click('#btnConfirmCancel');await page.waitForTimeout(150);
out.gachaCancel={stardust:await stardust()};
await page.click('#btnGachaRoll');await page.waitForTimeout(150);
await page.click('#btnConfirmOk');await page.waitForTimeout(1200);
out.gachaOk={spent:gachaBefore-(await stardust())};
await page.click('#scrGacha .closeX');await page.waitForTimeout(200);

/* 技能升級頁：選中只看詳情不扣錢；按升級先確認；取消不扣；確定扣 300 */
await page.evaluate(()=>{__game.buyCharUnlock('mage',__game.CHARACTERS.mage.name);__game.openSkillUp()});
const suBefore=await stardust();
await page.click('[data-skillup="mage"]');await page.waitForTimeout(150);
out.skillUpSelect={stardust:await stardust(),
  detail:await page.evaluate(()=>document.getElementById('skillUpDetail').textContent)};
await page.click('#btnSkillUpBuy');await page.waitForTimeout(150);
out.skillUpConfirm={on:await confirmOn(),stardust:await stardust(),
  body:await page.evaluate(()=>document.getElementById('confirmBody').textContent)};
await page.click('#btnConfirmCancel');await page.waitForTimeout(150);
out.skillUpCancel={stardust:await stardust(),owned:await page.evaluate(()=>__game.skillUpOwned('mage'))};
await page.click('#btnSkillUpBuy');await page.waitForTimeout(150);
await page.click('#btnConfirmOk');await page.waitForTimeout(250);
out.skillUpOk={spent:suBefore-(await stardust()),owned:await page.evaluate(()=>__game.skillUpOwned('mage'))};
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/204-skill-up-detail.png'});
await page.click('#scrSkillUp .closeX');await page.waitForTimeout(200);

/* 主線大門：有進行中存檔先確認，取消保留存檔、確定才開始新冒險 */
await page.evaluate(()=>{__game.start('normal');__game.saveGame();__game.enterLobby();
  const g=__game,sp=g.lobbySpots().find(s=>s.kind==='lobbyMain');
  g.player.x=sp.x;g.player.y=sp.y+40;g.doPickup()});
out.mainConfirm=await confirmOn();
await page.click('#btnConfirmCancel');await page.waitForTimeout(200);
out.mainCancel={save:await page.evaluate(()=>!!localStorage.getItem('mistLanternSaveV1')),
  room:await page.evaluate(()=>__game.roomType)};
await page.evaluate(()=>__game.doPickup());
await page.click('#btnConfirmOk');await page.waitForTimeout(400);
out.mainOk={mode:await page.evaluate(()=>__game.mode),act:await page.evaluate(()=>__game.act),
  room:await page.evaluate(()=>__game.roomType)};

out.errs=errs;
out.ok=errs.length===0&&out.charConfirm&&out.charCancel.stardust===out.charBefore&&!out.charCancel.unlocked
  &&out.charOk.unlocked&&out.charBefore-out.charOk.stardust===120
  &&out.safeConfirm&&out.safeCancel.lv===0&&out.safeOk.lv===1&&out.safeOk.spent>0
  &&out.gachaConfirm&&out.gachaCancel.stardust===gachaBefore&&out.gachaOk.spent===50
  &&out.skillUpSelect.stardust===suBefore&&out.skillUpSelect.detail.includes('連鎖閃電')
  &&out.skillUpSelect.detail.includes('升級後')
  &&out.skillUpConfirm.on&&out.skillUpConfirm.stardust===suBefore&&out.skillUpConfirm.body.includes('300')
  &&out.skillUpCancel.stardust===suBefore&&!out.skillUpCancel.owned
  &&out.skillUpOk.spent>0&&out.skillUpOk.spent<=300&&out.skillUpOk.owned /* 成就獎勵可能回補星屑，淨支出<=300 */
  &&out.mainConfirm&&out.mainCancel.save&&out.mainCancel.room==='lobby'
  &&out.mainOk.mode==='main'&&out.mainOk.act===1&&out.mainOk.room!=='lobby';
console.log(JSON.stringify(out,null,1));
await browser.close();
process.exit(out.ok?0:1);
