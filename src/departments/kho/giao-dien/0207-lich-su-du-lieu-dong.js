"use strict";
DYNAMIC["kho:lich-su"]=function(){
  var items=[];
  state.stockIn.forEach(function(x){
    items.push({t:x.id+" · Phiếu nhập "+x.prod.charAt(0).toLowerCase()+x.prod.slice(1),
      s:x.by+" tạo · "+x.time+" · "+x.qty+" "+x.unit+" · có ảnh chụp"+(x.cancelled?" · "+x.cancelled:""),
      badge:[x.cancelled?"Đã hủy":x.status,x.cancelled?"red":"green"],cat:"nhap",
      acts:[["Chi tiết","stock-detail","in|"+x.id,"gray","eye"]]});
  });
  state.stockOut.forEach(function(x){
    items.push({t:x.id+" · Phiếu xuất "+x.prod.charAt(0).toLowerCase()+x.prod.slice(1),
      s:x.by+" tạo · "+x.time+" · "+x.qty+" "+x.unit+(x.why?" · "+x.why:"")+" · có ảnh chụp"+(x.cancelled?" · "+x.cancelled:""),
      badge:[x.cancelled?"Đã hủy":x.status,x.cancelled?"red":"blue"],cat:"xuat",
      acts:[["Chi tiết","stock-detail","out|"+x.id,"gray","eye"]]});
  });
  state.khoChecks.forEach(function(c){
    items.push({t:c.id+" · Phiếu kiểm "+c.prod.charAt(0).toLowerCase()+c.prod.slice(1),
      s:c.by+" kiểm · "+c.time+" · tồn sổ "+fmtQty(c.book)+" "+c.unit+" · thực tế "+fmtQty(c.real)+" "+c.unit,
      badge:[c.status,c.status==="Khớp"||c.status==="Đã duyệt"?"green":"amber"],cat:"kiem",
      acts:[["Chi tiết","detail","Phiếu kiểm "+c.id+" · "+c.prod+"|Người kiểm:"+c.by+"|Kết quả:"+c.status,"gray","eye"]]});
  });
  state.khoProcess.forEach(function(b){
    items.push({t:b.id+" · "+b.title,s:b.by+" chế biến · đầu vào "+fmtKg(b.inKg)+" kg · thành phẩm "+fmtKg(b.outKg)+" kg · dư "+fmtKg(b.leftKg)+" kg · hủy "+fmtKg(b.wasteKg)+" kg",
      badge:[b.status,b.status==="Đang chế biến"?"blue":"green"],cat:"che-bien",
      acts:[["Chi tiết","detail","Mẻ chế biến "+b.id+"|Người chế biến:"+b.by+"|Trạng thái:"+b.status,"gray","eye"]]});
  });
  state.weighTickets.filter(function(t){return t.lines.some(function(l){return l.st==="da-can"||l.st==="da-lay";});}).forEach(function(t){
    updateWeighStatus(t);
    items.push({t:t.id+" · Phiếu cân "+t.prod,s:t.sale+" tạo phiếu · "+(t.khoBy||MY_KHO)+" cân "+t.kg+" kg · "+t.status,
      badge:["Cân","amber"],cat:"can",acts:[["Xem ảnh cân","weigh-photo",t.id,"tinted","img"]]});
  });
  state.khoSuggests.forEach(function(g){
    items.push({t:g.id+" · Đề xuất nhập "+g.prod,s:g.by+" đề xuất · "+g.qty+" · "+g.time,
      badge:[g.status,g.status==="Đã duyệt"?"green":g.status==="Từ chối"?"red":"amber"],cat:"de-xuat",
      acts:[["Chi tiết","detail","Đề xuất "+g.id+"|Người đề xuất:"+g.by+"|Số lượng:"+g.qty+"|Trạng thái:"+g.status,"gray","eye"]]});
  });
  return {items:items};
};

/* Đối soát trừ kho: quét thêm dòng, Kho chốt phiên mới trừ kho,
   dòng không khớp chờ Admin xử lí */
