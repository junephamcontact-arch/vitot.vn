"use strict";
(function(){
  var PARTNER_SCREENS=["lich-lam-viec","cham-cong-ca-nhan",
    "lich-lam","lich-cham-cong","lich-sale","lich-kho","ot"];
  state.workForms=state.workForms||{};
  (typeof SHIP5!=="undefined"?SHIP5:[]).forEach(function(n){
    state.workForms[n]="Partner";
  });
  function isPartnerPerson(p){
    return !!p&&(["Partner","Đối tác"].indexOf((state.workForms||{})[p.name])>=0
      ||p.dept==="ship");
  }
  function isPartnerDept(dk){
    var d=DEPTS[dk];
    return dk==="ship"
      ||!!(d&&["Partner","Đối tác"].indexOf((state.workForms||{})[d.user])>=0);
  }
  window.vtIsPartnerPerson=isPartnerPerson;
  window.vtIsPartnerDept=isPartnerDept;

  /* Hồ sơ: Ship hiện hình thức Partner, vai trò ghi rõ */
  (state.ktRoster||[]).forEach(function(p){
    if(isPartnerPerson(p)) p.mode="Partner";
  });
  if(DEPTS.ship) DEPTS.ship.role="Ship nhà · Partner";
  var vtPartnerOrigDML=defaultModeLabel;
  defaultModeLabel=function(person){
    return isPartnerPerson(person)?"Partner"
      :vtPartnerOrigDML(person);
  };
  var vtPartnerOrigTone=modeLabelTone;
  modeLabelTone=function(label){
    return label==="Partner"?"purple":vtPartnerOrigTone(label);
  };

  /* Menu: bộ phận Partner không có Lịch làm việc/Chấm công */
  Object.keys(DEPTS).forEach(function(dk){
    if(!isPartnerDept(dk)) return;
    DEPTS[dk].groups=(DEPTS[dk].groups||[]).map(function(g){
      return [g[0],g[1].filter(function(it){
        return PARTNER_SCREENS.indexOf(it[0])<0;
      }),g[2]];
    }).filter(function(g){ return g[1].length; });
    DEPTS[dk].tabs=(DEPTS[dk].tabs||[]).filter(function(t){
      return PARTNER_SCREENS.indexOf(t[0])<0;
    });
  });

  /* Bảng lịch/chấm công đội: Partner không có mặt */
  var vtPartnerOrigWsPeople=wsPeople;
  wsPeople=function(){
    return vtPartnerOrigWsPeople().filter(function(p){
      return !isPartnerPerson(p);
    });
  };
  var vtPartnerOrigWsMe=wsMe;
  wsMe=function(){
    if(isPartnerDept(state.dept)){
      var d=DEPTS[state.dept];
      return {name:d.user,dept:state.dept,role:d.role,
        mode:"Partner",in:"",flag:""};
    }
    return vtPartnerOrigWsMe();
  };
  /* Lịch tuần: gỡ chip lọc Ship (Partner không có lịch) */
  var vtPartnerOrigWeekPanel=wsWeekPanel;
  wsWeekPanel=function(){
    if(state.wsDept==="ship") state.wsDept="all";
    return vtPartnerOrigWeekPanel().replace(
      /<button type="button" class="fchip" data-act="ws-dept" data-arg="ship"[^>]*>Ship<\/button>/g,
      "");
  };
  /* Bảng lịch HCNS + bảng chấm công HCNS: loại Partner */
  function withoutPartnerRoster(fn){
    return function(){
      var old=state.ktRoster;
      state.ktRoster=old.filter(function(p){
        return !isPartnerPerson(p);
      });
      try{ return fn.apply(this,arguments); }
      finally{ state.ktRoster=old; }
    };
  }
  if(typeof weekTableHTML==="function")
    weekTableHTML=withoutPartnerRoster(weekTableHTML);
  if(typeof hrAttendanceHTML==="function")
    hrAttendanceHTML=withoutPartnerRoster(hrAttendanceHTML);
  /* Lương: Đối tác vẫn có dòng lương theo chuyến/phí,
     nhưng ngày công/giờ/OT/thiếu chấm từ chấm công = 0 */
  var vtPartnerOrigPayRows=payRows;
  payRows=function(){
    return vtPartnerOrigPayRows().map(function(r){
      if(!isPartnerPerson(r)) return r;
      r.days=0; r.hours=0; r.ot=0; r.leave=0; r.missing=0;
      if(r.excessMin!=null) r.excessMin=0;
      r.status="Partner · theo chuyến/phí";
      return r;
    });
  };
  /* Tổng quan HCNS: Partner không đếm Đang làm/Chưa vào ca */
  var vtPartnerOrigKtStatus=ktStatusOf;
  ktStatusOf=function(p){
    if(isPartnerPerson(p))
      return ["Đối tác · không chấm công","purple","partner"];
    return vtPartnerOrigKtStatus(p);
  };

  /* Chặn mở thẳng màn lịch/chấm công ở bộ phận Partner */
  var vtPartnerOrigGo=go;
  go=function(screen){
    if(isPartnerDept(state.dept)
        &&PARTNER_SCREENS.indexOf(screen)>=0){
      toast("err","Hình thức Partner không có Lịch làm việc "
        +"và Chấm công");
      vtPartnerOrigGo(DEPTS[state.dept].home);
      return;
    }
    vtPartnerOrigGo(screen);
  };
  var vtPartnerOrigSetDept=setDept;
  setDept=function(dept){
    vtPartnerOrigSetDept(dept);
    if(isPartnerDept(state.dept)
        &&PARTNER_SCREENS.indexOf(state.screen)>=0)
      go(DEPTS[state.dept].home);
    if(typeof renderNav==="function") renderNav();
  };

  /* Quy trình ghi rõ luật Đối tác */
  if(typeof RULES!=="undefined")
    ["admin","ship","hcns","vandon"].forEach(function(dk){
      var r=RULES[dk];
      if(r&&!r.rules.some(function(x){
        return x.indexOf("hình thức Partner")>=0;
      })) r.rules.push("Nhân sự hình thức Partner (ví dụ "
        +"Ship) không có Lịch làm việc và không Chấm công: "
        +"không đăng kí lịch, không vào/ra ca, không nằm "
        +"trong bảng lịch tuần và bảng chấm công, lương "
        +"không tính giờ chấm công. Đối tác làm theo "
        +"đơn/chuyến và đối "
        +"soát phí riêng.");
    });

  /* Báo cáo nghiệm thu: ghi ngoại lệ Partner ở Shared Workspace */
  if(CUSTOM.vtAuditReport){
    var vtPartnerOrigAudit=CUSTOM.vtAuditReport;
    CUSTOM.vtAuditReport=function(){
      return vtPartnerOrigAudit().replace(
        "cùng vị trí cuối ở mọi bộ phận (Lịch làm việc, Chấm công,",
        "cùng vị trí cuối ở mọi bộ phận (Lịch làm việc, Chấm công"
        +" — trừ hình thức Partner như Ship không có hai mục này,");
    };
  }

  if(typeof renderNav==="function") renderNav();
  if(typeof renderScreen==="function") renderScreen();
})();


/* ============================================================
   SHIP MOBILE · ĐƠN CỦA TÔI — CHỈ GIỮ GIAO DIỆN TRONG ẢNH
   (19/12/2026, chỉ demo) June chốt: ở giao diện mobile của
   Ship, màn Đơn của tôi chỉ để lại đúng phần trong ảnh chụp
   để ship dễ thao tác — thanh 3 hồ (Đơn của tôi / Đang đóng
   hàng / Chờ chuyển hàng), thẻ đơn và tab dưới (Đơn của tôi ·
   Ảnh bill · Quét mã · Ví tiền · Chức năng). Bỏ hết phần còn
   lại của màn này trên mobile: đầu trang (tiêu đề, breadcrumb,
   nút hướng dẫn/làm mới, nhãn nguồn), 5 thẻ số, panel Việc
   cần làm ngay, Bàn giao nhận/gửi, Ngoại lệ quay về và Báo
   cáo. Thao tác trên thẻ đơn giữ nguyên (gọi khách, sản phẩm,
   ghi chú, COD, Chụp ảnh đơn hàng, Đã nhận/Hủy/Hoàn/Hoàn 1
   phần, kéo xếp chuyến, hủy giữ). PC giữ nguyên như cũ.
   ============================================================ */
