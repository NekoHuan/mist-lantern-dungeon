/* 提示文字稽核(2027-01-02):原作圖示只在小地圖,門口無徽章/箭頭,無出口引導膠囊,
   toast 與互動標籤只留短句,不寫說明書 */
import {readFileSync} from 'fs';
import {chromium} from 'playwright-core';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const R={};const assert=(n,c,i)=>{R[n]={passed:!!c,info:i};if(!c)console.log('FAIL',n,JSON.stringify(i))};
assert('noDoorBadge',!src.includes('DOOR_ICONS')&&!src.includes('目的地圖示：門洞旁'));
assert('noExitGuideCapsule',src.includes('function drawExitGuide(){ /* 原作無出口引導膠囊'));
assert('noInstructionToast',!/(跟著金色箭頭|清完房間門打開|走近門，點|十字五房，往上打|守住左邊星核石！準備時間|門打開了，跟著)/.test(src));
const toastLines=src.split('\n').filter(l=>l.includes('toast(')&&!l.includes('function toast'));
const longToasts=toastLines.filter(l=>{const m=l.match(/'([^']*)'/g)||[];return m.some(x=>x.length>26)});
assert('toastShort',longToasts.length===0,longToasts.slice(0,5));
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(300);
R.lobby=await page.evaluate(()=>({toast:document.getElementById('toast').classList.contains('on'),
  labels:__game.lobbySpots().map(s=>s.label)}));
assert('lobbyNoToast',R.lobby.toast===false,R.lobby);
/* 每日因子是懸賞榜本來要看的資訊,例外;其餘標籤須短 */
assert('lobbyLabelsShort',R.lobby.labels.filter(l=>!l.startsWith('每日挑戰')).every(l=>l.length<=24),R.lobby.labels);
await page.evaluate(()=>__game.start('normal'));await page.waitForTimeout(500);
R.main=await page.evaluate(()=>({toast:document.getElementById('toast').classList.contains('on'),
  prog:document.getElementById('roomProg').textContent,rules:__game.modeRules()}));
assert('mainNoEntryToast',R.main.toast===false,R.main);
assert('hudNoRoomType',!/起點房|戰鬥房|傳送門房/.test(R.main.prog),R.main.prog);
assert('exitGuideOff',R.main.rules.exitGuide===false&&R.main.rules.minimap===true,R.main.rules);
await page.evaluate(()=>__game.startBossRush());await page.waitForTimeout(500);
R.rush=await page.evaluate(()=>({toast:document.getElementById('toast').classList.contains('on'),
  prog:document.getElementById('roomProg').textContent}));
assert('rushShortLabel',R.rush.prog.includes('試煉之地')&&!/起點房|Boss房|寶箱房/.test(R.rush.prog),R.rush);
console.log(JSON.stringify({R,errs},null,1));
await browser.close();
const failed=Object.entries(R).filter(([k,v])=>v&&v.passed===false);
if(errs.length||failed.length){console.log('FAILED',failed.map(f=>f[0]),errs);process.exit(1)}
console.log('hints-audit-test OK');
