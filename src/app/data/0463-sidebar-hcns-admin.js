"use strict";
(function(){
 var items=[["don-tu","Đơn từ","file","Nghỉ phép, nghỉ ốm, việc riêng, không lương, đổi ca, tăng ca, đi muộn, về sớm, giải trình chấm công, xin nghỉ việc. Quản lý/HCNS duyệt, cập nhật lịch/bảng công/lương."],
 ["so-du-phep","Số dư phép","cal","Ngày phép còn lại, đã nghỉ, đơn đang chờ. HCNS/Admin quản lý phép toàn công ty."],
 ["hop-dong-giay-to","Hợp đồng & giấy tờ","file","Hợp đồng, ngày hết hạn, giấy tờ còn thiếu; tải bổ sung. HCNS/Admin theo dõi thiếu hồ sơ, hợp đồng/thử việc sắp hết."],
 ["luong-phuc-loi","Lương & phúc lợi","wallet","Phiếu lương, thưởng/KPI, chuyên cần, BHXH; xác nhận nhận lương/gửi thắc mắc. Nhân viên chỉ xem lương của mình."],
 ["tai-san-dong-phuc","Tài sản & đồng phục","box","Đồng phục, thiết bị, chìa khóa, tài khoản công việc đang giữ; xác nhận đã nhận. Nghỉ việc tạo checklist thu hồi."],
 ["dao-tao-danh-gia","Đào tạo, đánh giá, khen thưởng/kỷ luật","star","Lịch đào tạo, đánh giá/KPI, khen thưởng/nhắc nhở của nhân viên. HCNS/Admin theo dõi đào tạo, thử việc, tái phạm."],
 ["thong-bao-quy-dinh","Thông báo & quy định","bell","Thông báo, Nội quy/quy trình, xác nhận đã đọc. HCNS/Admin biết ai đã/chưa xác nhận."]];
 CUSTOM.hcnsEmployeeItem=function(sc){var key=typeof sc==="string"?sc:(state.screen||"");var it=items.filter(function(x){return x[0]===key;})[0]||items[0];return '<div class="panel"><div class="panel-head"><h3>'+esc(it[1])+'</h3></div><p>'+esc(it[3])+'</p></div>';};
 ["hcns","admin","giamdoc"].forEach(function(dept){
  items.forEach(function(it){if(window.S)S[dept+":"+it[0]]={title:it[1],sub:it[3],src:"real",custom:"hcnsEmployeeItem",hideHead:false};if(window.TITLES)TITLES[dept+":"+it[0]]=it[1];});
  var d=window.DEPTS&&DEPTS[dept];if(!d||!d.groups)return;
  d.groups.forEach(function(x){x[1]=x[1].filter(function(y){return ["nghi-phep","hop-dong","luong"].indexOf(y[0])<0&&!items.some(function(it){return it[0]===y[0];});});});var g=d.groups.filter(function(x){return x[0]===(dept==="hcns"?"Trang chủ":"HCNS");})[0];
  if(!g){g=["HCNS",[],"users"];d.groups.push(g);}
  items.forEach(function(it){if(!g[1].some(function(x){return x[0]===it[0];}))g[1].push([it[0],it[1],it[2]]);});
 });
 var origKtStaff=CUSTOM.staffList||CUSTOM.ktStaff;
 if(typeof origKtStaff==="function")CUSTOM.ktStaff=function(sc){state.ktOpen=state.ktOpen||{};var hrm=(window.__vtHrmData&&window.__vtHrmData.people)||[];if(window.__vtHrmLoad)window.__vtHrmLoad(false);state.ktRoster=(state.ktRoster||state.people||[]).map(function(p){var h=hrm.filter(function(x){return String(x.id)===String(p.id)||x.name===p.name;})[0]||{};["phone","dob","address","gmail","joined","startDate","contractEnd","contractType","doc"].forEach(function(k){if(!p[k]&&h[k])p[k]=h[k];});p.dept=p.dept||p.boPhan||"hcns";p.role=p.role||p.chucDanh||"Nhân viên";p.doc=p.doc||"Đủ hồ sơ";p.contractEnd=p.contractEnd||"—";p.contractType=p.contractType||"—";return p;});try{return origKtStaff.apply(this,arguments);}catch(e){var rows=(state.ktRoster||state.people||[]).map(function(p){return '<div class="row"><div class="r-main"><b>'+esc(p.name||"")+'</b><span>'+esc((p.dept||p.boPhan||"")+" · "+(p.role||""))+'</span></div></div>';}).join("");return '<div class="panel"><div class="panel-head"><h3>Hồ sơ nhân sự</h3></div><div class="rows">'+(rows||'<div class="empty"><b>Chưa có nhân sự</b></div>')+'</div></div>';}};
 /* June 27/12/2026: Hồ sơ nhân sự hiện bảng toàn bộ trực tiếp,
    bỏ menu trung gian và mục Hồ sơ của tôi; hồ sơ cá nhân xem/sửa
    ngay trong chi tiết từng nhân viên của bảng này. */
 ["hcns","admin","giamdoc"].forEach(function(dept){
  var d=window.DEPTS&&DEPTS[dept];
  if(d&&d.groups)d.groups.forEach(function(g){
   g[1]=g[1].filter(function(it){return it[0]!=="ho-so-cua-toi";});
   g[1].forEach(function(it){
    if(it[0]==="hcns-nhan-su")it[0]="nhan-su";
    if(it[0]==="nhan-su")it[1]="Hồ sơ nhân sự";});});
  if(window.S){
   var direct=S[dept+":nhan-su"]||S["admin:nhan-su"];
   if(direct){
    S[dept+":nhan-su"]=Object.assign({},direct,{title:"Hồ sơ nhân sự"});
    S[dept+":hcns-nhan-su"]=Object.assign({},direct,{title:"Hồ sơ nhân sự"});
   }
   delete S[dept+":ho-so-cua-toi"];
  }
  if(window.TITLES){
   TITLES[dept+":nhan-su"]="Hồ sơ nhân sự";
   TITLES[dept+":hcns-nhan-su"]="Hồ sơ nhân sự";
   delete TITLES[dept+":ho-so-cua-toi"];
  }
 });
 if(typeof go==="function"){
  var origGoStaff=go;
  go=function(screen){
   if(screen==="hcns-nhan-su"||screen==="bo-phan-nhan-su"
      ||(screen==="ho-so-cua-toi"
         &&["hcns","admin","giamdoc"].indexOf(state.dept)>=0))
    screen="nhan-su";
   return origGoStaff(screen);
  };
  window.go=go;
 }
})();
