/* 霧燈地牢模組：六職業技能定義與數值（骨架照元氣騎士，名稱原創）
   傷害/冷卻/範圍/持續時間只改這裡；主程式 trySkill 只讀參數執行。
   冷卻對照原作（滿級約值）：雙持8s（本作因武器DPS尺度與擊殺延長，取9s＋延長上限收斂）、
   翻滾0.6s（本作取1s，翻滾同時是位移無敵）、奧術閃電5s最多觸發5次、後續傷害遞增、末擊加倍、同敵最多2次（本作照此映射）、
   暗影之刃約5s擊殺刷新、毒氣炸彈4-6s毒圈6s每0.5s毒傷2（被動加成3，本作毒圈5s＋離開後中毒2s）、
   工程炮台7s持續約10s低單發（本作10s持續9s、單發下修、不能暴擊；自動火力支援須可靠命中：預判攔截＋有限追蹤，參數在此）。 */
const SKILLS={
  dual:{name:'雙持連射',icon:'🔫',cd:9,duration:4.5,killExtend:.4,maxDuration:6.5,
    desc:'4.5 秒雙倍射速，擊殺延長 0.4 秒（上限剩餘 6.5 秒），冷卻 9 秒'},
  chain:{name:'連鎖閃電',icon:'⚡',cd:5,targets:5,range:520,jumpRange:340,dmgBase:4,dmgPerAct:1,jumpBonus:1,lastMul:2,stun:.7,
    desc:'閃電跳 5 隻、每跳傷害遞增、末跳加倍並暈眩，冷卻 5 秒'},
  roll:{name:'翻滾暴擊',icon:'🌀',cd:1,dashTime:.32,dashSpeed:560,invuln:.35,critBoost:.5,critWindow:1,
    desc:'翻滾無敵 0.35 秒，之後下一擊暴擊率 +50%，冷卻 1 秒'},
  shadow:{name:'暗影突進',icon:'🗡️',cd:5,dash:220,corridor:34,targets:3,dmgBase:8,dmgPerAct:2,invuln:.35,refreshMax:4,
    desc:'沿途斬擊最多 3 隻，技能擊殺刷新（最多連刷 4 次），冷卻 5 秒'},
  poison:{name:'毒霧瓶',icon:'🧪',cd:5,bottles:3,throwDist:280,radius:92,duration:5,tick:.5,dmgBase:1,dmgPerAct:1,slow:1.2,linger:2,
    desc:'丟出 3 瓶毒霧 5 秒，持續傷害＋減速，離開後中毒 2 秒，冷卻 5 秒'},
  turret:{name:'放置炮台',icon:'⚙️',cd:10,duration:9,range:560,rate:.45,dmgBase:3,dmgPerAct:1,engineerBonus:1,max:1, /* 單發5/6/7（大關1/2/3，含機關師被動）、9秒約20發總傷約100：技能要有存在感，小怪血9-20約2-4發收一隻 */
    bulletSpeed:1250,lead:1,homingTurn:2.4,homingTime:.55, /* 預判攔截＋有限追蹤：打得到移動敵人，不穿牆不無限追 */
    desc:'放置炮台自動射擊 9 秒（預判追蹤移動敵人），冷卻 10 秒'},
};
/* 舊技能（閃身/星爆/治療）存檔遷移：預設雙持連射 */
function normalizeSkill(k){return SKILLS[k]?k:'dual'}
