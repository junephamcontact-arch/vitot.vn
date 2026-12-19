"use strict";
CUSTOM.staffList=function(){
  var h=listSearchHTML("Tìm theo tên tài khoản nhân sự…")
    +'<div class="filter-row" role="group" aria-label="Lọc nhân sự theo bộ phận">'
    +'<button type="button" class="fchip" data-filter="all" aria-pressed="true">Tất cả</button>'
    +state.departments.map(function(d){
      return '<button type="button" class="fchip" data-filter="'+esc(d.key)+'" aria-pressed="false">'+esc(d.label)+'</button>';
    }).join("")+'</div>';
  h+='<div class="cards" data-paged data-filter="all">';
  state.staffList.forEach(function(p){
    var d=deptByKey(p.dept);
    var sp=p.dept==="sale"?salePerson(p.name):null;
    h+=cardHTML({t:p.name,
      s:p.role+(p.dept==="ship"?" · key POS đã cài":sp?" · "+sp.mode:""),
      badge:[d.label,d.tone],cat:p.dept,
      acts:[["Chi tiết","detail",p.name+"|Bộ phận:"+d.label+"|Vai trò:"+p.role+(p.dept==="ship"?"|Key POS:Đã cài (không hiện giá trị)":sp?"|Hình thức mặc định:"+sp.mode:"")+"|Trạng thái:Đang làm việc","gray","eye"],
            ["Sửa nhân sự "+p.name,"form:staff","","tinted","edit","icon"]]});
  });
  return h+'<div class="empty" data-empty hidden><span class="chip grey">'+ic("users")+'</span><b>Chưa có nhân sự</b><p>Bộ phận này chưa có nhân sự nào. Bấm Thêm nhân sự để thêm người vào bộ phận.</p></div></div>';
};
CUSTOM.notifications=function(){
  var dept=isDirector()?"admin":state.dept;
  var list=dept==="admin"?state.adminNotifs:(state.deptNotifs[dept]||[]);
  var h=listSearchHTML("Tìm thông báo theo tên tài khoản, mã đơn, mã phiếu…")
    +'<div class="filter-row" role="group" aria-label="Lọc thông báo">'
    +[["all","Tất cả"],["he-thong","Hệ thống"],["loi","Lỗi nhân viên"]].map(function(f,i){
      return '<button type="button" class="fchip" data-filter="'+f[0]+'" aria-pressed="'+(i===0)+'">'+f[1]+'</button>';}).join("")+'</div>';
  h+='<div class="cards" data-paged data-filter="all">';
  list.forEach(function(n,i){
    var acts=(n.type==="loi"?'<button type="button" class="btn primary sm" data-act="notif-done" data-arg="'+dept+'|'+i+'">'+ic("check")+'<span class="btn-label">Đã xử lí</span></button>':"")
      +(n.unread?'<button type="button" class="btn gray sm" data-act="notif-read" data-arg="'+dept+'|'+i+'"><span class="btn-label">'+(dept==="admin"?"Đã đọc":"Đánh dấu đã đọc")+'</span></button>':"");
    h+='<div class="card item-card" data-cat="'+n.type+'" data-search="'+esc(n.t+" "+n.s)+'"><div class="notif-top">'
      +'<span class="chip '+(n.type==="loi"?"red":"green")+'">'+ic(n.type==="loi"?"alert":"bell")+'</span>'
      +'<div class="r-main"><h4>'+esc(n.t)+(n.unread?' '+pill("Chưa đọc","blue"):"")+'</h4><div class="c-sub">'+esc(n.s)+'</div></div></div>'
      +(acts?'<div class="row-actions">'+acts+'</div>':"")
      +'</div>';
  });
  return h+'<div class="empty" data-empty hidden><b>Không có thông báo</b><p>Mục lọc này đang trống.</p></div></div>';
};
/* Nhật ký thao tác: hiện tên tài khoản người thực hiện từng thao tác,
   tìm kiếm lọc được theo tên tài khoản */
