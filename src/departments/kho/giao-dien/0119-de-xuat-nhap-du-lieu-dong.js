"use strict";
DYNAMIC["kho:de-xuat-nhap"]=function(){
  return {items:state.khoSuggests.map(function(g){
    var acts=[["Chi tiết","detail","Đề xuất "+g.id+" · "+g.prodLabel+"|Người đề xuất:"+g.by+"|Số lượng:"+g.qty+"|Lý do:"+(g.note||"—")+"|Trạng thái:"+g.status+(g.approvedBy?"|Người duyệt:"+g.approvedBy:"")+(g.rejectReason?"|Lý do từ chối:"+g.rejectReason:""),"gray","eye"]];
    if(g.status==="Đã duyệt") acts.unshift(["Tạo phiếu nhập","form:stock-in","suggest|"+g.id,"primary","in"]);
    return {t:g.id+" · Đề xuất nhập "+g.prod+" · "+g.qty,
      s:g.by+" đề xuất · "+g.time+(g.note?" · "+g.note:"")
        +(g.status==="Chờ duyệt"?" · đang chờ June (Admin) duyệt":g.status==="Đã duyệt"?" · "+g.approvedBy+" đã duyệt, tạo phiếu nhập khi hàng về":g.status==="Từ chối"?" · "+g.approvedBy+" từ chối: "+(g.rejectReason||""):" · đã nhập hàng"),
      badge:[g.status,g.status==="Đã duyệt"||g.status==="Đã nhập"?"green":g.status==="Từ chối"?"red":"amber"],
      acts:acts};
  })};
};
