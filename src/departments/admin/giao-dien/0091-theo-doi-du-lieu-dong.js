"use strict";
DYNAMIC["admin:theo-doi"]=function(){
  return {items:state.activityLog.map(function(a){
    return {t:a.actor+" · "+a.action,
      s:a.dept+" · "+a.time+(a.detail?" · "+a.detail:""),
      badge:a.badge,
      acts:[["Chi tiết","detail","Nhật ký thao tác|Người thực hiện:"+a.actor+" ("+a.dept+")|Thao tác:"+a.action+(a.detail?"|Chi tiết:"+a.detail:"")+"|Lúc:"+a.time,"gray","eye"]]};
  })};
};
/* ===== Số liệu các màn tính lại từ dữ liệu đơn dùng chung ===== */
