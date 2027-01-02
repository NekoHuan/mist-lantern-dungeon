/* 彈窗點背景/X 關閉＋玩法說明分區（2027-01-02 使用者定案）
   資訊型面板點背景或右上 X 關閉；確認/還原點背景＝取消不扣款不覆蓋；
   天賦三選一與結算必須選擇，點背景不關；底部按鈕避 iPhone home 條。 */
import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const errs=[],fails=[];
const ok=(name,cond)=>{console.log((cond?'✅ ':'❌ ')+name);if(!cond)fails.push(name)};
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(''+e));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);await page.click('#btnEnter');await page.waitForTimeout(500);
const isOn=id=>page.evaluate(i=>document.getElementById(i).classList.contains('on'),id);
const backdrop=id=>page.click('#'+id,{position:{x:14,y:14}});
const clickX=id=>page.click('#'+id+' .closeX');

/* 設定：點背景關、X 關、底部按鈕避 home 條、X 在安全區內 */
await page.click('#btnSettings');await page.waitForTimeout(250);
ok('設定開啟',await isOn('scrSettings'));
const geo=await page.evaluate(()=>{
  const x=document.querySelector('#scrSettings .closeX').getBoundingClientRect();
  const panel=document.querySelector('.settingsPanel').getBoundingClientRect();
  return {noBottomBtn:!document.getElementById('btnSettingsClose'),panelBottomGap:innerHeight-panel.bottom,
    xRightGap:innerWidth-x.right,xTop:x.top,xSize:x.width}});
console.log('geo',JSON.stringify(geo));
ok('X 彈窗無底部回小屋鈕、內容區加高貼近底部',geo.noBottomBtn&&geo.panelBottomGap<60);
ok('右上 X 在畫面內且觸控夠大',geo.xRightGap>=10&&geo.xTop>=8&&geo.xSize>=44);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/230-settings-x-phone.png'});
await backdrop('scrSettings');await page.waitForTimeout(150);
ok('設定點背景關閉',!(await isOn('scrSettings')));
await page.click('#btnSettings');await page.waitForTimeout(200);
await clickX('scrSettings');await page.waitForTimeout(150);
ok('設定點 X 關閉',!(await isOn('scrSettings')));

/* 說明：分區四模式目標、點背景關 */
ok('設定內無玩法說明入口（只留小屋書櫃）',await page.evaluate(()=>!document.getElementById('btnSettingsHelp')));
await page.evaluate(()=>{const s=__game.lobbySpots().find(s=>s.kind==='lobbyHelp');
  __game.player.x=s.x;__game.player.y=s.y+60;__game.snapCam()});
await page.waitForTimeout(300);
await page.evaluate(()=>__game.doPickup());await page.waitForTimeout(250);
const help=await page.evaluate(()=>({secs:document.querySelectorAll('#helpBody .helpSec').length,
  text:document.getElementById('helpBody').textContent}));
ok('說明六分區（操作＋四模式＋星屑）',help.secs===6);
for(const k of ['基本操作','主線冒險','打完 3 大關','無盡模式','撐越久越好','Boss 連戰','連打 12 隻精英 Boss','每日挑戰','挑戰因子'])
  ok('說明含「'+k+'」',help.text.includes(k));
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/230-help-phone.png'});
await page.evaluate(()=>{document.getElementById('helpBody').scrollTop=9999});
await page.waitForTimeout(150);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/231-help-modes-phone.png'});
await backdrop('scrHelp');await page.waitForTimeout(150);
ok('說明點背景關閉、回小屋',!(await isOn('scrHelp'))&&!(await isOn('scrSettings')));

/* 紀錄/技能選擇/扭蛋/技能升級：點背景關 */
ok('全部 X 彈窗都沒有底部回小屋鈕',await page.evaluate(()=>
  !document.querySelector('#scrHelp #btnHelpClose,#scrRecords #btnRecordsClose,#scrSkill #btnSkillCancel,#scrGacha #btnGachaClose,#scrSkillUp #btnSkillUpClose,#scrSettings #btnSettingsClose')));
