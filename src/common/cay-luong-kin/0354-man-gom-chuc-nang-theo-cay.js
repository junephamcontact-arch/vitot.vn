"use strict";
if(typeof TREE_SCREEN_GROUP!=="undefined")
  TREE_SCREEN_GROUP["don-tu"]=6;
var dtOrigAdminBadge=adminBadge;
adminBadge=function(screen){
  if(screen==="don-tu") return dtBadge();
  return dtOrigAdminBadge(screen);
};
var dtOrigRenderNav=renderNav;
renderNav=function(){
  Object.keys(DEPTS).forEach(function(dk){
    DEPTS[dk].groups.forEach(function(g){
      g[1].forEach(function(it){
        if(it[0]==="don-tu") it[3]=dtBadge()||undefined;
      });
    });
  });
  dtOrigRenderNav();
};
/* Công lương kỳ đang mở từ đơn đã duyệt hiện ở bảng
   lương HCNS; kỳ 11/2026 đã chi không đổi số */
var dtOrigKtSalary=CUSTOM.ktSalary;
if(dtOrigKtSalary) CUSTOM.ktSalary=function(sc){
  var rows=state.donTuPay.length
    ?state.donTuPay.map(function(x){
        return '<tr data-search="'
          +esc(x.who+" "+x.kind+" "+x.don)+'">'
          +dtNameCell("Nhân viên",x.who,
            WS_DEPT_LBL[x.dept]||x.dept)
          +dtCell("Khoản công",esc(x.kind),
            "dt-left dt-wrap")
          +dtCell("Số lượng",esc(x.qty),"dt-center")
          +dtCell("Đơn",esc(x.don),"dt-center")
          +dtCell("Người duyệt",esc(x.by),
            "dt-left dt-wrap")+'</tr>';
      }).join("")
    :'<tr>'+dtNameCell("Nhân viên",
        "Chưa có công từ đơn từ",
        "Đơn được duyệt sẽ tự ghi công vào đây")
      +dtCell("Khoản công","—","dt-left")
      +dtCell("Số lượng","—","dt-center")
      +dtCell("Đơn","—","dt-center")
      +dtCell("Người duyệt","—","dt-left")+'</tr>';
  return dtOrigKtSalary(sc)
    +dtPanel("wallet","green",
      "Công lương kỳ 12/2026 từ đơn từ đã duyệt",
      pill(state.donTuPay.length+" khoản công","grey"),
      dtTable("Công lương kỳ 12/2026 từ đơn từ",
        [["Nhân viên","dt-left"],
         ["Khoản công","dt-left"],
         ["Số lượng","dt-center"],["Đơn","dt-center"],
         ["Người duyệt","dt-left"]],rows));
};
Object.keys(RULES).forEach(function(dk){
  var r=RULES[dk];
  if(!r.rules.some(function(x){
      return x.indexOf("Đơn từ ở CHUNG")>=0; }))
    r.rules.push("Đơn từ ở CHUNG, tách Đề xuất: nghỉ "
      +"phép, nghỉ đột xuất, đổi ca, OT, đi muộn/về sớm. "
      +"Nhân viên gửi đơn chờ cấp quản lí duyệt: quản lí "
      +"duyệt đơn thường đội mình, HCNS xem toàn bộ và "
      +"duyệt đơn thường, Giám đốc duyệt nghỉ từ 3 ngày "
      +"liên tục hoặc OT vượt trần tháng; không tự duyệt "
      +"đơn của mình, duyệt/từ chối kèm lý do. Duyệt xong "
      +"lịch, chấm công và công lương kỳ đang mở tự cập "
      +"nhật. Tuần tính Thứ 2–Chủ nhật: đăng kí nghỉ "
      +"ngày thứ 2 trong tuần viết đơn, gửi đơn "
      +"lưu tạm ngày nghỉ, duyệt mới chính thức, từ chối "
      +"hoặc hủy thì lịch trả về như cũ.");
});

