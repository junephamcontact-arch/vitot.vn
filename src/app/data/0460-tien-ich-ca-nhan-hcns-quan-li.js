"use strict";
/* v2.221226.52 (June 23/12/2026): một chức năng một chỗ.
   Tiện ích chung chỉ giữ thao tác cá nhân: chấm vào/ra +
   lịch sử của mình, lịch của mình, đơn của mình, thông báo
   của mình. Bỏ OT chờ duyệt + chấm công toàn bộ nhân viên +
   đổi lịch chờ duyệt + hàng chờ duyệt đơn khỏi Tiện ích
   chung; quản lí toàn bộ chỉ ở HCNS/Admin (Admin ở nguyên
   giao diện Admin, nhóm HCNS). Trước bản này bảng chấm
   công toàn bộ chỉ nằm trong Tiện ích chung, còn màn HCNS
   "Chấm công" và Admin "Giám sát tính lương" chỉ hiện bảng
   lương nên Admin vào HCNS không thấy chấm công. Nay hai
   màn quản lí hiện bảng chấm công hôm nay (đang làm + đã
   ra ca, tải /api/legacy/att/working-now?dept=all từ Neon
   Nhân viên) + OT chờ duyệt + đổi lịch chờ duyệt; lương
   vẫn ở màn Lương riêng, không lặp. Không đổi dữ liệu,
   logic duyệt/sửa/xóa chấm công giữ nguyên. */
