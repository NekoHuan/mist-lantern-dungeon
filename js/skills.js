/* 霧燈地牢模組：六職業技能定義與數值（骨架照元氣騎士，名稱原創）
   傷害/冷卻/範圍/持續時間只改這裡；主程式 trySkill 只讀參數執行。
   冷卻對照原作（滿級約值）：雙持8s（本作因武器DPS尺度與擊殺延長，取9s＋總時長上限收斂）、
   翻滾0.6s（本作取1s，翻滾同時是位移無敵）、奧術閃電5s最多觸發5次、後續傷害遞增、末擊加倍、同敵最多2次（本作照此映射）、
   暗影之刃約5s擊殺刷新、毒氣炸彈4-6s毒圈6s每0.5s毒傷2（被動加成3，本作毒圈5s＋離開後中毒2s）、
   工程炮台冷卻9s（升級7s）持續10s、12血、單發2傷0暴擊、最多3座（第4座擠掉最舊）、升級後每秒1發追蹤飛彈有機率燃燒；本作照此：冷卻7s、持續10s、12血、最多3座、每秒1發飛彈，單發依本作小怪血（8-20）映射為3起隨大關+1。冷卻7s+持續10s平常最多2座，拿技能冷卻-30%天賦（4.9s）即可同時3座，與原作靠減冷卻疊3座相同。 */
const SKILLS={
  dual:{name:'雙持',icon:'🔫',cd:9,duration:4.5,killExtend:.4,maxDuration:6.5,
    up:{killExtend:.6,maxDuration:8,energyRegen:8},
    upDesc:'升級：雙持期間持續回復能量（每秒 +8），擊殺延長 0.6 秒（總時長上限 8 秒）',
    desc:'4.5 秒兩手各拿一把武器，擊殺延長 0.4 秒（總時長上限 6.5 秒），冷卻 9 秒'},
  chain:{name:'連鎖閃電',icon:'⚡',cd:5,targets:5,range:520,jumpRange:340,dmgBase:4,dmgPerAct:1,jumpBonus:1,lastMul:2,stun:.7,
    up:{dmgMul:1.5,stun:1.0},
    upDesc:'升級：閃電傷害 +50%，暈眩延長至 1 秒',
    desc:'閃電跳 5 隻、每跳傷害遞增、末跳加倍並暈眩，冷卻 5 秒'},
  roll:{name:'翻滾暴擊',icon:'🌀',cd:1,dashTime:.32,dashSpeed:560,invuln:.35,critBoost:.5,critWindow:1,
    up:{dashSpeed:700,critBoost:.85,critWindow:1.5},
    upDesc:'升級：翻滾距離更遠，之後下一擊暴擊率 +85%（1.5 秒內）',
    desc:'翻滾無敵 0.35 秒，之後下一擊暴擊率 +50%，冷卻 1 秒'},
  shadow:{name:'暗影突進',icon:'🗡️',cd:5,dash:220,corridor:34,targets:3,dmgBase:8,dmgPerAct:2,invuln:.35,refreshMax:4,
    up:{dmgBonus:4,comboMax:5,comboDmg:2},
    upDesc:'升級：斬擊傷害 +4，每次施放累積連擊（最多 5 層，每層再 +2 傷害）',
    desc:'沿途斬擊最多 3 隻，技能擊殺刷新（最多連刷 4 次），冷卻 5 秒'},
  poison:{name:'毒霧瓶',icon:'🧪',cd:5,bottles:3,throwDist:280,radius:92,duration:5,tick:.5,dmgBase:1,dmgPerAct:1,slow:1.2,linger:2,
    up:{bottlesBonus:2},
    upDesc:'升級：毒霧瓶數量 +2（3 瓶變 5 瓶，與散射天賦疊加）',
    desc:'丟出 3 瓶毒霧 5 秒，持續傷害＋減速，離開後中毒 2 秒，冷卻 5 秒'},
  turret:{name:'放置炮台',icon:'⚙️',cd:7,duration:10,hp:12,range:560,rate:1,dmgBase:2,dmgPerAct:1,max:3, /* 照元氣騎士：冷卻7秒、持續10秒、12血、最多3座、第4座擠掉最舊、每秒1發追蹤飛彈、不能暴擊；單發3/4/5（原作2，本作小怪血映射） */
    bulletSpeed:900,lead:1,homingTurn:3.2,homingTime:.9,burnChance:.35,burnTime:2,burnDmg:1, /* 追蹤飛彈：預判攔截＋追蹤轉向，有機率燃燒，不穿牆 */
    up:{dmgBonus:2,burnChance:.6,boom:72},
    upDesc:'升級：炮台飛彈變火箭彈，傷害 +2、命中爆炸範圍傷害、燃燒機率 60%',
    desc:'放置炮台（最多 3 座）自動射追蹤飛彈 10 秒，12 血可被打死，冷卻 7 秒'},
};
/* 舊技能（閃身/星爆/治療）存檔遷移：預設雙持 */
function normalizeSkill(k){return SKILLS[k]?k:'dual'}
