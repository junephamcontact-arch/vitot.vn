"use strict";
DYNAMIC["sale:ot"]=function(){
  return {items:state.otList.filter(function(o){return o.who===MY_SALE;}).map(function(o){
    return {t:"OT "+o.day.split("-").reverse().join("/")+" · "+o.from+"–"+o.to,
      s:o.who+" đăng ký · "+o.mode+" · "+o.why+(o.by?" · "+o.by+" duyệt":" · chờ June (Admin) duyệt"),
      badge:[o.status,o.status==="Đã duyệt"?"green":o.status==="Chờ duyệt"?"amber":"red"],
      acts:o.status==="Chờ duyệt"?[["Hủy đăng ký","ot-cancel",o.id,"danger-tinted","x"]]
        :[["Chi tiết","detail","OT của "+o.who+"|Ngày:"+o.day.split("-").reverse().join("/")+"|Giờ:"+o.from+"–"+o.to+"|Hình thức:"+o.mode+"|Lý do:"+o.why+"|Người duyệt:"+(o.by||"Chưa duyệt")+"|Trạng thái:"+o.status,"gray","eye"]]};
  })};
};

/* ---------- Nhắc việc dùng chung Sale / Kho / Admin ---------- */