for(const [id,open] of [['scrRecords',()=>page.evaluate(()=>{__game.renderRecords();document.getElementById('scrRecords').classList.add('on')})],
    ['scrSkill',()=>page.evaluate(()=>__game.showSkillPick())],
    ['scrGacha',()=>page.evaluate(()=>__game.openGacha())],
    ['scrSkillUp',()=>page.evaluate(()=>__game.openSkillUp())]]){
  await open();await page.waitForTimeout(250);
  ok(id+' 開啟',await isOn(id));
  await backdrop(id);await page.waitForTimeout(150);
  ok(id+' 點背景關閉',!(await isOn(id)));
}

/* 確認框點背景＝取消，不扣款、callback 不執行 */
const before=await page.evaluate(()=>{window.__cb=false;
  __game.showConfirm('測試？','花費 50 星屑','確定',()=>{window.__cb=true});
  return __game.metaStardust()});
await page.waitForTimeout(200);await backdrop('scrConfirm');await page.waitForTimeout(150);
const after=await page.evaluate(()=>({cb:window.__cb,dust:__game.metaStardust()}));
ok('確認框點背景關閉',!(await isOn('scrConfirm')));
ok('確認框點背景不執行不扣款',after.cb===false&&after.dust===before);

/* 還原框點背景＝取消，回到設定不覆蓋 */
await page.click('#btnSettings');await page.waitForTimeout(200);
await page.click('#btnBackupRestore');await page.waitForTimeout(200);
ok('還原框開啟',await isOn('scrRestore'));
await backdrop('scrRestore');await page.waitForTimeout(150);
ok('還原框點背景取消、設定還在',!(await isOn('scrRestore'))&&(await isOn('scrSettings')));
await clickX('scrSettings');await page.waitForTimeout(150);

/* 天賦三選一與結算：點背景不關（必須選擇） */
await page.evaluate(()=>__game.showTalent(()=>{}));await page.waitForTimeout(250);
await backdrop('scrTalent');await page.waitForTimeout(150);
ok('天賦選擇點背景不關',await isOn('scrTalent'));
ok('天賦選擇沒有 X',await page.evaluate(()=>!document.querySelector('#scrTalent .closeX')));
await page.click('#talentCards .talentCard');await page.waitForTimeout(200);
ok('選天賦後關閉',!(await isOn('scrTalent')));
await page.evaluate(()=>document.getElementById('scrEnd').classList.add('on'));
await page.waitForTimeout(150);await backdrop('scrEnd');await page.waitForTimeout(150);
ok('結算點背景不關',await isOn('scrEnd'));
ok('結算沒有 X',await page.evaluate(()=>!document.querySelector('#scrEnd .closeX')));
await page.evaluate(()=>document.getElementById('scrEnd').classList.remove('on'));

/* 暫停點背景＝繼續戰鬥；暫停說明不再寫每模式都到 3-5 */
await page.evaluate(()=>{__game.start();__game.setPause(true)});await page.waitForTimeout(300);
ok('暫停開啟',await isOn('scrPause'));
ok('暫停沒有 X（照原作三鈕）',await page.evaluate(()=>!document.querySelector('#scrPause .closeX')));
ok('確認/還原沒有 X（照原作取消鈕）',await page.evaluate(()=>!document.querySelector('#scrConfirm .closeX')&&!document.querySelector('#scrRestore .closeX')));
const pauseText=await page.evaluate(()=>document.querySelector('#scrPause .helpList').textContent);
ok('暫停目標依模式寫、不再一路打到 3-5',pauseText.includes('依模式不同')&&!pauseText.includes('一路打到 3-5'));
await backdrop('scrPause');await page.waitForTimeout(150);
ok('暫停點背景繼續戰鬥',!(await isOn('scrPause'))&&(await page.evaluate(()=>__game.state))==='play');

console.log('errs',errs);
await browser.close();
if(errs.length||fails.length){console.log('失敗：'+fails.join('、'));process.exit(1)}
console.log('backdrop-help 全通過');
