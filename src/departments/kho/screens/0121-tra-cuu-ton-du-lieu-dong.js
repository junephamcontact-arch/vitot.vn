"use strict";
DYNAMIC["kho:tra-cuu-ton"]=function(){
  return {items:state.inventory.map(function(x){
    var diff=Math.round((x.real-x.book)*100)/100;
    var cat=x.real<=0?"het":diff!==0?"lech":x.real<x.min?"sap-het":"con";
    var badge=x.real<=0?["Hết hàng","red"]:diff!==0?["Lệch tồn","amber"]:x.real<x.min?["Sắp hết","amber"]:["Còn hàng","green"];
    return {t:x.prod,s:"Tồn sổ "+fmtQty(x.book)+" "+x.unit+" · tồn thực tế "+fmtQty(x.real)+" "+x.unit
        +" · mức tối thiểu "+fmtQty(x.min)+" "+x.unit+" · "+x.checkedBy+" kiểm gần nhất "+x.checkTime
        +(diff!==0?" · lệch "+fmtQty(diff)+" "+x.unit+" chờ giải trình":""),
      amt:fmtQty(x.real)+" "+x.unit,badge:badge,cat:cat,
      acts:[["Chi tiết","inv-detail",x.prod,"gray","eye"],
            diff!==0?["Giải trình","go","kho:kiem-kho","tinted","edit"]:["Đề xuất nhập","go","kho:de-xuat-nhap","tinted","in"]]};
  })};
};

/* Lịch kho: đăng ký ca thật */