(function(){
  function isAdminAccount(){
    var u=window.VITOT_AUTH_USER||{};
    var dept=String(u.dept||state.dept||"");
    return dept==="admin"||state.dept==="admin"
      ||(dept==="quantri"
        &&/\badmin\b/i.test(String(u.role||"")));
  }
  function canManageAll(){
    return (typeof isAdminLike==="function"&&isAdminLike())
      ||state.dept==="hcns";
  }
  function goBtn(label,screen,icon){
    return actBtn([label,"go",screen,"primary",icon||"clock"],
      true);
  }
  function mgmtNote(title,text,screen,label){
    return '<div class="panel"><div class="panel-head">'
      +'<span class="chip green">'+ic("users")+'</span>'
      +'<h3>'+esc(title)+'</h3></div>'
      +'<p class="report-note">'+esc(text)+'</p>'
      +'<div class="row-actions" style="margin-top:10px">'
      +goBtn(label,screen)+'</div></div>';
  }

  /* ---------- Tiện ích chung: chấm công cá nhân ---------- */
  function personalAtt(){
    if(isAdminAccount())
      return mgmtNote("Chấm công toàn bộ nhân viên",
        "Tài khoản Admin không chấm công cá nhân. Bảng chấm "
        +"công hôm nay, OT chờ duyệt và đổi lịch chờ duyệt "
        +"nằm ở nhóm HCNS trong giao diện Admin.",
        "giam-sat-cham-cong","Mở chấm công toàn bộ");
    var h="";
    if(typeof attOwnPanel==="function")h+=attOwnPanel();
    if(typeof attHistoryPanel==="function")h+=attHistoryPanel();
    if(typeof otHistoryPanel==="function")h+=otHistoryPanel();
    return h;
  }
  CUSTOM.commonAtt=personalAtt;
  CUSTOM.myAttendance=personalAtt;

  /* ---------- Tiện ích chung: lịch của mình ---------- */
  function weekOwnPanel(){
    if(typeof wsWeekPanel!=="function"
        ||typeof wsVisiblePeople!=="function"
        ||typeof wsMe!=="function")return "";
    var orig=wsVisiblePeople, me=wsMe();
    wsVisiblePeople=function(){
      return orig().filter(function(p){
        return p.name===me.name&&p.dept===me.dept; });
    };
    try{ return wsWeekPanel(); }
    finally{ wsVisiblePeople=orig; }
  }
  function personalSchedule(){
    var h="";
    if(typeof schedBannerHTML==="function")h+=schedBannerHTML();
    if(typeof regMonthPanel==="function")h+=regMonthPanel();
    h+=weekOwnPanel();
    return '<div class="ws-schedule vt-schedule-v37">'+h+'</div>';
  }
  CUSTOM.workSchedule=personalSchedule;
  CUSTOM.mySchedule=personalSchedule;
  CUSTOM.saleSchedule=personalSchedule;

  /* ---------- Quản lí toàn bộ: HCNS/Admin ---------- */
  function managementAtt(){
    if(!canManageAll())
      return mgmtNote("Chấm công toàn bộ nhân viên",
        "Bảng chấm công toàn bộ chỉ HCNS và Admin xem. "
        +"Chấm công của bạn nằm ở Tiện ích chung.",
        "cham-cong-ca-nhan","Mở chấm công của tôi");
    var h="";
    if(typeof attTeamPanel==="function")h+=attTeamPanel();
    if(typeof otApprovePanel==="function")h+=otApprovePanel();
    if(typeof schedPendingPanel==="function")
      h+=schedPendingPanel();
    /* v57: giữ panel bất thường/giải trình HRM (0456) dưới bảng
       chấm công toàn bộ; trước đây ghi đè CUSTOM.ktAttendance làm
       mất nút Giải trình của HCNS/Admin. */
    if(window.__vtHrmPanels&&window.__vtHrmPanels.attendance)
      h+=window.__vtHrmPanels.attendance();
    return h||mgmtNote("Chấm công toàn bộ nhân viên",
      "Hôm nay chưa có lượt chấm công nào.",
      "cham-cong-ca-nhan","Mở chấm công của tôi");
  }
  /* Admin/Giám đốc: nhóm HCNS, ở nguyên giao diện Admin */
  CUSTOM.attendance=managementAtt;
  /* HCNS: màn Chấm công trong nhóm HCNS */
  CUSTOM.ktAttendance=managementAtt;
  TITLES["admin:giam-sat-cham-cong"]="Chấm công";
  TITLES["giamdoc:giam-sat-cham-cong"]="Chấm công";
  TITLES["hcns:cham-cong"]="Chấm công";

  function managementSchedule(){
    if(!canManageAll())
      return mgmtNote("Lịch toàn bộ nhân viên",
        "Lịch toàn bộ chỉ HCNS và Admin xem. Lịch của bạn "
        +"nằm ở Tiện ích chung.",
        "lich-lam-viec","Mở lịch của tôi");
    var h="";
    if(typeof wsWeekPanel==="function"){
      var week=wsWeekPanel()
        .replace('<table class="week-table ws-week-table"',
          '<div class="ws-week-scroll" data-scroll-box="ws-week" '
          +'tabindex="0" role="region" '
          +'aria-label="Bảng lịch làm việc, cuộn ngang và dọc '
          +'trong vùng này">'
          +'<table class="week-table ws-week-table"')
        .replace('</tfoot></table></div>',
          '</tfoot></table></div></div>');
      h+=week;
    }
    if(typeof schedPendingPanel==="function")
      h+=schedPendingPanel();
    /* v57: giữ panel lịch/ca HRM (xếp lịch, khóa/mở khóa lịch)
       dưới lịch toàn bộ; trước đây ghi đè CUSTOM.ktWeek làm mất
       các nút thao tác này của HCNS/Admin. */
    if(window.__vtHrmPanels&&window.__vtHrmPanels.schedule)
      h+='</div>'+window.__vtHrmPanels.schedule()
        +'<div class="ws-schedule vt-schedule-v37">';
    return '<div class="ws-schedule vt-schedule-v37">'+h+'</div>';
  }
  CUSTOM.ktWeek=managementSchedule;
  CUSTOM.lichToanBo=managementSchedule;

  /* ---------- Đơn từ: cá nhân ở Tiện ích, duyệt ở HCNS/Admin ---------- */
  function donCreatePanel(){
    return '<div class="panel">'
      +'<div class="filter-row" role="group" '
      +'aria-label="Tạo đơn theo loại">'
      +Object.keys(DT_TYPES).map(function(k){
          return actBtn([DT_TYPES[k].label,"don-tu-new",k,
            "tinted",DT_TYPES[k].icon],true);
        }).join("")
      +'<span style="margin-left:auto">'
      +actBtn(["Tạo đơn","don-tu-new","phep","primary",
        "plus"],true)+'</span>'
      +'</div></div>';
  }
  function donTable(title,list,approve,emptyText){
    var rows=list.length?list.map(function(d){
        return dtRowHTML(d,approve); }).join("")
      :'<tr>'+dtNameCell("Đơn",emptyText,"")
        +dtCell("Bộ phận","—","dt-center")
        +dtCell("Thời gian","—","dt-center")
        +dtCell("Lý do","—","dt-left")
        +dtCell("Trạng thái",pill("Trống","grey"),"dt-center")
        +dtCell("Người duyệt","—","dt-left")
        +dtCell("Thao tác","","dt-actions")+'</tr>';
    return dtPanel(approve?"check":"file",
      approve?"orange":"green",title,
      pill(list.length+" đơn",list.length?"amber":"grey"),
      listSearchHTML(approve
        ?"Tìm đơn, nhân viên, lý do…":"Tìm đơn, lý do…")
      +dtPagedWrap(dtTable(title,
        [["Đơn","dt-left"],["Bộ phận","dt-center"],
         ["Thời gian","dt-left"],["Lý do","dt-left"],
         ["Trạng thái","dt-center"],
         ["Người duyệt","dt-left"],["Thao tác"]],rows),
        "Chưa có đơn nào"));
  }
  CUSTOM.donTu=function(){
    var me=DEPTS[state.dept].user;
    var list=(state.donTu||[]).filter(function(d){
      return d.who===me; });
    return donCreatePanel()
      +donTable("Đơn từ của tôi",list,false,
        "Bạn chưa có đơn nào");
  };
  CUSTOM.donQueue=function(){
    if(!canManageAll()&&!(typeof dtIsManager==="function"
        &&dtIsManager()))
      return mgmtNote("Đơn chờ duyệt",
        "Hàng chờ duyệt đơn chỉ quản lí, HCNS và Admin xem. "
        +"Đơn của bạn nằm ở Tiện ích chung.",
        "don-tu","Mở đơn của tôi");
    var queue=typeof dtQueue==="function"?dtQueue():[];
    var all=typeof dtVisible==="function"?dtVisible()
      :(state.donTu||[]);
    return donTable("Đơn chờ duyệt",queue,true,
        "Không có đơn chờ duyệt")
      +donTable("Tất cả đơn từ",all,false,"Chưa có đơn nào");
  };
  /* Huy hiệu Đơn từ ở Tiện ích chung chỉ đếm đơn của mình */
  if(typeof dtBadge==="function"){
    dtBadge=function(){
      var me=DEPTS[state.dept].user;
      return (state.donTu||[]).filter(function(d){
        return d.who===me&&d.status==="Chờ duyệt";
      }).length;
    };
  }

  /* ---------- Màn + menu quản lí ---------- */
  ["admin","giamdoc","hcns"].forEach(function(dk){
    def(dk+":lich-toan-bo",{sub:"Lịch tuần toàn bộ nhân viên",
      src:"demo",custom:"lichToanBo"});
    TITLES[dk+":lich-toan-bo"]="Lịch toàn bộ";
    def(dk+":don-cho-duyet",{sub:"Duyệt đơn từ toàn bộ nhân viên",
      src:"demo",custom:"donQueue"});
    TITLES[dk+":don-cho-duyet"]="Đơn chờ duyệt";
  });
  /* HCNS: thêm Lịch toàn bộ + Đơn chờ duyệt vào nhóm HCNS */
  if(DEPTS.hcns){
    var g=(DEPTS.hcns.groups||[]).filter(function(x){
      return x[0]==="HCNS"; })[0];
    if(g){
      [["lich-toan-bo","Lịch toàn bộ","cal"],
       ["don-cho-duyet","Đơn chờ duyệt","file"]]
      .forEach(function(it){
        if(!g[1].some(function(x){return x[0]===it[0];}))
          g[1].push(it);
      });
    }
  }
  /* Admin/Giám đốc: hub Nhân sự thêm Lịch toàn bộ + Đơn chờ
     duyệt, đổi nhãn Giám sát tính lương thành Chấm công */
  if(typeof TREE_HUBS!=="undefined"&&TREE_HUBS["hcns-nhan-su"]){
    var items=TREE_HUBS["hcns-nhan-su"].items;
    items.forEach(function(it){
      if(it[0]==="giam-sat-cham-cong")it[1]="Chấm công";
    });
    [["lich-toan-bo","Lịch toàn bộ","cal"],
     ["don-cho-duyet","Đơn chờ duyệt","file"]]
    .forEach(function(it){
      if(!items.some(function(x){return x[0]===it[0];}))
        items.push(it);
    });
  }
  if(typeof TREE_SCREEN_GROUP!=="undefined"){
    TREE_SCREEN_GROUP["lich-toan-bo"]=3;
    TREE_SCREEN_GROUP["don-cho-duyet"]=3;
    TREE_SCREEN_GROUP["giam-sat-cham-cong"]=3;
  }
  if(typeof TREE_SCREEN_HUB!=="undefined"){
    TREE_SCREEN_HUB["lich-toan-bo"]="hcns-nhan-su";
    TREE_SCREEN_HUB["don-cho-duyet"]="hcns-nhan-su";
    TREE_SCREEN_HUB["giam-sat-cham-cong"]="hcns-nhan-su";
  }
  window.vitotV52={personalAtt:personalAtt,
    personalSchedule:personalSchedule,
    managementAtt:managementAtt,
    managementSchedule:managementSchedule};
  if(typeof renderNav==="function")renderNav();
  if(typeof renderScreen==="function")renderScreen();
})();
