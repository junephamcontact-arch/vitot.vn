"use strict";
DYNAMIC["kho:de-xuat-nhap"]=function(){
  return {items:state.khoSuggests.map(function(g){
    return {t:"Đề xuất nhập "+g.prod+" · "+g.qty,
      s:g.by+" đề xuất · đang chờ June (Admin) duyệt",
      badge:[g.status,"amber"],
      acts:[["Chi tiết","detail","Đề xuất "+g.prod+"|Người đề xuất:"+g.by+" (Quản lí Kho)|Số lượng:"+g.qty+"|Người duyệt:June (Admin)|Trạng thái:"+g.status,"gray","eye"]]};
  })};
};
