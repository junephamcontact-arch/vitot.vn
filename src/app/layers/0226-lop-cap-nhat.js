"use strict";
(function tnInit(){
  var paidAt={son:"19:48",chien:"19:35",dan:"20:05",bao:"18:57",hoang:"20:12"};
  state.ktCod.forEach(function(x){
    if(x.paidAt===undefined) x.paidAt=paidAt[x.id]||"";
    if(x.billVia===undefined){ x.billVia=""; x.billAt=""; x.billUrl=""; }
    if(x.confirmedBy===undefined){ x.confirmedBy=""; x.confirmedAt=""; }
  });
  var tm1=tnRow(state.tnTien,"tm1"), tm2=tnRow(state.tnTien,"tm2"),
      ck1=tnRow(state.tnTien,"ck1"), ck3=tnRow(state.tnTien,"ck3");
  if(tm1.counted===undefined){ tm1.counted=tm1.amount; tm1.countedBy=TN_ME; tm1.countedAt=""; }
  if(tm2.fundAmount===undefined){ tm2.fundAmount=tm2.amount; tm2.fundBy="Ca sáng";
    tm2.fundTo=TN_ME; tm2.fundAt="07:30"; }
  if(ck1.bank===undefined){ ck1.bank=ck1.amount; ck1.bankCount=41;
    ck1.bankAt="11:40"; ck1.bankBy=TN_ME; }
  if(ck3.debtRemain===undefined){ ck3.debtRemain=12450000;
    ck3.debtBy=TN_ME; ck3.debtAt=""; }
  state.tnPhiQuay.forEach(function(x){
    if(x.paidBy===undefined){ x.paidBy=TN_ME; x.paidAt=""; x.remindedAt=""; }
  });
  state.tnCa.forEach(function(x){
    if(x.closedBy===undefined){ x.closedBy=""; x.closedAt="";
      x.fundHandover=0; x.fundTo=""; x.sentKtAt=""; }
  });
  state.tnDoiSoat.forEach(function(x){
    if(x.confirmedBy===undefined){ x.confirmedBy=""; x.confirmedAt=""; }
  });
})();
