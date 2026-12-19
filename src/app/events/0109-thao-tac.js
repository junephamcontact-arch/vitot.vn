"use strict";
function reminderItems(whoFilter){
  return state.reminders.filter(function(r){return !whoFilter||r.who===whoFilter;}).map(function(r){
    return {t:r.title,s:r.by+" giao cho "+r.who+" · hạn "+r.due+(r.done?" · "+(r.doneBy||r.who)+" đã đánh dấu xong":""),
      badge:[r.done?"Đã xong":"Chưa xong",r.done?"green":"amber"],cat:r.done?"xong":"chua-xong",
      acts:r.done?[["Xem lại","detail","Nhắc việc|Nội dung:"+r.title+"|Người giao:"+r.by+"|Người làm:"+r.who+"|Hạn:"+r.due+"|Trạng thái:Đã xong","gray","eye"]]
        :[["Đánh dấu xong","remind-done",r.id,"primary","check"]]};
  });
}
