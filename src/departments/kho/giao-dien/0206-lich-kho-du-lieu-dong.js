"use strict";
DYNAMIC["kho:lich-kho"]=function(){
  var items=KHO_STAFF.map(function(n){
    var week=state.khoWeek[n]||[];
    return {t:n+(n===MY_KHO?" (bạn)":""),s:WEEK_DAYS.map(function(d,i){return d.split(" ")[0]+": "+(week[i]||"Nghỉ");}).join(" · "),
      badge:[week[0]==="Nghỉ"?"Nghỉ":"Đang làm",week[0]==="Nghỉ"?"grey":"green"],
      acts:n===MY_KHO?[["Đăng ký ca","form:kho-sched","","primary","cal"]]:[]};
  });
  items.push({t:"Hôm nay · đội Kho đang làm",s:KHO_STAFF.filter(function(n){return (state.khoWeek[n]||[])[0]!=="Nghỉ";}).join(" · ")+" đang làm",
    badge:["Đang làm","green"],acts:[["Chi tiết","detail","Lịch kho hôm nay|Quản lí Kho:Đoàn Thị Phương Mai|Kho:Bùi Thúy Hằng, Đoàn Thị Lành","gray","eye"]]});
  return {items:items};
};

/* Lịch sử phiếu: đủ loại phiếu, tìm theo tên tài khoản */
