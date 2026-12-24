"use strict";
DYNAMIC["kho:che-bien"]=function(){
  return {items:state.khoProcess.map(function(b){
    var remain=batchRemain(b);
    var hao=b.inKg?Math.round((b.wasteKg/b.inKg)*1000)/10:0;
    var acts=[["Chi tiết","detail","Mẻ chế biến "+b.id+" · "+b.title+"|Người chế biến:"+b.by+"|Phiếu xuất sang chế biến:"+b.slipId+"|Đầu vào:"+fmtKg(b.inKg)+" kg|Thành phẩm:"+fmtKg(b.outKg)+" kg|Dư còn dùng (ghi riêng):"+fmtKg(b.leftKg)+" kg|Hàng hủy:"+fmtKg(b.wasteKg)+" kg|Còn lại:"+fmtKg(remain)+" kg|Trạng thái:"+b.status,"gray","eye"]];
    if(b.status==="Đang chế biến"){
      acts.unshift(["Ghi hàng hủy","form:process-waste",b.id,"danger-tinted","camera"]);
      acts.unshift(["Ghi phần dư","form:process-left",b.id,"tinted","edit"]);
      acts.unshift(["Ghi thành phẩm","form:process-kg",b.id,"primary","scale"]);
      if(remain<=0.05) acts.push(["Đóng mẻ","process-close",b.id,"gray","check"]);
    }
    return {t:b.id+" · "+b.title,
      s:b.by+" chế biến · đầu vào "+fmtKg(b.inKg)+" kg · thành phẩm "+fmtKg(b.outKg)+" kg · dư còn dùng "+fmtKg(b.leftKg)+" kg ghi riêng · hủy "+fmtKg(b.wasteKg)+" kg · còn "+fmtKg(remain)+" kg · hao hụt "+String(hao).replace(".",",")+"%",
      amt:fmtKg(b.outKg)+" kg",badge:[b.status,b.status==="Đang chế biến"?"blue":"green"],acts:acts};
  })};
};

/* Đề xuất nhập: tạo thật, Admin duyệt / từ chối đổi trạng thái */
