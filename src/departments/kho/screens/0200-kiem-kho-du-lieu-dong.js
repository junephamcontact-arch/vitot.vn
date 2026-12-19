"use strict";
DYNAMIC["kho:kiem-kho"]=function(){
  return {items:state.khoChecks.map(function(c){
    var acts=[["Chi tiết","detail","Phiếu kiểm "+c.id+" · "+c.prod+"|Người kiểm:"+c.by+"|Tồn sổ:"+fmtQty(c.book)+" "+c.unit+"|Thực tế:"+fmtQty(c.real)+" "+c.unit+"|Lệch:"+fmtQty(c.diff)+" "+c.unit+"|Trạng thái:"+c.status+(c.explain?"|Giải trình:"+c.explain+" ("+c.explainBy+")":"")+(c.approvedBy?"|Người duyệt:"+c.approvedBy:""),"gray","eye"]];
    if(c.status==="Chờ giải trình") acts.unshift(["Giải trình","form:explain",c.id,"primary","edit"]);
    if(c.status==="Đã giải trình") acts.unshift(["Duyệt giải trình","check-approve",c.id,"primary","check"]);
    return {t:c.id+" · Kiểm "+c.prod.charAt(0).toLowerCase()+c.prod.slice(1),
      s:c.by+" kiểm · tồn sổ "+fmtQty(c.book)+" "+c.unit+" · thực tế "+fmtQty(c.real)+" "+c.unit+" · "+c.time
        +(c.explain?" · giải trình: "+c.explain:"")+(c.approvedBy?" · "+c.approvedBy+" đã duyệt":""),
      amt:c.diff?("Lệch "+fmtQty(c.diff)+" "+c.unit):"Khớp",
      badge:[c.status,c.status==="Khớp"||c.status==="Đã duyệt"?"green":c.status==="Đã giải trình"?"blue":"amber"],
      acts:acts};
  })};
};

/* Chế biến: mẻ thật, thành phẩm / dư riêng / hủy ảnh + lý do / hao hụt */
