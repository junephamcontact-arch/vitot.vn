"use strict";
DYNAMIC["admin:de-xuat-nhap"]=function(){
  return {items:state.khoSuggests.map(function(g){
    var acts=[["Chi tiết","detail","Đề xuất "+g.id+" · "+g.prodLabel+"|Người đề xuất:"+g.by+" (Kho)|Số lượng:"+g.qty+"|Lý do:"+(g.note||"—")+"|Trạng thái:"+g.status,"gray","eye"],
              ["Xóa đề xuất nhập "+g.id+" · "+g.prodLabel,"kho-del","de-xuat|"+g.id,"danger-tinted","trash"]];
    if(g.status==="Chờ duyệt"){
      acts.unshift(["Từ chối","reject-suggest",g.id,"danger-tinted","x"]);
      acts.unshift(["Duyệt","approve-suggest",g.id,"primary","check"]);
    }
    return {t:g.id+" · Đề xuất nhập "+g.prod,
      s:g.by+" (Kho) đề xuất · "+g.qty+(g.note?" · "+g.note:"")+" · "+g.time,
      badge:[g.status,g.status==="Đã duyệt"||g.status==="Đã nhập"?"green":g.status==="Từ chối"?"red":"amber"],
      acts:acts};
  })};
};

/* Tra cứu tồn: dữ liệu tồn thật, lọc còn / hết / sắp hết / lệch */
