"use strict";
DYNAMIC["admin:nhan-vien-dang-lam"]=function(){
  var catOf={"Sale":"sale","Kho":"kho","Ship":"ship","Vận đơn":"vandon","Admin":"admin","Giám đốc":"admin"};
  return {items:state.onlineUsers.map(function(o){
    var acts=o.dept==="Sale"?[["Xem KPI","go","admin:tong-quan-sale","tinted","target"]]
      :o.dept==="Kho"?[["Xem Kho","go","admin:kho-so","tinted","box"]]
      :(o.dept==="Ship"||o.dept==="Vận đơn")?[["Xem giám sát","go","admin:van-don-giam-sat","tinted","route"]]
      :[["Mở Cài đặt","go","admin:cai-dat","tinted","settings"]];
    return {t:o.name,s:o.dept+" · "+o.doing+" · hoạt động "+o.last,
      badge:["Đang online","green"],cat:catOf[o.dept]||"all",acts:acts};
  })};
};
