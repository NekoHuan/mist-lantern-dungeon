/* 霧燈地牢模組：三技能定義（雙持連射/連鎖閃電/翻滾暴擊） */
const SKILLS={
  dual:{name:'雙持連射',icon:'🔫',cd:10,desc:'5 秒雙倍射速，擊殺延長 0.5 秒，冷卻 10 秒'},
  chain:{name:'連鎖閃電',icon:'⚡',cd:6,desc:'閃電跳 4 隻敵人，高傷害＋暈眩 1 秒，冷卻 6 秒'},
  roll:{name:'翻滾暴擊',icon:'🌀',cd:2.5,desc:'翻滾無敵 0.35 秒，之後 1 秒暴擊率大幅提升，冷卻 2.5 秒'},
};
/* 舊技能（閃身/星爆/治療）存檔遷移：預設雙持連射 */
function normalizeSkill(k){return SKILLS[k]?k:'dual'}
