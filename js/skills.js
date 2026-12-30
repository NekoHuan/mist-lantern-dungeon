/* 霧燈地牢模組：六職業技能定義與數值（骨架照元氣騎士，名稱原創）
   傷害/冷卻/範圍/持續時間只改這裡；主程式 trySkill 只讀參數執行。 */
const SKILLS={
  dual:{name:'雙持連射',icon:'🔫',cd:10,duration:5,killExtend:.5,maxDuration:8,
    desc:'5 秒雙倍射速，擊殺延長 0.5 秒（上限剩餘 8 秒），冷卻 10 秒'},
  chain:{name:'連鎖閃電',icon:'⚡',cd:7,targets:4,range:520,jumpRange:340,dmgBase:7,dmgPerAct:2,stun:.8,
    desc:'閃電跳 4 隻敵人並暈眩 0.8 秒，冷卻 7 秒'},
  roll:{name:'翻滾暴擊',icon:'🌀',cd:2.5,dashTime:.32,dashSpeed:560,invuln:.35,critBoost:.5,critWindow:1,
    desc:'翻滾無敵 0.35 秒，之後下一擊暴擊率 +50%，冷卻 2.5 秒'},
  shadow:{name:'暗影突進',icon:'🗡️',cd:6,dash:220,corridor:34,targets:3,dmgBase:8,dmgPerAct:2,invuln:.35,refreshMax:4,
    desc:'沿途斬擊最多 3 隻，技能擊殺刷新（最多連刷 4 次），冷卻 6 秒'},
  poison:{name:'毒霧瓶',icon:'🧪',cd:7,bottles:3,throwDist:280,radius:82,duration:3.5,tick:.5,dmgBase:2,dmgPerAct:1,slow:1,
    desc:'丟出 3 瓶毒霧，持續傷害＋減速 3.5 秒，冷卻 7 秒'},
  turret:{name:'放置炮台',icon:'⚙️',cd:14,duration:10,range:560,rate:.5,dmgBase:5,dmgPerAct:1,engineerBonus:1,max:1,
    desc:'放置炮台自動射擊 10 秒，冷卻 14 秒'},
};
/* 舊技能（閃身/星爆/治療）存檔遷移：預設雙持連射 */
function normalizeSkill(k){return SKILLS[k]?k:'dual'}
