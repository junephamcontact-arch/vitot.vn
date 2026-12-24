"use strict";
DYNAMIC["admin:nhac-viec"]=function(){
  return {items:state.reminders.map(function(r){
    return {t:r.title,s:r.by+" giao cho "+r.who+" · hạn "+r.due+(r.done?" · "+(r.doneBy||r.who)+" đã đánh dấu xong":""),
      badge:[r.done?"Đã xong":"Chưa xong",r.done?"green":"amber"],cat:r.done?"xong":"chua-xong",
      acts:r.done?[["Xem lại","detail","Nhắc việc|Nội dung:"+r.title+"|Người giao:"+r.by+"|Người làm:"+r.who+"|Hạn:"+r.due+"|Trạng thái:Đã xong","gray","eye"]]
        :[["Đánh dấu xong","remind-done",r.id,"primary","check"],["Giao lại","form:remind","","gray","users"]]};
  })};
};

/* ---------- Tài khoản: thêm ca, thiết bị đăng ký ---------- */
