"use strict";
(function(){
  var nm="Sale Parttime trực ca";
  if(!state.ktRoster.some(function(p){
      return p.name===nm; })){
    var p=ktPerson(nm,"sale","Sale Parttime","Đã đặt",
      "Chưa cài","Parttime","13:31","","30/06/2027");
    p.contractType="Cộng tác viên / Parttime";
    state.ktRoster.push(p);
  }
  if(!state.ktSalary.some(function(x){
      return x.name===nm; }))
    state.ktSalary.push({id:"l11",name:nm,dept:"sale",
      base:0,bonus:0,fine:0,st:"Chưa chốt",tone:"amber"});
  state.workForms=state.workForms||{};
  state.workForms[nm]="Parttime";
  state.wsCalModes=state.wsCalModes||{};
  state.shiftTimes=state.shiftTimes||{};
  [1,2,3,4,5,7,8,9,10,11,12,14,15].forEach(function(d){
    var iso="2026-12-"+(d<10?"0":"")+d;
    if(!state.wsCalModes["sale|"+nm+"|"+iso]){
      state.wsCalModes["sale|"+nm+"|"+iso]="parttime";
      state.shiftTimes[nm+"|"+iso]="13:30–19:00";
    }
  });
  state.hrPayAdjust=state.hrPayAdjust||{};
  if(!state.hrPayAdjust["sale|"+nm])
    state.hrPayAdjust["sale|"+nm]
      ={days:12,hours:64.5,ot:0,leave:0,missing:0};
})();