/* ----- Dữ liệu demo trong Admin · Cài đặt (14:29) ----- */
var demoOrigSettings=CUSTOM.settings;
CUSTOM.settings=function(sc){
  var h=demoOrigSettings(sc);
  if(state.dept!=="admin") return h;
  return h+'<div class="panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("settings")+'</span>'
    +'<h3>Dữ liệu demo</h3>'
    +pill("Chỉ Admin","blue")+'</div>'
    +'<p style="margin:0 0 10px;font-size:13px;'
    +'line-height:1.6;color:var(--muted)">'
    +'Logic chạy ngay trên các màn bộ phận với trạng thái '
    +'dùng chung. Đặt lại dữ liệu và tùy chỉnh giao diện '
    +'chỉ nằm tại đây.</p>'
    +'<div class="row-actions" style="flex-wrap:wrap">'
    +actBtn(["Đặt lại dữ liệu demo","demo-reset","",
      "gray","refresh"],true)
    +actBtn([cfgOn?"Tắt chế độ tùy chỉnh"
      :"Chế độ tùy chỉnh"+(cfgDirty?" · chưa lưu":""),
      "demo-cfg-toggle",cfgOn?"off":"on",
      cfgOn?"primary":"gray","settings"],true)
    +'</div></div>';
};
var demoOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="demo-reset"||kind==="demo-cfg-toggle"){
    if(state.dept!=="admin"){
      toast("err","Chỉ Admin dùng được trong Cài đặt");
      return;
    }
    if(kind==="demo-reset") openResetDemoData();
    else cfgSetOn(arg==="on");
    return;
  }
  return demoOrigHandleAct(kind,arg,label,el);
};
/* ===== Bảng lương HCNS 13 cột đúng nghiệp vụ (June gửi
   bảng lương thật 15:04 18/12/2026):
   (1) Lương cơ bản HCNS điền · (2) Số ngày làm việc tự lấy
   chấm công · (3) Lương theo ngày công = (1)/ngày công
   chuẩn cấu hình × (2) · (4) Số giờ làm thêm tự lấy OT đã
   duyệt · (5) Số giờ trực trưa HCNS điền · (6) Tiền làm
   thêm = (4)×đơn giá OT + (5)×đơn giá trực trưa (cấu hình)
   · (7) KPI thưởng doanh thu · (8) Đánh giá quản lí ·
   (9) Phụ cấp · (10) Tạm ứng · (11) Phạt âm kho/âm quỹ tự
   lấy lỗi chưa nộp · (12) BHXH · lương Parttime = giờ
   đăng kí/chấm công × đơn giá giờ Parttime (cấu hình)
   · (13) TỔNG TIỀN =
   (3)+(6)+lương Parttime+(7)+(8)+(9)−(10)−(11)−(12).
   Chỉ icon bút mở sửa trường HCNS điền (1)(5)(7)(8)(9)(10)
   (12) rồi Lưu; trường tự lấy/tự tính khóa. Chi tiết nguồn
   từng cột mở dưới dòng. Tiền .000, tổng khớp cả khi lọc.
   Kỳ 12/2026 đang tính, công lấy kỳ 01–15/12/2026 ở Giám
   sát tính lương. Chốt kỳ khóa sửa + cấu hình; mở lại chỉ
   Admin/HCNS kèm lý do. Giám đốc chỉ xem. ===== */
state.ktPayroll={locked:false,lockedBy:"",lockedAt:"",
  reopenedBy:"",reopenedAt:"",reopenReason:"",history:[]};
function payCanEdit(){
  return state.dept==="admin"||state.dept==="hcns";
}
function payCfg(){
  if(!state.ktPayCfg) state.ktPayCfg={stdDays:26,
    otRate:50000,lunchRate:30000,partRate:30000,hist:[]};
  if(state.ktPayCfg.partRate==null)
    state.ktPayCfg.partRate=30000;
  return state.ktPayCfg;
}
/* Lương Parttime (June chốt 15:17 18/12/2026): đơn giá
   giờ trong Cấu hình lương; giờ tự lấy đăng kí lịch
   Parttime kỳ 01–15/12/2026 đối chiếu chấm công kỳ —
   tính theo giờ chấm công, không vượt giờ đăng kí;
   chưa có chấm công kỳ thì tạm tính giờ đăng kí.
   Nguồn hiện trong chi tiết dòng lương. */
function payPartInfo(x,pr){
  var regH=0,sessions=0;
  var modes=state.wsCalModes||{};
  Object.keys(modes).forEach(function(k){
    var q=k.split("|");
    if(q[0]!==x.dept||q.slice(1,-1).join("|")!==x.name)
      return;
    var iso=q[q.length-1];
    if(modes[k]!=="parttime"
        ||iso<"2026-12-01"||iso>"2026-12-15") return;
    var t=(state.shiftTimes||{})[x.name+"|"+iso]||"";
    var m=t.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
    if(!m) return;
    var h=(Number(m[3])*60+Number(m[4])
      -Number(m[1])*60-Number(m[2]))/60;
    if(h>0){ regH+=h; sessions++; }
  });
  regH=Math.round(regH*10)/10;
  var attH=pr?pr.hours:0;
  var isPart=regH>0
    ||(state.workForms||{})[x.name]==="Parttime";
  var hours=!isPart?0
    :(attH>0?Math.min(regH||attH,attH):regH);
  hours=Math.round(hours*10)/10;
  return {isPart:isPart,regH:regH,sessions:sessions,
    attH:attH,hours:hours,
    pay:Math.round(hours*payCfg().partRate)};
}
/* Dòng Parttime mẫu để thấy lương tự tính: đăng kí
   13 buổi 13:30–19:00 kỳ 01–15/12/2026, chấm công
   kỳ 64,5 giờ ở Giám sát tính lương. */
