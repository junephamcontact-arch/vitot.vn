"use strict";
DYNAMIC["vandon:doi-soat-cod"]=function(){
  var st=orderStats();
  var heldTotal=0,paidTotal=0;
  var items=SHIP5.map(function(n){
    var held=0,fee=0,done=0;
    todayOrders().forEach(function(o){
      if(o.ship===n&&o.stage==="done"){ held+=o.codCollected||0; fee+=o.feeCollected||0; done++; }
    });
    var paid=Math.min(held,state.codPaid[n]||0);
    heldTotal+=held; paidTotal+=paid;
    return {t:n,s:"Ship "+n+" đã giao "+done+" đơn · COD đang giữ "+fmtMoney(held)+" · đã nộp "+fmtMoney(paid)+" · phí ship "+fmtMoney(fee)+" · "+MY_VANDON+" đối soát",
      amt:fmtMoney(held-paid),amtSub:"còn cần nộp",
      badge:[held-paid>0?"Chưa nộp đủ":"Đã nộp đủ",held-paid>0?"amber":"green"],
      acts:[["Đối soát","form:cod-check",n,"primary","check"],["Chi tiết","go","vandon:giam-sat-ship","gray","route"]]};
  });
  return {
    kpis:[["wallet","COD chưa thu",fmtMoney(SNAP.codUnpaidToday).replace("đ","<small>đ</small>"),SNAP.codUnpaidTodayN+" đơn tạo hôm nay","warn","",""],
          ["truck","Chưa thu COD",fmtMoney(SNAP.codDeliveredUnpaid).replace("đ","<small>đ</small>"),SNAP.codDeliveredUnpaidN+" đơn · lớn nhất #251098 3.454.500đ","warn","",""],
          ["receipt","Đã thu tiền",fmtMoney(SNAP.collected).replace("đ","<small>đ</small>"),SNAP.collectedOrders+" đơn · tiền mặt "+fmtMoney(SNAP.cash)+" · chuyển khoản "+fmtMoney(SNAP.transfer),"","",""],
          ["clock","Hạn nộp COD","22:00","Hôm nay","","",""]],
    items:items
  };
};
