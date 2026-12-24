"use strict";
DYNAMIC["kho:lich-su"]=function(){
  var items=[];
  state.stockIn.forEach(function(x){
    items.push({t:"Phiếu nhập "+x.prod.charAt(0).toLowerCase()+x.prod.slice(1),
      s:x.by+" tạo · "+x.time+" · "+x.qty+" "+x.unit+" · có ảnh chụp",
      badge:["Nhập","green"],cat:"nhap",acts:[["Chi tiết","stock-detail","in|"+x.id,"gray","eye"]]});
  });
  state.stockOut.forEach(function(x){
    items.push({t:"Phiếu xuất "+(x.why?x.why.charAt(0).toLowerCase()+x.why.slice(1):x.prod),
      s:x.by+" tạo · "+x.time+" · "+x.prod.charAt(0).toLowerCase()+x.prod.slice(1)+" "+x.qty+" "+x.unit+" · có ảnh chụp",
      badge:["Xuất","blue"],cat:"xuat",acts:[["Chi tiết","stock-detail","out|"+x.id,"gray","eye"]]});
  });
  state.khoChecks.forEach(function(c){
    items.push({t:"Phiếu kiểm "+c.prod.charAt(0).toLowerCase()+c.prod.slice(1),
      s:c.s,badge:["Kiểm",c.badge[1]],cat:"kiem",
      acts:[["Chi tiết","detail","Phiếu kiểm "+c.prod+"|Người kiểm:"+c.by+"|Kết quả:"+c.badge[0],"gray","eye"]]});
  });
  state.weighTickets.filter(function(t){return t.status==="Đã cân xong";}).forEach(function(t){
    items.push({t:"Phiếu cân "+t.id+" đã xong",
      s:t.sale+" tạo phiếu · "+(t.khoBy||MY_KHO)+" cân "+t.kg+" kg",
      badge:["Cân","amber"],cat:"can",
      acts:[["Xem ảnh cân","weigh-photo",t.id,"tinted","img"]]});
  });
  return {items:items};
};
/* Màn Kho phía Admin: từng phiếu cân / nhập / xuất / kiểm / chế biến /
   đề xuất của Kho hiện tại đây. Kho không tự xóa phiếu nào nên phía
   Kho không có icon thùng rác; chỉ Admin xóa được tại đây, xóa bắt
   buộc kèm lý do và ghi nhật ký tên tài khoản Admin. */
