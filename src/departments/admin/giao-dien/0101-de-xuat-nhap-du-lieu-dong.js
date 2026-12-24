"use strict";
DYNAMIC["admin:de-xuat-nhap"]=function(){
  return {items:state.khoSuggests.map(function(g){
    return {t:"Đề xuất nhập "+g.prod,
      s:g.by+" (Kho) đề xuất · "+g.qty+(g.note?" · "+g.note:""),
      badge:[g.status,"amber"],
      acts:[["Duyệt","approve-suggest",g.prod+"|"+g.by,"primary","check"],
            ["Từ chối","reject-suggest",g.prod+"|"+g.by,"danger-tinted","x"],
            ["Xóa đề xuất nhập "+g.id+" · "+g.prodLabel,"kho-del","de-xuat|"+g.id,"danger-tinted","trash"]]};
  })};
};
