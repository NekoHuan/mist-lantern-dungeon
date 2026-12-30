/* 霧燈地牢模組：三技能定義（雙持連射/連鎖閃電/翻滾暴擊） */
const SKILLS={
  dual:{name:'雙持連射',icon:'🔫',cd:10,desc:'5 秒雙倍射速，擊殺延長 0.5 秒，冷卻 10 秒'},
  chain:{name:'連鎖閃電',icon:'⚡',cd:6,desc:'閃電跳 4 隻敵人，高傷害＋暈眩 1 秒，冷卻 6 秒'},
  roll:{name:'翻滾暴擊',icon:'🌀',cd:2.5,desc:'翻滾無敵 0.35 秒，之後 1 秒暴擊率大幅提升，冷卻 2.5 秒'},
  shadow:{name:'暗影突進',icon:'🗡️',cd:6,desc:'突進斬擊高傷害，擊殺刷新冷卻，冷卻 6 秒'},
  poison:{name:'毒霧瓶',icon:'🧪',cd:7,desc:'丟出毒霧持續傷害＋減速，冷卻 7 秒'},
  turret:{name:'放置炮台',icon:'⚙️',cd:12,desc:'放置炮台自動射擊 12 秒，冷卻 12 秒'},
};
/* 舊技能（閃身/星爆/治療）存檔遷移：預設雙持連射 */
function normalizeSkill(k){return SKILLS[k]?k:'dual'}
