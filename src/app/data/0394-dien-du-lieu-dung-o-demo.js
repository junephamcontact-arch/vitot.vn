"use strict";
/* ============================================================
   CHỨC NĂNG THẬT TRÊN NỀN DEMO 13 BỘ PHẬN (v27)
   - Dữ liệu thật đổ vào đúng state demo: bảng/form/KPI demo
     tự vẽ đúng cột, lọc, tìm, phân trang như chuẩn 22:23.
   - Không chèn panel/bảng/thẻ mới, không đổi giao diện demo.
   - Nút/modal/form demo chạy logic gốc rồi lưu bền server
     (/api/workflow record-upsert + nhật ký), tải lại còn nguyên.
   - Chỉ lấy dữ liệu khi đăng nhập/mở bộ phận, đệm 15 phút.
   ============================================================ */
(function(){
  try{ if(typeof DEPTS!=="undefined"&&DEPTS.ketoan&&!DEPTS["ketoan-th"])
    DEPTS["ketoan-th"]=Object.assign({},DEPTS.ketoan,
      {name:"Kế toán tổng hợp",role:"Kế toán tổng hợp"}); }catch(e){}

  var TTL=15*60*1000, loadedDept="", loadedAt=0, loading=false;
  var loadedByDept={}; /* v44 đệm theo bộ phận/màn */
  var datasets={}, workflow=null, saveTimer=null, applying=false;
  /* Realtime (0435) đang nối thì các poll nền giãn nhịp, chỉ còn
     lưới an toàn; đứt realtime thì poll về nhịp cũ ngay (fallback).
     Scope "ship" tính cả SSE hồ Ship POS (0415). Chưa có realtime
     (diag chưa có/connected=false) thì luôn false = nhịp cũ. */
  if(typeof window.vitotRealtimeConnected!=="function"){
    window.vitotRealtimeConnected=function(scope){
      if(scope==="ship"&&window.__vtShipSseOk===true)return true;
      var d=window.__vtRealtimeDiag;
      return !!(d&&d.connected===true);
    };
  }
  function norm(s){return String(s||"").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d")
    .replace(/[^a-z0-9]+/g," ").trim();}
  function rows(key){var d=datasets[key];
    return d&&Array.isArray(d.rows)?d.rows:[];}
  function num(v){var n=Number(v);return isFinite(n)?n:0;}
  function bangkokParts(v){var d=v?new Date(v):new Date();
    if(isNaN(d.getTime()))return null; var o={};
    new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",
      minute:"2-digit",hour12:false}).formatToParts(d)
      .forEach(function(x){o[x.type]=x.value;});
    o.hour=String(Number(o.hour)%24).padStart(2,"0"); return o;}
  function todayIso(){var p=bangkokParts();
    return p.year+"-"+p.month+"-"+p.day;}
  function dateKeyOf(v){var s=String(v||"");
    if(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(s.trim())){
      var p=bangkokParts(s); return p?p.year+"-"+p.month+"-"+p.day:"";}
    var m=s.match(/^(\d{4}-\d{2}-\d{2})/); return m?m[1]:"";}
  function dmy(iso){var m=String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m?m[3]+"/"+m[2]+"/"+m[1]:String(iso||"—");}
  function hm(v){var s=String(v||"").trim();
    /* Mốc ISO có Z/offset là thời điểm tuyệt đối: 00:58Z phải hiện
       07:58 Asia/Bangkok. Giờ trần HH:mm và datetime không offset
       là giờ Bangkok đã lưu, giữ nguyên, không cộng 7 giờ oan. */
    if(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)){
      var p=bangkokParts(s); return p?p.hour+":"+p.minute:"";}
    var m=s.match(/(\d{1,2}):(\d{2})/);
    return m?String(m[1]).padStart(2,"0")+":"+m[2]:"";}
  function deptKey(v){
    var t=norm(v);
    if(!t)return "";
    if(/giam doc/.test(t))return "giamdoc";
    if(/hcns|nhan su/.test(t))return "hcns";
    if(/ke toan tong hop|ketoanth/.test(t))return "ketoan-th";
    if(/ke toan noi bo|ketoannb/.test(t))return "ketoan-nb";
    if(/ke toan/.test(t))return "ketoan";
    if(/thu ngan/.test(t))return "thungan";
    if(/van don/.test(t))return "vandon";
    if(/quan tri/.test(t))return "quantri";
    if(/mkt|ads|marketing/.test(t))return "mkt";
    if(/shopee/.test(t))return "shopee";
    if(/ship|giao hang/.test(t))return "ship";
    if(/kho/.test(t))return "kho";
    if(/sale|ban hang|cskh/.test(t))return "sale";
    if(/admin/.test(t))return "admin";
    return String(v||"").trim();
  }
  function deptLabel(k){
    return {admin:"Admin",giamdoc:"Giám đốc",sale:"Sale",kho:"Kho",
      vandon:"Vận đơn",ship:"Ship",thungan:"Thu ngân",ketoan:"Kế toán",
      "ketoan-th":"Kế toán tổng hợp","ketoan-nb":"Kế toán nội bộ",
      hcns:"HCNS",quantri:"Quản trị & Tối ưu",
      mkt:"MKT Ads",shopee:"Shopee"}[k]||k||"Chưa rõ bộ phận";
  }


  /* Trang chủ bộ phận: số thật từ state/workflow/POS, không số demo cứng.
     Giữ nguyên khung/thẻ demo, chỉ thay metrics/việc/ngoại lệ. */
  function sumBy(list,fn){return (list||[]).reduce(function(s,x){
    return s+num(fn(x));},0);}
  function money(v){return typeof fmtMoney==="function"?fmtMoney(v)
    :Number(v||0).toLocaleString("vi-VN")+"đ";}
  try{
    if(typeof DEPT_HOME!=="undefined"){
      var codThieu=function(){return sumBy(state.ktCod,function(x){
        return Math.max(0,num(x.must)-num(x.paid));});};
      var phiShip=function(){return sumBy(state.ktShipPay,function(x){
        return Math.max(0,num(x.fee)-num(x.paid));});};
      ["ketoan","ketoan-th"].forEach(function(d){
        if(!DEPT_HOME[d])return;
        DEPT_HOME[d].metrics=function(){return [
          ["receipt","COD còn thiếu",money(codThieu()),codThieu()?"warn":""],
          ["truck","Phí ship nhà cần trả",money(phiShip())],
          ["money","Tiền hằng ngày",(state.ktDaily||[])[0]
            ?(state.ktDaily[0].st||"Chưa chốt"):"Chưa có dữ liệu","warn"],
          ["box","Chênh lệch kho",(state.inventory||[]).filter(function(x){
            return num(x.diff)!==0;}).length+" <small>mặt hàng</small>","warn"],
          ["shield","Kiểm soát nội bộ","4 <small>mục</small>"]];};
        DEPT_HOME[d].viec=[["Đối soát thu ngân","COD thiếu "+money(codThieu()),"doi-soat-thu-ngan"],
          ["Trả phí ship nhà",money(phiShip()),"tra-phi-ship-nha"],
          ["Đối soát tiền hằng ngày","Chốt cuối ngày","doi-soat-tien-hang-ngay"]];
        DEPT_HOME[d].ngoai=[["COD thiếu","Hạn nộp đủ trước 22:00","doi-soat-thu-ngan"],
          ["Kho lệch sổ","Giải trình chênh lệch tồn","kiem-soat-nhap-xuat-kho"]];
      });
      if(DEPT_HOME.mkt){
        DEPT_HOME.mkt.metrics=function(){
          var spend=sumBy(state.mktCampaigns,function(x){return x.spend;})
            ||sumBy(state.mktChannels,function(x){return x.spend;});
          var budget=sumBy(state.mktChannels,function(x){return x.budget;});
          var lead=sumBy(state.mktLeads,function(x){return x.lead;});
          var un=sumBy(state.mktLeads,function(x){
            return Math.max(0,num(x.lead)-num(x.contacted));});
          var orders=sumBy(state.mktLeads,function(x){return x.orders;});
          return [["money","Đã chi quảng cáo",money(spend)],
            ["users","Lead hôm nay",lead+" <small>lead</small>"],
            ["flag","Lead chưa liên hệ",un+" <small>lead</small>","warn"],
            ["chart","Đơn Sale chốt",orders+" <small>đơn</small>"],
            ["target","Ngân sách còn",money(Math.max(0,budget-spend)),"warn"]];};
        DEPT_HOME.mkt.viec=[["Chiến dịch đang chạy",(state.mktCampaigns||[]).length+" chiến dịch","chien-dich"],
          ["Lead bàn giao Sale","Sale liên hệ trong ca","lead-ban-giao"],
          ["Chi phí quảng cáo","Theo kênh và chiến dịch","chi-phi-quang-cao"]];
      }
      if(DEPT_HOME.shopee){
        DEPT_HOME.shopee.metrics=function(){
          var sp=datasets["pos.shopee"],ok=sp&&!sp.missing;
          var by=ok?(sp.byStatus||{}):{};
          var cho=num(by["1"])+num(by["8"]);
          var hoan=(state.spReturns||[]).filter(function(x){
            return x.cat!=="xong";}).length;
          var lech=sumBy(state.spRecon,function(x){
            var exp=num(x.rev)-num(x.fee)-num(x.shipFee)-num(x.returns);
            return x.real?Math.abs(num(x.real)-exp):0;});
          return [["store","Doanh thu Shopee",ok?money(sp.revenue):"Chưa kết nối POS"],
            ["receipt","Đơn sàn",(ok?num(sp.orders):0)+" <small>đơn</small>"],
            ["box","Chờ Kho đóng",cho+" <small>đơn</small>","warn"],
            ["refresh","Hoàn / hủy",hoan+" <small>đơn</small>","warn"],
            ["money","Tiền sàn lệch",money(lech),"warn"]];};
        DEPT_HOME.shopee.viec=[["Đơn Shopee","Kho đóng hàng","don-shopee"],
          ["Bàn giao đối tác sàn","Đợt đóng hàng của Kho","ban-giao-kho-san"],
          ["Hoàn / hủy","Xử lí hoàn hủy","hoan-huy-san"]];
        DEPT_HOME.shopee.ngoai=[["Hoàn / hủy chờ xử lí","Tiền hoàn đối soát","hoan-huy-san"],
          ["Tiền sàn lệch","Đối soát theo đợt","doi-soat-san"]];
      }
      if(DEPT_HOME.sale){
        DEPT_HOME.sale.metrics=function(){
          var people=state.salePeople||[];
          var rev=sumBy(people,function(x){return x.today&&x.today.rev;});
          var orders=sumBy(people,function(x){return x.today&&x.today.orders;});
          var lead=sumBy(people,function(x){return x.today&&x.today.lead;});
          var reported=people.filter(function(x){
            return x.today&&x.today.reported;}).length;
          var target=sumBy(people,function(x){
            return x.month&&x.month.revTarget;});
          var monthRev=sumBy(people,function(x){
            return x.month&&x.month.rev;});
          return [["money","Doanh thu bán hàng",money(rev)],
            ["receipt","Đơn chốt",orders+" <small>đơn</small>"],
            ["users","Lead mới",lead+" <small>lead</small>"],
            ["target","KPI đội",target?Math.round(monthRev/target*1000)/10+"%":"—"],
            ["file","Đã nộp báo cáo",reported+"/"+people.length+" <small>Sale</small>","warn"]];};
        DEPT_HOME.sale.viec=[["Nhập báo cáo ngày","Tổng đơn · Lead · Doanh thu","bao-cao-ngay"],
          ["Phiếu cân","Xác nhận lấy / Hủy lấy","phieu-can"],
          ["Chương trình Sale","Gửi khách","chuong-trinh"]];
        DEPT_HOME.sale.ngoai=[["Sale chưa nộp báo cáo","Nhắc nộp trong ca","bao-cao-ngay"],
          ["Phiếu cân hết hàng","Báo khách đổi dòng","phieu-can"]];
      }
      if(DEPT_HOME.hcns){
        DEPT_HOME.hcns.metrics=function(){
          var roster=state.ktRoster||[];
          var att=state.attendanceToday||{};
          var notIn=roster.filter(function(x){return !(att[x.name]&&att[x.name].in);}).length;
          var leave=(state.ktLeave||[]).filter(function(x){
            return /cho|chờ/i.test(x.st||"");}).length;
          var soon=roster.filter(function(x){
            return /thieu|thiếu/i.test(x.doc||"");}).length;
          var noPin=roster.filter(function(x){
            return /chua|chưa/i.test(x.pin||"");}).length;
          return [["users","Nhân sự",roster.length+" <small>người</small>"],
            ["clock","Chưa vào ca",notIn+" <small>người</small>","warn"],
            ["flag","Nghỉ phép chờ",leave+" <small>đơn</small>","warn"],
            ["file","Hồ sơ còn thiếu",soon+" <small>hồ sơ</small>","warn"],
            ["key","Chưa đặt PIN",noPin+" <small>tài khoản</small>"]];};
        DEPT_HOME.hcns.viec=[["Duyệt nghỉ phép","Đơn chờ duyệt","nghi-phep"],
          ["Chấm công hôm nay","Vào ca · Ra ca","cham-cong"],
          ["Hợp đồng & hồ sơ","Bổ sung hồ sơ thiếu","hop-dong"]];
      }
      if(DEPT_HOME.quantri){
        DEPT_HOME.quantri.metrics=function(){return [
          ["alert","Đơn Mới tồn",(typeof SNAP!=="undefined"?SNAP.moi:0)+" <small>đơn</small>","warn"],
          ["flag","Vấn đề chưa xong",(state.qtIssues||[]).filter(function(x){
            return x.cat!=="xong";}).length+" <small>việc</small>","warn"],
          ["globe","Kết nối lỗi",(state.connections||[]).filter(function(c){
            return c.status==="error";}).length+" <small>cổng</small>","warn"],
          ["refresh","Cải tiến đang làm",(state.qtImprovements||[]).filter(function(x){
            return num(x.prog)<100;}).length+" <small>việc</small>"],
          ["check","Chờ phê duyệt",workflow&&workflow.summary
            ?workflow.summary.proposalsWaiting+" <small>việc</small>":"—"]];};
        DEPT_HOME.quantri.viec=[["Điểm nghẽn luồng kín","Theo dõi đơn tồn","luong-kin-diem-nghen"],
          ["Vấn đề hệ thống","Xử lí theo mức độ","van-de-he-thong"],
          ["App & kết nối","Kiểm tra cổng lỗi","app-du-lieu-ket-noi"]];
      }
      if(DEPT_HOME.kho){
        var oldKho=DEPT_HOME.kho.metrics;
        DEPT_HOME.kho.metrics=function(){
          var m=oldKho();
          m[1]=["box","Cảnh báo tồn",(state.inventory||[]).filter(function(x){
            return num(x.qty)<=num(x.min);}).length+" <small>mặt hàng</small>","warn"];
          m[2]=["alert","Lệch tồn",(state.inventory||[]).filter(function(x){
            return num(x.diff)!==0;}).length+" <small>mặt hàng</small>","warn"];
          return m;};
        DEPT_HOME.kho.ngoai=[["Hết hàng","Đề xuất nhập ngay","de-xuat-nhap"],
          ["Lệch tồn","Giải trình lệch tồn","kiem-kho"]];
      }
    }
  }catch(e){}

  /* v57: bảng nhân sự demo thiếu nhãn Giám đốc/Kế toán tổng hợp/
     nội bộ nên pill/filter hiện trống/lệch khóa Neon. Bổ sung nhãn
     vào đúng bảng demo, không đổi bố cục. */
  try{
    if(typeof KT_DEPT_LBL!=="undefined"){
      KT_DEPT_LBL.giamdoc="Giám đốc";
      KT_DEPT_LBL["ketoan-th"]="Kế toán tổng hợp";
      KT_DEPT_LBL["ketoan-nb"]="Kế toán nội bộ";
    }
    if(typeof KT_DEPT_TONE!=="undefined"){
      KT_DEPT_TONE.giamdoc="purple";
      KT_DEPT_TONE["ketoan-th"]="teal";
      KT_DEPT_TONE["ketoan-nb"]="teal";
    }
  }catch(e){}
  function personActive(r){
    if(r&&r.active!=null)return !!r.active;
    var s=String((r&&(r.status||r.employmentStatus))||"").toLowerCase();
    if(/nghỉ phép|nghi phep|nghỉ đột xuất|nghi dot xuat/.test(s))return true;
    return !/nghỉ việc|nghi viec|đã nghỉ|da nghi|^nghỉ$|inactive|disabled|khóa tài khoản|đã xóa|deleted/.test(s);
  }
  /* ---------- Đổ dataset vào đúng state demo ---------- */
  function applyPeople(){
    var people=rows("hr.people").filter(function(r){return r.name&&!r.deleted&&!/đã xóa|da xoa|deleted/i.test(String(r.status||""));});
    if(!people.length){
      /* v40 dự phòng: bảng staff thô từ db.nhanvien (đã lọc cột
         nhạy cảm phía server) khi hr.people chưa có dòng. */
      var byTable=(datasets["db.nhanvien"]||{}).rowsByTable||{};
      var raw=byTable.staff||byTable.nhan_vien||byTable.employees||[];
      if(!raw.length)Object.keys(byTable).forEach(function(t){
        if(!raw.length&&Array.isArray(byTable[t])
          &&byTable[t].some(function(r){return r.full_name||r.ho_ten;}))
          raw=byTable[t];});
            people=raw.map(function(r){
        var sid=/^staff-[a-z0-9-]+$/i.test(String(r.legacy_id||r.staff_id||r.id||""))
          ?String(r.legacy_id||r.staff_id||r.id):"";
        return {id:sid,sourceId:sid,legacyId:sid,
          name:r.full_name||r.name||r.staff_name||"",
          dept:r.dept||r.department||r.bo_phan||"",
          role:r.role||r.position||"",phone:r.phone||"",
          dob:r.dob||r.date_of_birth||r.ngay_sinh||"",
          address:r.address||r.dia_chi||"",
          gmail:r.gmail||r.work_email||r.email||"",
          joined:r.joined||r.start_date||r.ngay_vao_lam||"",
          startDate:r.start_date||r.joined||r.ngay_vao_lam||"",
          workTime:r.work_time||r.workTime||"",
          baseSalary:r.base_salary||r.baseSalary||0,
          status:r.status||(r.active===false?"Nghỉ việc":"Đang làm"),
          pinStatus:r.pinStatus||r.pin_status
            ||(r.pin_set?"Đã đặt":"Chưa đặt"),
          keyStatus:r.keyStatus||r.key_status
            ||(r.key_set?"Đã cài":"Chưa cài")};
      }).filter(function(r){return r.name&&!/đã xóa|da xoa|deleted/i.test(String(r.status||""));});
    }
    if(!people.length)return;
    state.pinValues={};
    /* v73: 4 số cuối Key POS chỉ lấy từ máy chủ, bỏ hint mẫu/snapshot. */
    state.keyLast={};
    people.forEach(function(r){
      if(r.keyHint)state.keyLast[deptKey(r.dept)+"|"+r.name]=String(r.keyHint).slice(-4);
    });
    state.staffList=people.filter(personActive).map(function(r){
      return {name:r.name,employeeCode:r.employeeCode||"",
        role:r.role||deptLabel(deptKey(r.dept)),
        dept:deptKey(r.dept),boPhan:r.boPhan||r.dept||""};
    });
    var att={}; rows("hr.attendance").forEach(function(r){
      if(String(r.date||"").slice(0,10)===todayIso())att[r.name]=r;
    });
    state.ktRoster=people.map(function(r){
      var a=att[r.name]||{};
      var sid=/^staff-[a-z0-9-]+$/i.test(String(r.sourceId||r.legacyId||r.id||""))
        ?String(r.sourceId||r.legacyId||r.id):"";
      return {id:sid||r.id||"",sourceId:sid,legacyId:sid,
        employeeCode:r.employeeCode||"",
        attendanceCode:r.attendanceCode||"",
        name:r.name,dept:deptKey(r.dept),boPhan:r.boPhan||r.dept||"",
        role:r.role||deptLabel(deptKey(r.dept)),
        pin:r.pinStatus||"Chưa đặt",key:r.keyStatus||"Chưa cài",
        keyHint:String(r.keyHint||"").slice(-4),keyShopId:r.keyShopId||null,
        mode:r.form||r.workForm||a.status||"",in:hm(a.checkIn),
        out:hm(a.checkOut),flag:"",
        contractEnd:r.contractEnd?dmy(r.contractEnd):"—",
        contractType:r.contractType||"",doc:r.doc||"Chưa rõ hồ sơ",
        phone:r.phone||"",dob:r.dob||"",address:r.address||"",
        gmail:r.gmail||"",joined:r.joined||r.startDate||"",
        startDate:r.startDate||r.joined||"",
        workTime:r.workTime||"",baseSalary:num(r.baseSalary),
        status:r.status||"",active:personActive(r),
        employmentStatus:personActive(r)?"Đang làm":"Đã nghỉ"};
    });
    function names(dept){return people.filter(function(r){
      return deptKey(r.dept)===dept&&personActive(r);
      }).map(function(r){return r.name;});}
    /* Payload nhân sự thiếu một bộ phận không xóa danh sách cũ. */
    try{ var saleNames=names("sale");
      if(saleNames.length||!SALE9.length)
        SALE9.splice.apply(SALE9,[0,SALE9.length].concat(saleNames)); }catch(e){}
    try{ var shipNames=names("ship");
      if(shipNames.length||!SHIP5.length)
        SHIP5.splice.apply(SHIP5,[0,SHIP5.length].concat(shipNames)); }catch(e){}
    try{ var khoNames=names("kho");
      if(khoNames.length||!KHO_STAFF.length)
        KHO_STAFF.splice.apply(KHO_STAFF,
          [0,KHO_STAFF.length].concat(khoNames)); }catch(e){}
    /* v2.201226.3: không xóa workForms (ca mặc định thật nạp từ
       att/staff-shifts ở 0427); hr.people chỉ thắng khi có giá trị. */
    state.workForms=state.workForms||{};
    people.forEach(function(r){
      if(r.form||r.workForm)state.workForms[r.name]=r.form||r.workForm;
    });
    var old={}; (state.salePeople||[]).forEach(function(p){old[p.name]=p;});
    state.salePeople=people.filter(function(r){
      return deptKey(r.dept)==="sale";
    }).map(function(r){
      var p=old[r.name]||{};
      return {name:r.name,workHours:r.workTime||p.workHours||"",
        mode:r.form||r.workForm||p.mode||"",
        today:p.today||{orders:0,lead:0,newOrders:0,rev:0,
          reported:false,reportTime:"",note:"",edited:""},
        month:p.month||{orders:0,lead:0,newOrders:0,rev:0,revTarget:0,
          ordersTarget:0,profit:0,profitTarget:0},
        attitude:p.attitude||[0,0,0,0],attitudeBy:p.attitudeBy||"",
        errors:p.errors||[],review:p.review||null};
    });
  }
  function applyAttendance(){
    var list=rows("hr.attendance");
    if(!list.length&&!(workflow&&workflow.attendance&&workflow.attendance.length))return;
    var today=todayIso();
    var yIso=new Date(Date.parse(today+"T00:00:00Z")-86400000)
      .toISOString().slice(0,10);
    state.attendanceToday={}; state.attendancePrev={};
    list.forEach(function(r){
      var d=String(r.date||"").slice(0,10);
      var rec={mode:r.status||"",in:hm(r.checkIn),out:hm(r.checkOut),flag:""};
      if(d===today)state.attendanceToday[r.name]=rec;
      if(d===yIso)state.attendancePrev[r.name]=rec;
    });
    if(workflow&&Array.isArray(workflow.attendance)){
      workflow.attendance.forEach(function(a){
        var d=dateKeyOf(a.at);
        if(d!==today)return;
        /* v2.201226.1: bản ghi chấm công backend hôm nay là chuẩn.
           Sự kiện workflow cũ chỉ bù người chưa có bản ghi backend,
           không làm sống lại giờ Admin đã sửa/xóa. */
        if(Object.prototype.hasOwnProperty.call(
            state.attendanceToday,a.name))return;
        var rec={mode:deptLabel(a.dept),in:"",out:"",flag:""};
        if(a.type==="in")rec.in=hm(a.at); else rec.out=hm(a.at);
        state.attendanceToday[a.name]=rec;
      });
    }
    var me=(window.VITOT_AUTH_USER||{}).name||"";
    state.myAttendanceHistory=list.filter(function(r){return r.name===me;})
      .slice(0,31).map(function(r){
        var i=hm(r.checkIn),o=hm(r.checkOut),hours="—";
        if(i&&o){
          var mins=(Number(o.slice(0,2))*60+Number(o.slice(3)))
            -(Number(i.slice(0,2))*60+Number(i.slice(3)));
          if(mins>0)hours=Math.floor(mins/60)+" giờ "
            +String(mins%60).padStart(2,"0")+" phút";
        }
        return {day:dmy(r.date),mode:r.status||"",in:i,out:o,
          hours:hours,badge:i&&o?"Đủ giờ":"Thiếu chấm công"};
      });
    var mine=state.attendanceToday[me];
    state.attendanceIn=!!(mine&&mine.in&&!mine.out);
    state.checkedOut=!!(mine&&mine.out);
  }
  function applySchedule(){
    var list=rows("hr.schedule");
    if(!list.length)return;
    /* v92: snapshot lịch vừa lưu thắng nguồn lịch cũ; nguồn thật
       chỉ bổ sung ô chưa có, không ghi đè đăng ký vừa đổi. */
    state.wsCalModes=state.wsCalModes||{};
    state.calModes=state.calModes||{};
    state.calRegistered=state.calRegistered||{};
    state.wsCalRegistered=state.wsCalRegistered||{};
    var savedScheduleKeys={};
    Object.keys(state.wsCalModes).forEach(function(k){
      savedScheduleKeys[k]=true;});
    list.forEach(function(r){
      var mode=/online/i.test(r.form||r.mode||"")?"online"
        :/partner|doi tac|đối tác/i.test(r.form||r.mode||"")?"partner"
        :/part/i.test(r.form||r.mode||"")?"parttime"
        :/nghi|off/i.test(r.form||r.mode||"")?"off":"cty";
      var key=deptKey(r.dept)+"|"+r.name+"|"+String(r.date||"").slice(0,10);
      if(state.wsCalModes[key]==null)state.wsCalModes[key]=mode;
      var plainKey=r.name+"|"+String(r.date||"").slice(0,10);
      if(state.calModes[plainKey]==null)state.calModes[plainKey]=mode;
      state.calRegistered[key]=true;
      state.calRegistered[plainKey]=true;
      state.wsCalRegistered[key]=true;
      if(r.workTime){
        state.shiftTimes=state.shiftTimes||{};
        var timeKey=r.name+"|"+String(r.date||"").slice(0,10);
        if(state.shiftTimes[timeKey]==null)
          state.shiftTimes[timeKey]=r.workTime;
      }
    });
    var now=new Date(), dow=(now.getDay()+6)%7;
    var mon=new Date(now); mon.setDate(now.getDate()-dow);
    state.scheduleWeek=state.scheduleWeek||{};
    list.forEach(function(r){
      var d=new Date(String(r.date||"").slice(0,10)+"T00:00:00");
      var idx=Math.round((d-mon)/86400000);
      if(idx<0||idx>6)return;
      if(!state.scheduleWeek[r.name])
        state.scheduleWeek[r.name]=["off","off","off","off","off","off","off"];
      if(savedScheduleKeys[deptKey(r.dept)+"|"+r.name+"|"
          +String(r.date||"").slice(0,10)])return;
      state.scheduleWeek[r.name][idx]=/online/i.test(r.form||r.mode||"")?"online"
        :/partner|doi tac|đối tác/i.test(r.form||r.mode||"")?"partner"
        :/part/i.test(r.form||r.mode||"")?"parttime"
        :/nghi|off/i.test(r.form||r.mode||"")?"off":"cty";
    });
  }
  function applyLeaveContractsPayroll(){
    var leave=rows("hr.leave");
    if(leave.length){
      /* v2.201226.30: hr.leave là nguồn thật của trạng thái nghỉ.
         Trước đây state.donTu bị thay bằng chính các dòng ktLeave
         (name/st/from dd/mm) nên đơn thật mất who/type/status/linkId;
         duyệt ở Nghỉ phép không tìm thấy đơn liên kết, dtApply không
         chạy, lịch/chấm công/lương đứng yên và tải lại bị hr.leave
         cũ ghi đè. Nay dựng đơn từ đúng cấu trúc, giữ vết/applied/
         lịch tạm của snapshot, đơn loại khác không bị xóa. */
      function isoOf(v){
        var t=String(v||"").trim();
        var m=t.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if(m)return m[1]+"-"+m[2]+"-"+m[3];
        m=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        return m?m[3]+"-"+m[2].padStart(2,"0")+"-"
          +m[1].padStart(2,"0"):"";
      }
      function statusOf(r){
        var t=String(r.st||r.status||r.state||"");
        if(/từ chối|tu choi|reject/i.test(t))return "Từ chối";
        if(/đã ghi nhận|da ghi nhan|recorded/i.test(t))return "Đã ghi nhận";
        if(/đã duyệt|da duyet|approved/i.test(t))return "Đã duyệt";
        if(/đã hủy|da huy|cancel/i.test(t))return "Đã hủy";
        return "Chờ duyệt";
      }
      var oldDon=Array.isArray(state.donTu)?state.donTu:[];
      var oldLeave=Array.isArray(state.ktLeave)?state.ktLeave:[];
      function sameLeave(d,r,from,to){
        if(!d)return false;
        if(d.linkId&&r.id&&String(d.linkId)===String(r.id))return true;
        if(d.id&&r.id&&String(d.id)===String(r.id))return true;
        return d.who===r.name&&d.from===from&&d.to===to;
      }
      state.ktLeave=leave.map(function(r,i){
        var from=isoOf(r.from),to=isoOf(r.to)||from;
        var id=String(r.id||("np-hr-"+(i+1)+"-"+from));
        var old=oldLeave.filter(function(x){
          return String(x.id||"")===id
            ||(x.name===r.name&&isoOf(x.isoFrom||x.from)===from
              &&isoOf(x.isoTo||x.to)===to);})[0]||{};
        var type=r.type==="dotxuat"||old.type==="dotxuat"
          ||/đột xuất|dot xuat/i.test(String(r.reason||r.title||""))
          ?"dotxuat":"phep";
        return {id:id,name:r.name||"",dept:deptKey(r.dept||old.dept),
          from:dmy(from),to:dmy(to),isoFrom:from,isoTo:to,
          days:num(r.days)||old.days||1,reason:r.reason||old.reason||"",
          st:statusOf(r),by:r.by||r.decidedBy||old.by||"",
          type:type,staffId:r.staffId||old.staffId||"",
          decisionReason:r.decisionReason||old.decisionReason||"",
          decidedAt:r.decidedAt||old.decidedAt||"",
          createdBy:r.createdBy||old.createdBy||"",
          createdAt:r.createdAt||old.createdAt||"",
          source:r.source||old.source||""};
      });
      var linked=state.ktLeave.map(function(x){
        var r=leave.filter(function(v){
          return String(v.id||"")===String(x.id);})[0]||{};
        var old=oldDon.filter(function(d){
          return sameLeave(d,{id:x.id,name:x.name},x.isoFrom,x.isoTo);
        })[0]||{};
        return Object.assign({},old,{
          id:old.id&&old.linkId?old.id:x.id,
          type:x.type,who:x.name,dept:x.dept,
          from:x.isoFrom,to:x.isoTo,fromTime:old.fromTime||"",
          toTime:old.toTime||"",detail:old.detail||"",
          reason:x.reason,status:x.st,
          created:old.created||x.createdAt||"",
          decidedBy:x.by||old.decidedBy||"",
          approveReason:(x.st==="Đã duyệt"||x.st==="Đã ghi nhận")
            ?(x.decisionReason||old.approveReason||""):"",
          rejectReason:x.st==="Từ chối"
            ?(x.decisionReason||old.rejectReason||""):"",
          linkKind:"leave",linkId:x.id,
          applied:old.applied||[],history:old.history||[],
          appliedDone:!!old.appliedDone,payDone:!!old.payDone,
          fromSchedule:old.fromSchedule||null,
          pendingRest:!!old.pendingRest,
          autoRecorded:x.st==="Đã ghi nhận"||!!old.autoRecorded});
      });
      var others=oldDon.filter(function(d){
        return d&&d.type!=="phep"&&d.type!=="dotxuat"
          &&d.linkKind!=="leave";});
      var snapshotOnly=oldDon.filter(function(d){
        return d&&(d.type==="phep"||d.type==="dotxuat")
          &&!linked.some(function(x){
            return sameLeave(d,{id:x.linkId,name:x.who},x.from,x.to);
          });});
      state.donTu=linked.concat(snapshotOnly,others);
      snapshotOnly.forEach(function(d){
        if(d.linkId&&state.ktLeave.some(function(x){
          return String(x.id)===String(d.linkId);}))return;
        state.ktLeave.unshift({id:d.linkId||("np-"+String(d.id).toLowerCase()),
          name:d.who,dept:d.dept,from:dmy(d.from),to:dmy(d.to),
          isoFrom:d.from,isoTo:d.to,
          days:Math.max(1,Math.round((Date.parse(d.to)-Date.parse(d.from))/86400000)+1),
          reason:d.reason,st:d.status,by:String(d.decidedBy||"").replace(/\s*\(.*\)$/,""),
          type:d.type});
        d.linkKind="leave";
        d.linkId=state.ktLeave[0].id;
      });
    }
    var contracts=rows("hr.contracts");
    if(contracts.length&&Array.isArray(state.ktRoster)){
      contracts.forEach(function(c){
        var p=state.ktRoster.filter(function(x){return x.name===c.name;})[0];
        if(!p)return;
        if(c.endDate||c.contractEnd)p.contractEnd=dmy(c.endDate||c.contractEnd);
        if(c.contractType||c.type)p.contractType=c.contractType||c.type;
        if(c.doc)p.doc=c.doc;
        if(num(c.baseSalary))p.baseSalary=num(c.baseSalary);
      });
    }
    var payroll=rows("hr.payroll");
    if(payroll.length){
      state.ktSalary=payroll.map(function(r,i){
        var base=num(r.base||r.baseSalary),bonus=num(r.kpi||r.bonus),
          fine=num(r.fine);
        return {id:r.id||("l"+(i+1)),name:r.name||"",dept:deptKey(r.dept),
          role:r.role||"",period:r.period||"",base:base,bonus:bonus,
          fine:fine,days:num(r.days),hours:num(r.hours),ot:num(r.ot),
          leave:num(r.leave),missing:num(r.missing),lunchH:num(r.lunchH),
          mgr:num(r.mgr),allow:num(r.allow),advance:num(r.advance),
          bhxh:num(r.bhxh),
          total:r.total==null?base+bonus-fine:num(r.total),
          st:r.status||r.state||"Chưa chi",
          tone:/da chi|đã chi/i.test(r.status||"")?"green":"amber",
          locked:!!r.locked};
      });
      var locked=payroll.filter(function(r){return r.locked;})[0];
      if(locked&&state.ktPayroll){
        state.ktPayroll.locked=true;
        state.ktPayroll.lockedAt=locked.period||"";
      }
    }
  }
  function applyNotifications(){
    /* v2.201226.42: hr.notifications là dataset chung có đệm, từng
       ghi đè trạng thái đã đọc mới bằng bản chưa đọc cũ sau ít phút.
       Thông báo chỉ lấy từ /api/legacy/messages theo đúng tài khoản
       (lớp 0404); ở đây chỉ còn nhắc việc. */
    var reminders=rows("hr.reminders");
    if(reminders.length)state.reminders=reminders.map(function(r){
      return {title:r.title||"",due:r.due||"",who:r.assignee||"",
        done:!!r.done};
    });
  }
  function applyPos(){
    var pos=datasets["pos.today"], shopee=datasets["pos.shopee"];
    var d=pos&&!pos.missing?pos:(shopee&&!shopee.missing?shopee:null);
    if(!d)return;
    var by=d.byStatus||{};
    function st(){var t=0;for(var i=0;i<arguments.length;i++)
      t+=num(by[arguments[i]]);return t;}
    try{
      SNAP.label="Dữ liệu thật · hôm nay";
      SNAP.rev=num(d.revenue); SNAP.revOrders=num(d.orders);
      SNAP.created=num(d.orders); SNAP.codToday=num(d.cod);
      SNAP.prepaid=num(d.prepaid);
      SNAP.moi=st("0","MỚI","Mới"); SNAP.xacNhan=st("1","ĐÃ XÁC NHẬN");
      /* v76 số Ship/Vận đơn chỉ từ state.orders (0415 sync),
         pos.today không ghi đè dangDong/choChuyen/daGui gây lệch hồ. */
      SNAP.collectedOrders=st("16","ĐÃ THU TIỀN");
      SNAP.codUnpaidToday=Math.max(0,num(d.cod));
      SNAP.codUnpaidTodayN=num(d.orders);
    }catch(e){}
    if(shopee&&!shopee.missing){
      var sb=shopee.byStatus||{};
      function sst(){var x=0;for(var i=0;i<arguments.length;i++)x+=num(sb[arguments[i]]);return x;}
      if(Array.isArray(state.spReturns)&&!state.spReturns.length
         &&sst("4","15","6")){
        state.spReturns=[{id:"sp-hoan-pos",code:sst("4","15","6")+" đơn hoàn/hủy",
          prod:"Từ shop VITOT SHOPEE đã kết nối",value:0,
          reason:"POS ghi trạng thái hoàn/hủy hôm nay",goods:"Kho kiểm hàng hoàn",
          cat:"cho",st:"Chờ xử lí",tone:"amber"}];
      }
      if(Array.isArray(state.spBatches)&&!state.spBatches.length&&num(shopee.orders)){
        state.spBatches=[{id:"sp-batch-pos",name:"VITOT SHOPEE hôm nay",
          orders:num(shopee.orders),kho:"Kho phụ trách đơn sàn",
          partner:"Đối tác sàn lấy hàng",cat:"cho",
          st:"Chờ Kho đóng",tone:"amber"}];
      }
    }
  }

  function dbTable(key,table){var d=datasets[key]||{};
    if(d.rowsByTable&&Array.isArray(d.rowsByTable[table]))return d.rowsByTable[table];
    return Array.isArray(d.rows)?d.rows.filter(function(r){return r._table===table;}):[];}
  function driveViewUrl(kind,fileId){
    return fileId?"/api/legacy/photo-file?kind="+encodeURIComponent(kind)
      +"&fileId="+encodeURIComponent(fileId)+"&size=view":"";
  }
  function applyDbDepartments(sel){
    /* sel=null: áp tất cả (full load). sel={key:1}: chỉ áp đúng
       dataset vừa kéo tươi — không áp lại dataset cũ của bộ phận
       khác đè lên số vừa sửa cục bộ (vd báo cáo Sale vừa lưu). */
    if(!sel||sel["db.sale"]){
    /* Sale Neon: báo cáo thật -> salePeople/myReports, chương trình -> promos. */
    var reports=dbTable("db.sale","sale_reports"); state.saleReportsRaw=reports;
    if(reports.length){
      var dates=reports.map(function(r){return String(r.report_date||"").slice(0,10);})
        .filter(Boolean).sort();
      var latest=todayIso(); /* v2.201226.3: hôm nay thật, không lấy ngày mới nhất */
      var byName={};
      (state.salePeople||[]).forEach(function(x){byName[x.name]=x;});
      Object.keys(byName).forEach(function(k){var p=byName[k];
        if(p.month){p.month.orders=0;p.month.lead=0;p.month.newOrders=0;p.month.rev=0;}
        p.today={orders:0,lead:0,newOrders:0,rev:0,reported:false,reportTime:"",note:"",edited:""};});
      reports.forEach(function(r){
        var name=r.staff_name||r.name||""; if(!name)return;
        var p=byName[name]||{name:name,workHours:"",mode:"",
          today:{orders:0,lead:0,newOrders:0,rev:0,reported:false,reportTime:"",note:"",edited:""},
          month:{orders:0,lead:0,newOrders:0,rev:0,revTarget:0,ordersTarget:0,profit:0,profitTarget:0},
          attitude:[0,0,0,0],attitudeBy:"",errors:[],review:null};
        var d=String(r.report_date||"").slice(0,10);
        if(d.slice(0,7)===latest.slice(0,7)){
          p.month.orders+=num(r.orders_closed); p.month.lead+=num(r.leads_received);
          p.month.newOrders+=num(r.new_lead_orders); p.month.rev+=num(r.revenue);
        }
        if(d===latest){p.today={orders:num(r.orders_closed),lead:num(r.leads_received),
          newOrders:num(r.new_lead_orders),rev:num(r.revenue),reported:true,
          reportTime:hm(r.submitted_at),note:r.note||"",edited:r.updated_at||"",
          reportId:r.id||r.report_id||"",reportDate:d};}
        byName[name]=p;
      });
      state.salePeople=Object.keys(byName).map(function(k){return byName[k];});
      var me=(window.VITOT_AUTH_USER||{}).name||"";
      state.myReports={};
      reports.filter(function(r){return (r.staff_name||r.name)===me;}).forEach(function(r){
        state.myReports[String(r.report_date||"").slice(0,10)]={
          orders:num(r.orders_closed),lead:num(r.leads_received),
          newOrders:num(r.new_lead_orders),rev:num(r.revenue),reported:true,
          reportTime:hm(r.submitted_at),note:r.note||"",edited:r.updated_at||""};});
    }
    var programs=dbTable("db.sale","sale_programs");
    if(programs.length)state.promos=programs.map(function(r){
      var d=r.data&&typeof r.data==="object"?r.data:{};
      return {name:r.name||d.name||"",price:num(d.price),salePrice:num(d.salePrice||d.sale_price),
        img:d.img||"",from:r.starts_on||d.from||"",to:r.ends_on||d.to||"",
        status:r.is_off?"Đã tắt":"Đang chạy",note:r.condition||d.note||"",by:d.by||""};});
    }
    if(!sel||sel["db.kho"]){
    /* Kho Neon: phiếu + dòng phiếu + tồn snapshot. */
    var slips=dbTable("db.kho","kho_slips"), lines=dbTable("db.kho","kho_slip_lines");
    if(slips.length&&!window.__vtKhoSlipsApiLoaded){
      var lineBySlip={};
      lines.forEach(function(l){(lineBySlip[l.slip_id]=lineBySlip[l.slip_id]||[]).push(l);});
      var mapped=slips.map(function(r){
        var ls=lineBySlip[r.id]||[], first=ls[0]||{};
        var prod=ls.map(function(l){return l.product_name;}).filter(Boolean).join(", ");
        var photos=r.photos;
        if(typeof photos==="string"){try{photos=JSON.parse(photos);}catch(e){photos=[];}}
        if(!Array.isArray(photos))photos=[];
        photos=photos.map(function(ph){
          if(typeof ph==="string"){var i=ph.indexOf("|");
            return i>0?{fileId:ph.slice(0,i),url:ph.slice(i+1)}:{fileId:ph,url:""};}
          return {fileId:ph.fileId||ph.photoFileId||"",url:ph.url||ph.photoUrl||""};
        }).filter(function(ph){return ph.fileId||ph.url;});
        var ph0=photos[0]||{};
        return {id:r.code||String(r.id),prod:prod||r.note||"Phiếu kho",
          qty:first.qty==null?"":String(first.qty),unit:first.unit||"",
          warehouse:r.warehouse||first.warehouse||"",
          lines:ls.map(function(l){return {prod:l.product_name||"",code:l.product_code||"",
            qty:l.qty,unit:l.unit||"",kg:l.kg||"",bi:l.tare_kg||l.bi||0};}),
          why:r.export_type||r.recipient||r.supplier||"",by:r.creator_name||"",
          time:r.created_text||dmy(r.date_key),status:r.stage||"Đã ghi",
          tone:/huy|hủy/i.test(r.stage||"")?"red":"green",
          photo:driveViewUrl("kho",ph0.fileId),photoFileId:ph0.fileId||"",
          photoUrl:ph0.url||"",photos:photos,hasPhoto:photos.length>0,
          photoLabel:"Ảnh phiếu "+(r.code||""),note:r.note||"",
          expect:r.expected_date||"",cancelled:"",_type:r.type};});
      state.stockIn=mapped.filter(function(x){return x._type==="in";});
      state.stockOut=mapped.filter(function(x){return x._type==="out";});
    }
    var stock=dbTable("db.kho","pos_stock_snapshot");
    if(stock.length&&!window.__vtKhoInventoryApiLoaded)state.inventory=stock.map(function(r){
      var qty=num(r.stock_qty!=null?r.stock_qty:r.sellable_qty);
      return {prod:r.product_name||r.variant_code||r.product_code||"",
        code:String(r.sample_code||r.variant_code||"").trim(),
        sku:r.sku||r.product_code||"",
        sampleCode:String(r.sample_code||r.variant_code||"").trim(),attribute:r.variant_attrs||r.variant||"",
        posActive:!/không/i.test(String(r.pos_status||"")),posStatus:r.pos_status||"Hoạt động",
        unit:r.unit||"",qty:qty,book:qty,real:qty,diff:0,min:0,checkedBy:"",
        sellable:r.sellable_qty!=null?num(r.sellable_qty):null,
        price:r.price||r.retail_price||0,imageUrl:r.image_url||r.image||"",
        incoming:r.incoming_qty!=null?num(r.incoming_qty):null,weight:r.weight||"",
        checkTime:r.synced_at_text||"",history:[]};})
      .filter(function(x){return x.prod;});
    var proposals=dbTable("db.kho","kho_proposals");
    if(proposals.length)state.khoSuggests=proposals.map(function(r){
      var d=r.data&&typeof r.data==="object"?r.data:r;
      return {id:d.code||d.id||String(r.id),prod:d.prod||d.product_name||"",
        prodLabel:d.prodLabel||d.product_name||d.prod||"",qty:d.qty||"",
        qtyNum:num(d.qtyNum||d.qty),unit:d.unit||"",by:d.by||d.creator_name||"",
        note:d.note||"",status:({pending:"Chờ duyệt",approved:"Đã duyệt",rejected:"Từ chối"})[d.status]||d.status||"Chờ duyệt",approvedBy:d.decided_by||d.approvedBy||"",
        rejectReason:d.decision_note||d.rejectReason||"",time:d.time||d.created_at_text||d.created_text||"",dbId:r.id};});
    /* Cân hàng Neon dùng chung Sale/Kho khi workflow app mới chưa có. */
    var weighReq=dbTable("db.kho","weigh_requests");
    var weighLines=dbTable("db.kho","weigh_lines");
    if(weighReq.length&&!window.__vtWeighNeonLoaded&&!(workflow&&workflow.weigh&&workflow.weigh.length)){
      var wl={}; weighLines.forEach(function(l){(wl[l.request_id]=wl[l.request_id]||[]).push(l);});
      state.weighTickets=weighReq.map(function(r){
        var ls=wl[r.id]||[];
        var done=ls.length&&ls.every(function(l){return /weighed|da-can|done/i.test(l.status||"");});
        var firstPhoto=ls.filter(function(l){return l.photo_file_id;})[0]||{};
        return {id:r.code||String(r.id),requestId:r.id,sale:r.sale_name||"",saleId:r.sale_id||"",ackBy:r.ack_by||"",unacked:!r.ack_by&&ls.some(function(l){return l.status==="waiting";}),created:hm(r.created_at_text),createdAt:r.created_at_text||r.created_at||"",createdMs:r.created_ms||0,
          createdMin:0,wait:"",status:done?"Đã cân xong":"Chờ cân",
          prod:ls.map(function(l){return l.product_name;}).join(", "),
          kg:"",khoBy:(ls[0]&&ls[0].weighed_by)||"",
          photo:driveViewUrl("weigh",firstPhoto.photo_file_id),
          photoFileId:firstPhoto.photo_file_id||"",photoUrl:firstPhoto.photo_url||"",
          lines:ls.map(function(l){return {lineId:l.id,prod:l.product_name||"",code:l.product_code||"",sampleCode:l.sample_code||"",warehouse:l.warehouse||"",note:l.sale_note||"",
            st:/cancel|huy/i.test(l.status||"")?"huy-lay"
              :String(l.status||"").toLowerCase()==="backordered"?"da-dat-hang"
              :/out|het/i.test(l.status||"")?"het"
              :/^(ordered|da-dat)$/i.test(l.status||"")?"da-dat"
              :/confirmed|da-lay/i.test(l.status||"")?"da-lay"
              :/weighed|da-can|done/i.test(l.status||"")?"da-can":"cho",
            rawStatus:l.status||"",
            kg:l.qty==null?"":String(l.qty).replace(".",","),
            khoBy:l.weighed_by||"",weighedAt:l.weighed_at_text||"",weighedMs:l.weighed_ms||0,photo:driveViewUrl("weigh",l.photo_file_id),
            photoFileId:l.photo_file_id||"",photoUrl:l.photo_url||"",
            backupPhoto:driveViewUrl("weigh",l.backup_photo_file_id),
            backupPhotoFileId:l.backup_photo_file_id||"",
            backupPhotoUrl:l.backup_photo_url||"",
            backupPhotoBy:l.backup_photo_by||"",
            backupPhotoAt:l.backup_photo_at_text||"",
            backupPhotoCode:l.backup_photo_code||"",
            order:r.pos_order_id||"",recall:l.reweigh_count||0,takenBy:l.confirmed_by||"",
            cancelReason:l.cancel_reason||"",cancelledBy:l.cancelled_by||""};})};});
      state.saleTickets=state.weighTickets.map(function(t){return {id:t.id,prod:t.prod,
        status:t.status,khoBy:t.khoBy,lines:t.lines.map(function(l){
          return [l.prod,l.st==="da-can"?"Đã cân "+l.kg+" kg":"Chưa cân"];})};});
    }
    }
    if(!sel||sel["db.ship"]||sel["db.kho"]){
    /* Ship Neon: đơn + claim -> orders/KPI/COD. */
    var shipOrders=dbTable("db.ship","orders");
    if(!shipOrders.length)shipOrders=dbTable("db.kho","pos_received_orders")
      .concat(dbTable("db.ship","pos_received_orders")).map(function(r){
        return {pos_order_id:r.pos_order_id,customer_name:r.customer_name,
          customer_phone:r.customer_phone,address:"",items_text:r.items_text,
          cod:r.cod,delivery_status:"Đã xác nhận",shipper_name:r.shipper_name,
          created_text:r.received_date_text};});
    var claims=dbTable("db.ship","ship_claims");
    if(shipOrders.length&&!window.__vtShipPoolLoaded&&!(workflow&&workflow.orders&&workflow.orders.length)){
      var claimBy={}; claims.forEach(function(c){claimBy[String(c.pos_order_id)]=c;});
      state.orders=shipOrders.map(function(r){
        var c=claimBy[String(r.pos_order_id)]||{};
        var ds=norm(r.delivery_status||r.pay_status||"");
        var stage=/huy/.test(ds)?"cancel":/hoan/.test(ds)?"return"
          :/nhan|delivered|done|thu tien/.test(ds)?"done"
          :/gui|giao|ship/.test(ds)?"sent":c.ship_name?"cho":"xac-nhan";
        return {code:String(r.pos_order_id||r.tracking_code||r.id),
          cust:r.customer_name||"",phone:r.customer_phone||"",addr:r.address||"",
          note:r.note||"",items:r.items_text?[[r.items_text,"x1"]]:[],
          total:num(r.cod),cod:num(r.cod),stage:stage,
          state:r.delivery_status||r.pay_status||"",ship:r.shipper_name||c.ship_name||"",
          sale:"",createdAt:r.created_text||"",history:[]};});
      try{
        SNAP.moi=state.orders.filter(function(o){return o.stage==="moi";}).length;
        SNAP.xacNhan=state.orders.filter(function(o){return o.stage==="xac-nhan";}).length;
        if(window.vitotSyncShipSnapFromState)
          window.vitotSyncShipSnapFromState();
        SNAP.codToday=state.orders.reduce(function(s,o){return s+num(o.cod);},0);
        SNAP.codUnpaidToday=state.orders.filter(function(o){return o.stage!=="done";})
          .reduce(function(s,o){return s+num(o.cod);},0);
        SNAP.label="Dữ liệu thật · Neon Ship";
      }catch(e){}
    }
    }
  }
  function applyWorkflow(){
    if(!workflow)return;
    var stageMap={"MỚI":"moi","ĐÃ XÁC NHẬN":"xac-nhan",
      "ĐANG ĐÓNG HÀNG":"dong","CHỜ CHUYỂN HÀNG":"cho",
      "ĐÃ GỬI HÀNG":"sent","ĐÃ NHẬN":"done","ĐÃ THU TIỀN":"done",
      "ĐÃ HỦY":"cancel","HOÀN":"return"};
    if(Array.isArray(workflow.orders)&&workflow.orders.length&&!window.__vtShipPoolLoaded){
      state.orders=workflow.orders.map(function(o){
        return {code:o.id,cust:o.customer||"",phone:o.phone||"",
          addr:o.address||"",note:o.note||"",items:o.items?[[o.items,"x1"]]:[],
          total:num(o.cod),cod:num(o.cod),stage:stageMap[o.state]||"moi",
          state:o.state,ship:o.ship||"",sale:o.createdBy||"",
          createdAt:o.createdAt||"",history:o.history||[]};
      });
    }
    if(Array.isArray(workflow.weigh)&&workflow.weigh.length&&!window.__vtWeighNeonLoaded){
      state.weighTickets=workflow.weigh.map(function(t){
        var done=t.state==="ĐÃ CÂN";
        return {id:t.id,sale:t.createdBy||"",
          created:hm(t.createdAt),createdAt:t.createdAt||"",createdMs:t.createdMs||0,createdMin:0,wait:"",
          status:done?"Đã cân xong":"Chờ cân",prod:t.items||"",
          kg:t.kg==null?"":String(t.kg).replace(".",","),
          khoBy:t.weighedBy||"",photo:t.photo||"",photoFileId:t.photoFileId||"",
          photoUrl:t.photoUrl||"",
          lines:(Array.isArray(t.lines)&&t.lines.length?t.lines:[{prod:t.items||"",note:t.note||"",
            st:done?"da-can":"cho",
            kg:t.kg==null?"":String(t.kg).replace(".",","),
            khoBy:t.weighedBy||"",photo:"",order:"",recall:0,takenBy:""}])
            .map(function(l){return {prod:l.prod||t.items||"",note:l.note||"",
              st:l.st||(done?"da-can":"cho"),
              kg:l.kg==null||l.kg===""?(t.kg==null?"":String(t.kg).replace(".",","))
                :String(l.kg).replace(".",","),
              khoBy:l.khoBy||t.weighedBy||"",photo:l.photo||t.photo||"",
              photoFileId:l.photoFileId||t.photoFileId||"",
              photoUrl:l.photoUrl||t.photoUrl||"",
              backupPhoto:l.backupPhoto||"",backupPhotoFileId:l.backupPhotoFileId||"",
              backupPhotoUrl:l.backupPhotoUrl||"",backupPhotoBy:l.backupPhotoBy||"",
              backupPhotoAt:l.backupPhotoAt||"",backupPhotoCode:l.backupPhotoCode||"",
              order:l.order||"",
              recall:num(l.recall),takenBy:l.takenBy||""};})};
      });
      state.saleTickets=state.weighTickets.map(function(t){
        return {id:t.id,prod:t.prod,status:t.status,khoBy:t.khoBy,
          lines:t.lines.map(function(l){
            return [l.prod,l.st==="da-can"?"Đã cân "+l.kg+" kg":"Chưa cân"];
          })};
      });
    }
    if(Array.isArray(workflow.proposals)&&workflow.proposals.length){
      state.proposals=workflow.proposals.map(function(p){
        return {id:p.id,title:p.title||"",detail:p.detail||"",
          money:num(p.money),
          status:p.state==="CHỜ DUYỆT"?"Chờ chuẩn bị"
            :p.state==="CHỜ GIÁM ĐỐC CHỐT"?"Chờ Giám đốc chốt"
            :p.state==="ĐÃ DUYỆT"?"Đã duyệt"
            :p.state==="TỪ CHỐI"?"Từ chối":p.state,
          by:p.createdBy||"",dept:p.dept||"",
          preparedBy:p.preparedBy||"",decidedBy:p.decidedBy||"",
          createdAt:p.createdAt?hm(p.createdAt)+" "+dmy(dateKeyOf(p.createdAt)):"",
          time:hm(p.createdAt)};
      });
    }
    if(Array.isArray(workflow.actions)&&workflow.actions.length){
      state.activityLog=workflow.actions.map(function(a){
        return {actor:a.actor||"",dept:deptLabel(a.dept),
          action:a.label||a.kind||"",detail:a.detail||"",
          time:hm(a.at)+" "+dmy(dateKeyOf(a.at)),
          badge:[deptLabel(a.dept),"blue"]};
      });
    }
    if(Array.isArray(workflow.schedule)&&workflow.schedule.length){
      /* v98: bản ghi đăng kí lịch riêng (schedule-register, đã
         chờ ghi bền Neon) là nguồn thắng snapshot dùng chung —
         áp SAU snapshot, ghi đè đúng ô, kể cả xóa giờ ngày Off.
         Trước đây chỉ áp khi hr.schedule rỗng nên lịch vừa đăng
         kí bị snapshot/nguồn cũ trả về như cũ sau tải lại. */
      state.wsCalModes=state.wsCalModes||{};
      state.wsCalRegistered=state.wsCalRegistered||{};
      state.calModes=state.calModes||{};
      state.calRegistered=state.calRegistered||{};
      state.saleShiftCodes=state.saleShiftCodes||{};
      state.shiftTimes=state.shiftTimes||{};
      workflow.schedule.forEach(function(r){
        if(!r||!r.name||!/^\d{4}-\d{2}-\d{2}$/.test(String(r.date||"")))return;
        var modeKey=["cty","online","parttime","partner","off"].indexOf(r.modeKey)>=0
          ?r.modeKey:/online/i.test(r.form||r.mode||"")?"online"
          :/partner|doi tac|đối tác/i.test(r.form||r.mode||"")?"partner"
          :/part/i.test(r.form||r.mode||"")?"parttime"
          :/nghi|off/i.test(r.form||r.mode||"")?"off":"cty";
        var key=deptKey(r.dept)+"|"+r.name+"|"+r.date;
        /* Nguồn chuẩn sale_schedule/att_modes đã nạp (0427) thì
           workflow hiển thị không ghi đè lại mã ca/hình thức. */
        var auth=(window.__vtSaleScheduleAuthKeys||{})
          [r.name+"|"+r.date];
        if(!auth){
          state.wsCalModes[key]=modeKey;
          state.calModes[r.name+"|"+r.date]=modeKey;
          if(r.code!==undefined)
            state.saleShiftCodes[r.name+"|"+r.date]=r.code||"";
        }
        state.wsCalRegistered[key]=true;
        state.calRegistered[r.name+"|"+r.date]=true;
        if(r.hours&&!(!r.code&&modeKey!=="parttime"))
          state.shiftTimes[r.name+"|"+r.date]=r.hours;
        else if(modeKey==="off"||(!r.code&&modeKey!=="parttime"))
          delete state.shiftTimes[r.name+"|"+r.date];
      });
    }
  }
  /* Kho/phieu can khong vao snapshot: Neon Kho la nguon duy nhat. */
  var SHARED_KEYS=[
    "scheduleWeek","calModes",
    "wsCalModes","wsCalRegistered","calRegistered","shiftTimes","saleShiftCodes","workForms","donTu","donTuPay",
    "proposals","reminders","activityLog","tnTien","tnDoiSoat",
    "tnPhiQuay","tnCa","ktCod","ktCashier","ktDaily","ktShipPay","recon",
    "spOrders","spReturns","spRecon","spBatches","mktCampaigns","mktLeads",
    "mktChannels","mktDaily","qtIssues","qtImprovements","qtBottlenecks",
    "kpiPlan","codPaid","shipSeq"];
  /* v2.201226.35: baseline + version từng khóa shared/private để
     persist chỉ patch khóa đã đổi kèm baseVersion; máy chủ từ
     chối khóa cũ/không phải chủ, xóa rỗng thắng bản cũ. */
  var patchMeta=window.__vtPatchMeta||(window.__vtPatchMeta=
    {ready:false,shared:{},private:{},privateLoad:{}});
  var SHARED_WRITE_CLIENT={
    tnTien:["thungan","ketoan","ketoan-th"],
    tnDoiSoat:["thungan","ketoan","ketoan-th"],
    tnPhiQuay:["thungan","ketoan","ketoan-th"],
    tnCa:["thungan","ketoan","ketoan-th"],
    ktCod:["thungan","ketoan","ketoan-th"],
    ktCashier:["thungan","ketoan","ketoan-th"],
    ktDaily:["ketoan","ketoan-th"],ktShipPay:["ketoan","ketoan-th"],
    recon:["kho","thungan","ketoan","ketoan-th"],
    spOrders:["shopee","kho"],spReturns:["shopee","kho"],
    spBatches:["shopee","kho"],spRecon:["shopee","ketoan","ketoan-th"],
    mktCampaigns:["mkt","quantri"],mktChannels:["mkt","quantri"],
    mktDaily:["mkt","quantri"],mktLeads:["mkt","quantri","sale"],
    qtIssues:["quantri","giamdoc"],qtBottlenecks:["quantri","giamdoc"],
    kpiPlan:["quantri","sale"],
    codPaid:["thungan","ketoan","ketoan-th","vandon","ship"],
    shipSeq:["ship","vandon"],activityLog:[],
    donTuPay:["hcns","giamdoc","quantri"]};
  function sharedCanWriteClient(k){
    var u=window.VITOT_AUTH_USER||{};
    if(u.admin||state.dept==="admin"
      ||(state.dept==="quantri"&&/\badmin\b/i.test(String(u.role||""))))
      return true;
    var v=SHARED_WRITE_CLIENT[k];
    return v===undefined||v.indexOf(state.dept)>=0;
  }
  function applySnapshots(){
    if(!workflow||!Array.isArray(workflow.records))return;
    patchMeta.ready=true;
    workflow.records.slice().sort(function(a,b){
      return String(a.updatedAt||a.createdAt||"")
        .localeCompare(String(b.updatedAt||b.createdAt||""));
    }).forEach(function(rec){
      if(!rec.payload||!rec.payload.state)return;
      var saved=rec.payload.state;
      var own=rec.dept===state.dept||["admin","giamdoc"].indexOf(state.dept)>=0
        ||(state.dept==="hcns"&&/hr|nhan|luong|nghi|hop-dong/.test(String(rec.collection||"")));
      Object.keys(saved).forEach(function(k){
        /* Snapshot cũ trên máy chủ còn orders: không áp lại,
           hồ Ship chỉ từ POS/claim Neon (0415). */
        if(["dept","screen","mobile","navOpen","orders","weighTickets",
          "salePeople","myReports","attendanceToday","attendancePrev","otList",
          "deptNotifs","promos","shipProofBills","notifUnread","staffList",
          "saleTickets","stockIn","stockOut","khoChecks","khoProcess","adminNotifs","myAttendanceHistory","ktOpen","dispatchSelected",
          "khoSuggests","inventory"].indexOf(k)>=0)return;
        if(rec.collection==="shared-state"&&SHARED_KEYS.indexOf(k)<0)return;
        if(rec.collection!=="shared-state"&&!own&&SHARED_KEYS.indexOf(k)<0)return;
        var cur=state[k],next=saved[k];
        var ver=rec.keyVersions&&rec.keyVersions[k]!=null
          ?Number(rec.keyVersions[k]):null;
        var metaBag=rec.collection==="shared-state"
          ?patchMeta.shared
          :(patchMeta.private[rec.screen||""]=
            patchMeta.private[rec.screen||""]||{});
        var oldMeta=metaBag[k];
        if(ver!=null&&oldMeta&&Number(oldMeta.version||0)>ver)return;
        if(ver==null){
          /* Bản ghi cũ chưa version: giữ chốt rỗng cũ. Có version
             thì rỗng là xóa thật, thắng dữ liệu đang hiện. */
          if(Array.isArray(next)&&!next.length&&Array.isArray(cur)&&cur.length)return;
          if(next&&typeof next==="object"&&!Array.isArray(next)
              &&!Object.keys(next).length&&cur&&typeof cur==="object"
              &&Object.keys(cur).length)return;
          if((next===null||next===undefined||next==="")
              &&cur!==null&&cur!==undefined&&cur!=="")return;
        }
        state[k]=next;
        metaBag[k]={json:JSON.stringify(next===undefined?null:next),
          version:ver==null?(oldMeta?oldMeta.version||0:0):ver};
      });
    });
  }
  function applyFinance(){
    var orders=(workflow&&workflow.orders)||[];
    var done=orders.filter(function(o){
      return o.state==="ĐÃ NHẬN"||o.state==="ĐÃ THU TIỀN";});
    if(done.length){
      var byShip={},old={};
      (state.ktCod||[]).forEach(function(x){old[x.ship]=x;});
      done.forEach(function(o){
        var ship=o.ship||"Chưa gán ship";
        if(!byShip[ship])byShip[ship]={id:"cod-"+norm(ship).replace(/\s+/g,"-"),
          ship:ship,orders:0,must:0,paid:0,fee:0};
        byShip[ship].orders++; byShip[ship].must+=num(o.cod);
        if(o.state==="ĐÃ THU TIỀN")byShip[ship].paid+=num(o.cod);
        byShip[ship].fee+=num(o.partnerFee||o.partner_fee||o.fee);
      });
      state.ktCod=Object.keys(byShip).map(function(ship){
        var x=byShip[ship],o=old[ship]||{};
        x.paid=Math.max(x.paid,Math.min(x.must,num(o.paid)));
        x.st=x.paid>=x.must?"Đã nộp đủ":"Còn thiếu";
        x.tone=x.paid>=x.must?"green":"amber";
        x.detail=o.detail||[["Đơn đã giao",x.orders+" đơn"],
          ["COD cần nộp",x.must.toLocaleString("vi-VN")+"đ"],
          ["Đã nộp",x.paid.toLocaleString("vi-VN")+"đ"],
          ["Hạn bổ sung","Trước 22:00 hôm nay"]];
        if(o.billUrl&&String(o.billUrl).indexOf("blob:")!==0)x.billUrl=o.billUrl;
        return x;
      });
      var oldPay={}; (state.ktShipPay||[]).forEach(function(x){oldPay[x.ship]=x;});
      state.ktShipPay=state.ktCod.map(function(x){
        var o=oldPay[x.ship]||{},fee=byShip[x.ship].fee||num(o.fee);
        return {id:x.id,ship:x.ship,orders:x.orders,fee:fee,
          paid:Math.min(fee,num(o.paid)),payDay:o.payDay||dmy(todayIso()),
          st:fee&&num(o.paid)>=fee?"Đã trả":"Chờ trả ngày hôm sau",
          tone:fee&&num(o.paid)>=fee?"green":"amber"};
      });
    }
    if(!done.length&&datasets["pos.today"]&&!datasets["pos.today"].missing
       &&num(datasets["pos.today"].cod)&&!(state.ktCod||[]).length){
      var paidAll=workflow&&workflow.summary?num(workflow.summary.codCollected):0;
      state.ktCod=[{id:"cod-pos",ship:"Ship nhà",orders:num(datasets["pos.today"].orders),
        must:num(datasets["pos.today"].cod),paid:Math.min(paidAll,num(datasets["pos.today"].cod)),
        st:paidAll>=num(datasets["pos.today"].cod)?"Đã nộp đủ":"Còn thiếu",
        tone:paidAll>=num(datasets["pos.today"].cod)?"green":"amber",
        detail:[["COD cần nộp",num(datasets["pos.today"].cod).toLocaleString("vi-VN")+"đ"],
          ["Nguồn","POS hôm nay · tách theo ship khi Ship xác nhận giao"],
          ["Hạn bổ sung","Trước 22:00 hôm nay"]]}];
    }
    var codSys=(state.ktCod||[]).reduce(function(s,x){return s+num(x.must);},0);
    var codReal=(state.ktCod||[]).reduce(function(s,x){return s+num(x.paid);},0);
    var pos=datasets["pos.today"];
    if(codSys||(pos&&!pos.missing)){
      if(!codSys&&pos&&!pos.missing)codSys=num(pos.cod);
      var cash=(state.tnTien||[]).filter(function(x){return x.cat==="tien-mat";})
        .reduce(function(s,x){return s+num(x.amount);},0);
      var bank=(state.tnTien||[]).filter(function(x){
          return x.cat==="chuyen-khoan"&&x.id!=="ck2";})
        .reduce(function(s,x){return s+num(x.amount);},0)
        ||(pos&&!pos.missing?num(pos.prepaid):0);
      var day=dmy(todayIso()),oldDaily=(state.ktDaily||[])
        .filter(function(x){return x.day===day;})[0]||{};
      var todayRow={id:"d-"+todayIso(),day:day,codSys:codSys,
        codReal:Math.max(codReal,num(oldDaily.codReal)),
        cash:cash||num(oldDaily.cash),bank:bank||num(oldDaily.bank),
        st:oldDaily.st||"Chưa chốt",tone:oldDaily.tone||"amber"};
      state.ktDaily=[todayRow].concat((state.ktDaily||[])
        .filter(function(x){return x.day!==day;}));
      state.ktCashier=[{id:"tn-cod",name:"COD ship nộp",
        src:(state.ktCod||[]).length+" ship nộp vào tài khoản công ty",
        sys:codSys,real:todayRow.codReal,
        st:codSys>todayRow.codReal?"Còn thiếu":"Khớp",
        tone:codSys>todayRow.codReal?"amber":"green",
        detail:[["COD cần nộp",codSys.toLocaleString("vi-VN")+"đ"],
          ["Đã nộp",todayRow.codReal.toLocaleString("vi-VN")+"đ"],
          ["Hạn bổ sung","Trước 22:00 hôm nay"]]}]
        .concat((state.ktCashier||[]).filter(function(x){return x.id!=="tn-cod";}));
      state.tnDoiSoat=[{id:"ds1",name:"COD ship nộp",sys:codSys,
        real:todayRow.codReal,st:codSys>todayRow.codReal?"Còn thiếu":"Khớp",
        tone:codSys>todayRow.codReal?"amber":"green",
        detail:[["COD cần nộp",codSys.toLocaleString("vi-VN")+"đ"],
          ["Thực tế đã nộp",todayRow.codReal.toLocaleString("vi-VN")+"đ"],
          ["Việc cần làm","Nhắc ship bổ sung đủ trước 22:00, phí ship trả riêng"]]}]
        .concat((state.tnDoiSoat||[]).filter(function(x){
          return x.id!=="ds1"&&x.name!=="COD ship nộp";}));
    }
  }
  function applyAll(opts){
    /* opts=null: full load, áp tất cả như cũ. opts={keys:{...},
       workflow:bool}: selective — chỉ áp phần vừa kéo tươi.
       Snapshot/workflow cũ KHÔNG áp lại khi không kéo workflow,
       tránh ghi đè số vừa sửa cục bộ bằng bản snapshot cũ. */
    var sel=opts&&opts.keys?opts.keys:null;
    var wf=!sel||!!opts.workflow;
    function has(){for(var i=0;i<arguments.length;i++)
      if(!sel||sel[arguments[i]])return true;return false;}
    applying=true;
    try{
      var me=window.VITOT_AUTH_USER||{};
      if(me.name){
        if(state.dept==="sale")MY_SALE=me.name;
        if(state.dept==="ship")MY_SHIP=me.name;
        if(state.dept==="kho")MY_KHO=me.name;
        if(state.dept==="admin")MY_ADMIN=me.name;
        if(state.dept==="vandon"&&typeof MY_VANDON!=="undefined")MY_VANDON=me.name;
        if(state.dept==="thungan"&&typeof TN_ME!=="undefined")TN_ME=me.name;
        try{ if(DEPTS[state.dept])DEPTS[state.dept].user=me.name; }catch(e){}
      }
    }catch(e){}
    try{
      /* v48: snapshot cũ áp TRƯỚC dữ liệu nhân sự thật. Trước đây
         applyPeople chạy trước rồi snapshot ghi đè ktRoster/staffList
         nên xóa nhân sự xong load lại dòng vừa xóa sống lại, phải
         tải trang mới thấy đúng. Nay người thật thắng snapshot. */
      if(wf)applySnapshots();
      if(has("hr.people","db.nhanvien"))applyPeople();
      /* Chấm công/lịch chỉ áp khi dataset của nó vừa kéo tươi;
         phần workflow.schedule vẫn áp trong applyWorkflow. */
      if(has("hr.attendance"))applyAttendance();
      if(has("hr.schedule"))applySchedule();
      if(has("hr.leave","hr.contracts","hr.payroll"))
        applyLeaveContractsPayroll();
      if(has("hr.reminders"))applyNotifications();
      /* Bia mộ xóa mềm thắng mọi danh sách snapshot còn sót. */
      try{
        var deletedStaff=((workflow&&workflow.hr&&workflow.hr.staff)||[])
          .filter(function(x){return x.deleted;});
        if(deletedStaff.length){
          var isDeleted=function(x){
            return deletedStaff.some(function(d){
              var sid=d.sourceId||d.legacyId||d.id||"";
              return (sid&&(x.sourceId===sid||x.legacyId===sid||x.id===sid))
                ||(x.name===d.name&&deptKey(x.dept)===deptKey(d.dept)
                  &&(!d.role||!x.role||x.role===d.role));});};
          /* v56: onlineUsers là trạng thái phiên thật máy chủ,
             không lọc theo bia mộ snapshot (trùng tên/bộ phận với
             hồ sơ đã xóa là người đang online bị ẩn oan). */
          ["ktRoster","staffList","salePeople"].forEach(function(k){
            if(Array.isArray(state[k]))state[k]=state[k].filter(function(x){return !isDeleted(x);});});
          deletedStaff.forEach(function(d){
            if(state.devices)delete state.devices[d.name];
            if(state.workForms)delete state.workForms[d.name];});
        }
      }catch(e){}
      /* Dữ liệu thật vừa thay state.settings: nháp chưa ai chạm
         phải theo giá trị đã lưu, không báo chưa lưu giả. */
      try{ if(typeof syncSettingsDraftFromSaved==="function")
        syncSettingsDraftFromSaved(); }catch(e){}
      if(has("pos.today","pos.shopee"))applyPos();
      var inbox=has("inbox.pages")?datasets["inbox.pages"]:null;
      if(inbox&&!inbox.missing&&Array.isArray(inbox.pages)&&inbox.pages.length
         &&Array.isArray(state.mktChannels)&&!state.mktChannels.length){
        state.mktChannels=inbox.pages.map(function(pg,i){
          return {id:pg.id||("page"+i),channel:pg.name||"Trang Pancake",
            budget:0,spend:0,lead:0,orders:0,rev:0,cat:"chay",
            st:"Đã kết nối Inbox",tone:"green"};});
      }
      applyDbDepartments(sel);
      if(wf)applyWorkflow();
      if(wf||has("pos.today"))applyFinance();
      try{
        var me2=window.VITOT_AUTH_USER||{};
        if(state.dept==="sale"&&me2.name
           &&!(state.salePeople||[]).some(function(x){return x.name===me2.name;})){
          state.salePeople=(state.salePeople||[]).concat([{name:me2.name,
            workHours:"",mode:"",
            today:{orders:0,lead:0,newOrders:0,rev:0,reported:false,
              reportTime:"",note:"",edited:""},
            month:{orders:0,lead:0,newOrders:0,rev:0,revTarget:0,
              ordersTarget:0,profit:0,profitTarget:0},
            attitude:[0,0,0,0],attitudeBy:"",errors:[],review:null}]);
        }
        if(datasets["pos.shopee"]&&!datasets["pos.shopee"].missing
           &&state.spRecon&&state.spRecon[0]&&state.spRecon[0].id==="ds0"){
          state.spRecon[0].rev=num(datasets["pos.shopee"].revenue);
          state.spRecon[0].day=dmy(todayIso());
          state.spRecon[0].st="Chưa đối soát tiền sàn";
        }
      }catch(e){}
      window.VITOT_DATA_CONNECTED=Object.keys(datasets).some(function(k){
        var d=datasets[k]; return d&&!d.missing;
      })||!!workflow;
    }finally{applying=false;
      if(typeof refreshPatchBaseline==="function")refreshPatchBaseline();}
  }

  /* ---------- KPI + bảng demo: lọc/tìm/phân trang ---------- */
  var KPI_RULES=[
    [/doanh thu/,function(){var d=datasets["pos.today"]||datasets["pos.shopee"];
      return d&&!d.missing?num(d.revenue):null;}],
    [/tong don|so don|don hang/,function(){var d=datasets["pos.today"];
      return d&&!d.missing?num(d.orders):null;}],
    [/don moi/,function(){return typeof SNAP!=="undefined"?SNAP.moi:null;}],
    [/cho kho|dang dong|cho dong/,function(){
      return typeof SNAP!=="undefined"?SNAP.dangDong+SNAP.xacNhan:null;}],
    [/cho chuyen/,function(){return typeof SNAP!=="undefined"?SNAP.choChuyen:null;}],
    [/da gui|dang giao/,function(){return typeof SNAP!=="undefined"?SNAP.daGui:null;}],
    [/tong cod|cod hom nay|cod can thu/,function(){var d=datasets["pos.today"];
      return d&&!d.missing?num(d.cod):null;}],
    [/nhan su|nhan vien|tong nguoi/,function(){
      var r=rows("hr.people");return r.length?r.length:null;}],
    [/cham cong|di lam|dang lam/,function(){
      var n=Object.keys(state.attendanceToday||{}).length;
      return n||null;}],
    [/cho can|phieu can/,function(){
      return workflow&&workflow.summary?workflow.summary.weighWaiting:null;}],
    [/cho duyet|de xuat/,function(){
      return workflow&&workflow.summary?workflow.summary.proposalsWaiting:null;}],
    [/nghi phep|don nghi/,function(){
      return workflow&&workflow.summary?workflow.summary.leavesWaiting:null;}],
    [/hoan|huy san|hoan huy/,function(){
      return Array.isArray(state.spReturns)
        ?state.spReturns.filter(function(x){return x.cat!=="xong";}).length:null;}],
    [/lead chua|chua lien he/,function(){
      return Array.isArray(state.mktLeads)?state.mktLeads.reduce(function(s,x){
        return s+Math.max(0,num(x.lead)-num(x.contacted));},0):null;}],
    [/chien dich/,function(){
      return Array.isArray(state.mktCampaigns)?state.mktCampaigns.length:null;}],
    [/van de|diem nghen/,function(){
      var a=(state.qtIssues||[]).filter(function(x){return x.cat!=="xong";}).length;
      var b=(state.qtBottlenecks||[]).length; return a+b||null;}],
    [/phieu nhap|nhap kho/,function(){
      return Array.isArray(state.stockIn)?state.stockIn.length:null;}],
    [/phieu xuat|xuat kho/,function(){
      return Array.isArray(state.stockOut)?state.stockOut.length:null;}],
    [/che bien/,function(){
      return Array.isArray(state.khoProcess)?state.khoProcess.length:null;}],
    [/ton kho|mat hang/,function(){
      return Array.isArray(state.inventory)?state.inventory.length:null;}],
    [/ship.*cod|cod.*thieu|con thieu/,function(){
      return workflow&&workflow.summary?workflow.summary.codPending:null;}],
    [/da thu|da nop/,function(){
      return workflow&&workflow.summary?workflow.summary.codCollected:null;}]
  ];
  function fillKpis(){
    document.querySelectorAll(".kpi").forEach(function(card){
      var lbl=card.querySelector(".lbl"),numEl=card.querySelector(".num");
      if(!lbl||!numEl)return;
      var t=norm(lbl.textContent);
      for(var i=0;i<KPI_RULES.length;i++){
        if(KPI_RULES[i][0].test(t)){
          var v=KPI_RULES[i][1]();
          if(v!=null&&isFinite(v))numEl.textContent=
            (/doanh thu|cod|tien|phi|chi phi|luong|thuong|phat/.test(t)&&Math.abs(v)>=1000
              &&typeof fmtMoney==="function")?fmtMoney(v)
              :Number(v).toLocaleString("vi-VN");
          break;
        }
      }
    });
    document.querySelectorAll(".src-tag").forEach(function(el){
      el.textContent=window.VITOT_DATA_CONNECTED
        ?"Dữ liệu thật":"Chưa kết nối dữ liệu";
    });
  }
  function enhanceTables(){
    document.querySelectorAll("#content table").forEach(function(table){
      var tbody=table.querySelector("tbody");
      if(!tbody||!tbody.children.length)return;
      if(!table.classList.contains("dt-table")&&table.querySelector("thead"))
        table.classList.add("dt-table");
      var panel=table.closest(".panel")||table.parentElement;
      var chips=panel?Array.prototype.slice.call(
        panel.querySelectorAll(".fchip[data-filter]")):[];
      Array.prototype.forEach.call(tbody.children,function(tr){
        tr.setAttribute("data-search",
          tr.textContent.replace(/\s+/g," ").trim());
        if(!tr.getAttribute("data-cat")||tr.getAttribute("data-cat")==="all"){
          var txt=norm(tr.textContent),cat="all";
          for(var i=0;i<chips.length;i++){
            var val=chips[i].getAttribute("data-filter");
            if(!val||val==="all")continue;
            var lbl=norm(chips[i].textContent);
            if((lbl&&txt.indexOf(lbl)>=0)||txt.indexOf(norm(val.replace(/-/g," ")))>=0){
              cat=val;break;
            }
          }
          tr.setAttribute("data-cat",cat);
        }
      });
      if(table.closest("[data-paged]")||table.hasAttribute("data-no-paged"))return;
      var box=table.parentElement;
      if(box&&box.querySelectorAll("table").length===1
         &&box.children.length<=2){
        box.setAttribute("data-paged","");
        box.setAttribute("data-paged-unit","dòng");
        if(!box.getAttribute("data-filter"))
          box.setAttribute("data-filter","all");
      }
    });
    document.querySelectorAll("#content [data-paged]").forEach(function(box){
      if(box.querySelector("table"))return;
      Array.prototype.forEach.call(box.children,function(el){
        if(el.hasAttribute("data-empty"))return;
        if(!el.getAttribute("data-search"))
          el.setAttribute("data-search",el.textContent.replace(/\s+/g," ").trim());
      });
    });
    try{ if(typeof initPagedLists==="function")initPagedLists(); }catch(e){}
    try{ if(typeof applyPaged==="function")
      document.querySelectorAll("#content [data-paged]").forEach(applyPaged);
    }catch(e){}
  }
  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    var out=origRenderScreen(opts);
    if(!window.__vtLastRenderSkipped){fillKpis(); enhanceTables();}
    return out;
  };
  window.renderScreen=renderScreen;

  /* ---------- Lưu thật mọi nút/form demo ---------- */
  /* orders KHÔNG vào snapshot: hồ Ship là POS + claim Neon
     (0415), snapshot dùng chung người lưu sau thắng từng ghi đè
     hồ thật bằng bản cũ kèm SĐT/địa chỉ khách, payload phình. */
  /* Khóa dẫn xuất/UI (notifUnread, adminNotifs,
     myAttendanceHistory, ktOpen, dispatchSelected) KHÔNG lưu
     snapshot: nguồn thật tự tính lại khi nạp, lưu chỉ tự xung
     đột version gây toast kỹ thuật cho nhân viên. */
  var SNAP_KEYS=[
    "scheduleWeek","calModes","wsCalModes","wsCalRegistered","calRegistered","shiftTimes","saleShiftCodes",
    "workForms","ktRoster","ktLeave","ktSalary",
    "ktPayroll","ktPayCfg","donTu","donTuPay","proposals","reminders",
    "activityLog","tnTien","tnDoiSoat","tnPhiQuay","tnCa",
    "ktCod","ktCashier","ktDaily","ktShipPay","recon","spOrders",
    "spReturns","spRecon","spBatches","mktCampaigns","mktLeads",
    "mktChannels","mktDaily","qtIssues","qtImprovements","qtBottlenecks",
    "kpiPlan","settings","khoSettings","departments","navLabels",
    "codPaid","shipSeq","attendanceIn","checkedOut","tnLog",
    "tnClosed","commonAttIn","commonAttOut"];
  var SCHED_MAP_KEYS={calModes:1,wsCalModes:1,calRegistered:1,
    wsCalRegistered:1,shiftTimes:1,saleShiftCodes:1,workForms:1};
  function clean(v,depth,keyName){
    if(depth>8)return null;
    if(Array.isArray(v))return v.slice(0,500).map(function(x){
      return clean(x,depth+1);});
    if(v&&typeof v==="object"){
      var out={};
      /* v98: map lịch nhiều nhân sự × nhiều ngày vượt 300 ô —
         trần 300 cũ cắt mất đăng kí ở cuối map. */
      Object.keys(v).slice(0,SCHED_MAP_KEYS[keyName]?3000:300)
      .forEach(function(k){
        if(/pin|password|passwd|secret|token|hash|credential|api[_-]?key|pos[_-]?key|keylast/i.test(k)
           &&!/status/i.test(k))return;
        out[k]=clean(v[k],depth+1,k);
      });
      return out;
    }
    if(typeof v==="string")
      return v.indexOf("data:image/")===0||v.indexOf("blob:")===0?"":v.slice(0,4000);
    return v;
  }
  function cleanTruncated(v,depth,keyName){
    if(depth>8)return true;
    if(Array.isArray(v)){
      if(v.length>500)return true;
      return v.some(function(x){return cleanTruncated(x,depth+1,"");});
    }
    if(v&&typeof v==="object"){
      var keys=Object.keys(v);
      var cap=SCHED_MAP_KEYS[keyName]||keyName==="scheduleWeek"
        ||keyName==="codPaid"?3000:300;
      if(keys.length>cap)return true;
      return keys.some(function(k){
        if(/pin|password|passwd|secret|token|hash|credential|api[_-]?key|pos[_-]?key|keylast/i.test(k)
           &&!/status/i.test(k))return false;
        return cleanTruncated(v[k],depth+1,k);});
    }
    return typeof v==="string"&&v.length>4000
      &&v.indexOf("data:image/")!==0;
  }
  function snapshotState(keys){
    var out={};
    (keys||SNAP_KEYS).forEach(function(k){
      if(state[k]!==undefined)out[k]=clean(state[k],0,k);
    });
    return out;
  }
  /* Sau applyAll, dữ liệu dẫn xuất (workflow/dataset) đã ghi đè
     một số khóa snapshot: baseline = trạng thái vừa nạp xong,
     version giữ của máy chủ — thao tác kế tiếp chỉ patch phần
     người dùng thật sự đổi từ mốc này. */
  function refreshPatchBaseline(){
    if(!patchMeta.ready)return;
    SHARED_KEYS.forEach(function(k){
      if(state[k]===undefined)return;
      var m=patchMeta.shared[k];
      patchMeta.shared[k]={json:JSON.stringify(clean(state[k],0,k)),
        version:m?Number(m.version||0):0};
    });
    SNAP_KEYS.filter(function(k){
      return SHARED_KEYS.indexOf(k)<0;}).forEach(function(k){
      if(state[k]!==undefined)
        patchMeta.privateLoad[k]=JSON.stringify(clean(state[k],0,k));
    });
    Object.keys(patchMeta.private).forEach(function(sc){
      Object.keys(patchMeta.private[sc]).forEach(function(k){
        if(state[k]!==undefined)
          patchMeta.private[sc][k].json=
            JSON.stringify(clean(state[k],0,k));
      });
    });
  }
  var MAP_PATCH_KEYS={calModes:1,wsCalModes:1,calRegistered:1,
    wsCalRegistered:1,shiftTimes:1,saleShiftCodes:1,workForms:1,
    scheduleWeek:1,codPaid:1};

  /* v2.201226.36: xung đột version (điển hình ktRoster lưu riêng
     theo màn, đổi màn là baseVersion cũ) tự hợp nhất 3 chiều
     base/local/server rồi gửi lại — không hoàn về bản máy chủ
     làm mất sửa của người dùng, không ghi đè sửa mới của người
     khác. Trường cả hai cùng sửa: giữ sửa vừa bấm; trường chỉ
     một phía sửa: giữ phía đó; thêm mới hai phía: gộp đủ; xóa
     một phía mà phía kia đã sửa dòng đó: giữ dòng đã sửa. */
  function vtSameJson(a,b){
    return JSON.stringify(a===undefined?null:a)
      ===JSON.stringify(b===undefined?null:b);}
  function vtItemId(x){
    if(!x||typeof x!=="object")return "v:"+JSON.stringify(x);
    var id=x.sourceId||x.legacyId||x.id;
    if(id)return "id:"+id;
    if(x.name)return "n:"+x.name+"|"+(x.dept||"")+"|"+(x.role||"");
    if(x.title)return "t:"+x.title;
    if(x.code)return "c:"+x.code;
    if(x.ship)return "s:"+x.ship;
    if(x.day)return "d:"+x.day;
    return "j:"+JSON.stringify(x);}
  function vtMerge3(base,local,server){
    if(vtSameJson(local,base))return server;
    if(vtSameJson(server,base)||vtSameJson(local,server))return local;
    if(Array.isArray(local)&&Array.isArray(server)){
      var bArr=Array.isArray(base)?base:[];
      var bMap={},lMap={},sMap={};
      bArr.forEach(function(x){bMap[vtItemId(x)]=x;});
      local.forEach(function(x){lMap[vtItemId(x)]=x;});
      server.forEach(function(x){sMap[vtItemId(x)]=x;});
      var out=[],seen={};
      local.concat(server).forEach(function(x){
        var id=vtItemId(x); if(seen[id])return; seen[id]=1;
        var inB=id in bMap,inL=id in lMap,inS=id in sMap;
        if(inB&&!inL){ /* local xóa: server chưa sửa thì xóa thật */
          if(!vtSameJson(sMap[id],bMap[id]))out.push(sMap[id]);
          return;}
        if(inB&&!inS){ /* server xóa: local chưa sửa thì theo server */
          if(!vtSameJson(lMap[id],bMap[id]))out.push(lMap[id]);
          return;}
        if(inL&&inS)out.push(vtMerge3(bMap[id],lMap[id],sMap[id]));
        else out.push(inL?lMap[id]:sMap[id]);
      });
      return out;
    }
    if(local&&server&&typeof local==="object"&&typeof server==="object"
        &&!Array.isArray(local)&&!Array.isArray(server)){
      var bObj=base&&typeof base==="object"&&!Array.isArray(base)?base:{};
      var out2={},keys={};
      [bObj,local,server].forEach(function(o){
        Object.keys(o).forEach(function(k){keys[k]=1;});});
      Object.keys(keys).forEach(function(k){
        var inB=k in bObj,inL=k in local,inS=k in server;
        if(inB&&!inL){
          if(inS&&!vtSameJson(server[k],bObj[k]))out2[k]=server[k];
          return;}
        if(inB&&!inS){
          if(inL&&!vtSameJson(local[k],bObj[k]))out2[k]=local[k];
          return;}
        if(inL&&inS)out2[k]=vtMerge3(bObj[k],local[k],server[k]);
        else if(inL)out2[k]=local[k];
        else if(inS)out2[k]=server[k];
      });
      return out2;
    }
    return local; /* cả hai sửa cùng giá trị đơn: giữ sửa vừa bấm */
  }
  window.__vtMerge3=vtMerge3;
  function vtPlainSaveError(msg){
    var m=String(msg||"");
    if(/Đăng kí lịch đang khóa/.test(m))return m;
    if(/Chỉ sửa|Chỉ Admin|thuộc bộ phận khác|không ghi được/.test(m))
      return "Chưa lưu được phần này, đã báo Admin.";
    return "Chưa lưu được, đã báo Admin.";
  }
  var persistSending=false,persistPending=null;
  var persistWaiters=[];
  function persist(kind,label,fields,immediate,attempt){
    if(applying||!document.body.classList.contains("authed"))
      return Promise.resolve(false);
    var promise=new Promise(function(resolve,reject){
      persistWaiters.push({resolve:resolve,reject:reject});
    });
    window.__vtLastPersistPromise=promise;
    clearTimeout(saveTimer);
    saveTimer=setTimeout(function sendPersist(){
      var waiters=persistWaiters;persistWaiters=[];
      var done=function(ok,err){
        waiters.forEach(function(w){
          if(err)w.reject(err);else w.resolve(ok);});
      };
      if(persistSending){
        persistPending={kind:kind,label:label,fields:fields,
          waiters:waiters};
        return;
      }
      if(!patchMeta.ready){
        /* Chưa nạp workflow/baseline: chờ nạp xong rồi mới diff,
           không gửi snapshot demo ghi đè máy chủ. */
        var tries=0;
        var waitMeta=function(){
          if(patchMeta.ready||++tries>40){
            persistWaiters=waiters.concat(persistWaiters);
            persist(kind,label,fields,true,attempt);
            return;
          }
          setTimeout(waitMeta,250);
        };
        waitMeta();return;
      }
      var screen=state.screen;
      var patch={shared:{},sharedCells:{},private:{}};
      var baseVersions={shared:{},private:{}};
      var sentShared={},sentPrivate={},baseSharedVal={},basePrivateVal={};
      var tooBig="";
      SHARED_KEYS.forEach(function(k){
        if(state[k]===undefined||!sharedCanWriteClient(k))return;
        var val=clean(state[k],0,k);
        var json=JSON.stringify(val);
        var meta=patchMeta.shared[k]||{json:undefined,version:0};
        if(json===meta.json)return;
        if(cleanTruncated(state[k],0,k)){tooBig=k;return;}
        baseVersions.shared[k]=Number(meta.version||0);
        sentShared[k]=val;
        try{baseSharedVal[k]=meta.json===undefined?undefined
          :JSON.parse(meta.json);}catch(e){baseSharedVal[k]=undefined;}
        if(MAP_PATCH_KEYS[k]&&val&&typeof val==="object"
            &&!Array.isArray(val)){
          var baseMap={};
          try{baseMap=JSON.parse(meta.json||"{}")||{};}catch(e){}
          var set={},del=[];
          Object.keys(val).forEach(function(cell){
            if(JSON.stringify(val[cell])!==JSON.stringify(baseMap[cell]))
              set[cell]=val[cell];});
          Object.keys(baseMap).forEach(function(cell){
            if(!(cell in val))del.push(cell);});
          if(Object.keys(set).length||del.length)
            patch.sharedCells[k]={set:set,del:del};
          else delete baseVersions.shared[k];
        }else{
          patch.shared[k]=val; /* rỗng []/{} vẫn gửi: xóa thắng */
        }
      });
      var privMeta=patchMeta.private[screen]||{};
      SNAP_KEYS.filter(function(k){
        return SHARED_KEYS.indexOf(k)<0;}).forEach(function(k){
        if(state[k]===undefined)return;
        if(["settings","departments","navLabels"].indexOf(k)>=0
            &&!sharedCanWriteClient("activityLog"))return;
        var val=clean(state[k],0,k);
        var json=JSON.stringify(val);
        var meta=privMeta[k];
        var baseJson=meta?meta.json:patchMeta.privateLoad[k];
        if(json===baseJson)return;
        if(cleanTruncated(state[k],0,k)){tooBig=k;return;}
        patch.private[k]=val;
        sentPrivate[k]=val;
        try{basePrivateVal[k]=baseJson===undefined?undefined
          :JSON.parse(baseJson);}catch(e){basePrivateVal[k]=undefined;}
        baseVersions.private[k]=meta?Number(meta.version||0):0;
      });
      if(tooBig){
        var e1=new Error("Chưa lưu được, đã báo Admin.");
        if(typeof toast==="function")toast("err",e1.message);
        done(false,e1);return;
      }
      if(!Object.keys(patch.shared).length
          &&!Object.keys(patch.sharedCells).length
          &&!Object.keys(patch.private).length){
        done(true);return;
      }
      var body={action:"record-upsert",collection:"shared-state",slim:1,
        patchVersion:2,patch:patch,baseVersions:baseVersions,
        screen:screen,kind:String(kind||"").slice(0,80),
        label:String(label||kind||"Lưu dữ liệu").slice(0,200),
        fields:clean(fields||{},0)};
      if(JSON.stringify(body).length>170000){
        var e2=new Error("Chưa lưu được, đã báo Admin.");
        if(typeof toast==="function")toast("err",e2.message);
        done(false,e2);return;
      }
      persistSending=true;
      var applyResult=function(j){
        var rejected=(j&&j.rejectedKeys)||[];
        (j&&j.acceptedKeys||[]).forEach(function(k){
          patchMeta.shared[k]={
            json:JSON.stringify(sentShared[k]===undefined
              ?null:sentShared[k]),
            version:Number((j.sharedVersions||{})[k]||0)};});
        (j&&j.acceptedPrivate||[]).forEach(function(k){
          patchMeta.private[screen]=patchMeta.private[screen]||{};
          patchMeta.private[screen][k]={
            json:JSON.stringify(sentPrivate[k]===undefined
              ?null:sentPrivate[k]),
            version:Number((j.privateVersions||{})[k]||0)};
          patchMeta.privateLoad[k]=patchMeta.private[screen][k].json;});
        var retryMerged=false;
        rejected.forEach(function(r){
          var stale=/bản mới hơn/.test(String(r.reason||""))
            ||(r.cells&&Object.keys(r.cells).length
              &&Object.keys(r.cells).every(function(c){
                return /bản mới hơn/.test(String(r.cells[c].reason||""));}));
          if(stale){
            var baseVal=r.scope==="shared"?baseSharedVal[r.key]
              :basePrivateVal[r.key];
            var localVal=clean(state[r.key],0,r.key);
            var merged=vtMerge3(baseVal,localVal,r.current);
            state[r.key]=merged;
            if(r.scope==="shared"){
              patchMeta.shared[r.key]={
                json:JSON.stringify(r.current===undefined?null:r.current),
                version:Number(r.version||0)};
            }else{
              patchMeta.private[screen]=patchMeta.private[screen]||{};
              patchMeta.private[screen][r.key]={
                json:JSON.stringify(r.current===undefined?null:r.current),
                version:Number(r.version||0)};
              patchMeta.privateLoad[r.key]=
                patchMeta.private[screen][r.key].json;
            }
            if(!vtSameJson(merged,r.current))retryMerged=true;
            r.__merged=true;
            return;
          }
          if(r.scope==="shared"){
            if(r.cells&&state[r.key]&&typeof state[r.key]==="object"){
              Object.keys(r.cells).forEach(function(cell){
                if(r.cells[cell].current==null)delete state[r.key][cell];
                else state[r.key][cell]=r.cells[cell].current;});
              patchMeta.shared[r.key]={
                json:JSON.stringify(clean(state[r.key],0,r.key)),
                version:Number(r.version||0)};
            }else{
              state[r.key]=r.current;
              patchMeta.shared[r.key]={
                json:JSON.stringify(r.current===undefined
                  ?null:r.current),
                version:Number(r.version||0)};
            }
          }else{
            state[r.key]=r.current;
            patchMeta.private[screen]=patchMeta.private[screen]||{};
            patchMeta.private[screen][r.key]={
              json:JSON.stringify(r.current===undefined
                ?null:r.current),
              version:Number(r.version||0)};
            patchMeta.privateLoad[r.key]=
              patchMeta.private[screen][r.key].json;
          }
        });
        /* v2.221226.10: bỏ công tắc đăng kí lịch, luôn mở —
           scheduleBlocked từ máy chủ cũ không khóa client nữa. */
        state.schedOpen=true;
        if(rejected.length){
          if(typeof renderPreservingScroll==="function")
            renderPreservingScroll();
          else if(typeof renderScreen==="function")
            renderScreen({preserve:true});
          if(window.vitotPaintScheduleControls)
            window.vitotPaintScheduleControls(true);
        }
        rejected.__retryMerged=retryMerged;
        return rejected;
      };
      window.vitotApiFetch("/api/workflow",body).then(function(j){
        var rejected=applyResult(j);
        var hard=rejected.filter(function(r){return !r.__merged;});
        if(rejected.__retryMerged&&(attempt||0)<3){
          /* Đã hợp nhất: gửi lại ngay với version mới, không báo
             lỗi xung đột cho người dùng. */
          persistWaiters=waiters.concat(persistWaiters);
          setTimeout(function(){
            persist(kind,label,fields,true,(attempt||0)+1);},30);
          return;
        }
        if(hard.length){
          var rejected2=hard;
          var e=new Error(vtPlainSaveError(rejected2[0].reason));
          if(typeof toast==="function")toast("err",e.message);
          done(false,e);
        }else done(true);
      }).catch(function(e){
        if(e&&e.body)applyResult(e.body);
        if(typeof toast==="function")
          toast("err",vtPlainSaveError(e&&e.message||e));
        done(false,e);
      }).then(function(){
        persistSending=false;
        if(persistPending){
          var p=persistPending;persistPending=null;
          persistWaiters=p.waiters.concat(persistWaiters);
          persist(p.kind,p.label,p.fields,true);
        }
      });
    },immediate?0:250);
    return promise;
  }
  /* v98: lớp đăng kí lịch gọi lưu ngay, không chờ debounce —
     tải lại ngay sau khi bấm cũng không mất lịch. */
  window.vitotPersistSnapshot=persist;
  /* Đồng bộ chuỗi liên bộ phận vào workflow máy chủ (ngoài snapshot
     dùng chung): Sale tạo phiếu cân -> Kho cân -> Sale thấy kg;
     chấm công -> HCNS; Vận đơn gán ship -> Ship; Thu ngân nhận COD. */
  function syncWorkflow(kind,arg,label,fields){
    if(applying||!document.body.classList.contains("authed"))
      return Promise.resolve(false);
    var body=null;
    try{
      /* v95 dọn trùng: settings-save đi duy nhất qua 0416
         (ghi bền + đọc lại khớp); nhánh bao-mat cũ ở đây đã
         không còn đường gọi và từng ghi trùng 3 khóa. */
      if(false){
      }else if(kind==="common-att-in"||kind==="check-in"){
        body={action:"attendance",type:"in"};
      }else if(kind==="common-att-out"||kind==="check-out"
          ||/^Ra ca$/.test(String(label||""))){
        body={action:"attendance",type:"out"};
      }else if(/Xác nhận COD|Xác nhận đã nhận COD/.test(String(label||""))){
        var shipName=String(label||"").split("·")[1];
        shipName=shipName?shipName.trim():"";
        var ord=(state.orders||[]).filter(function(o){
          return o.stage==="done"&&(!shipName||o.ship===shipName);})[0];
        if(ord)body={action:"order-transition",id:ord.code,to:"ĐÃ THU TIỀN"};
      }else if(/^(Thêm|Sửa) nhân sự(\s*·.*)?$/.test(String(label||""))
          ||/^form:(Thêm|Sửa) nhân sự(\s*·.*)?$/.test(kind)){
        /* v43+v47: form sửa có tiêu đề "Sửa nhân sự · <tên>".
           Phải gửi staff-upsert thật kèm mã nguồn + bộ phận/vai trò
           cũ; nếu không, bảng chỉ đổi tạm rồi tải lại bị nguồn
           backend/Neon ghi đè về bộ phận/vai trò cũ. */
        var f=fields||{};
        var src=state.__staffEditSource||{};
        var isEdit=/Sửa nhân sự/.test(String(label||kind||""));
        /* v64: tên/vai trò để trống khi sửa = giữ nguyên cũ,
           vẫn gửi staff-upsert để các trường khác lưu được. */
        var currentPerson=(state.ktRoster||[]).filter(function(x){
          return x.name===(f.name||f.__origName); })[0]||{};
        if(f.name||f.__origName)body={action:"staff-upsert",
          employeeCode:f.employeeCode||"",
          name:f.name||f.__origName,
          id:isEdit?(src.sourceId||""):"",
          sourceId:isEdit?(src.sourceId||""):"",
          origName:f.__origName||(isEdit?src.origName||"":""),
          origDept:isEdit?(src.origDept||f.__origDept||""):"",
          origRole:isEdit?(src.origRole||f.__origRole||""):"",
          dept:f.dept||"",role:f.role||"",
          phone:f.phone||"",dob:f.dob||"",address:f.address||"",
          gmail:f.gmail||"",joined:f.joined||"",
          employmentStatus:f.employmentStatus||"",
          workForm:f.workForm||"",workTime:f.workTime||"",
          contractType:f.contractType||currentPerson.contractType||"",
          contractEnd:f.contractEnd||currentPerson.contractEnd||"",
          doc:currentPerson.doc||f.doc||"",
          docDue:f.docDue||currentPerson.docDue||"",
          base:f.base||f.baseSalary||"",
          baseSalary:f.baseSalary||f.base||""};
      }
      /* Kết quả Ship + gán Vận đơn đã chạy đường thật POS/Neon
         (0415/0426) — nhánh workflow order-transition/order-assign
         cũ đã gỡ để không ghi hai sổ lệch nhau. */
    }catch(e){body=null;}
    if(!body)return Promise.resolve(false);
    var syncPromise=window.vitotApiFetch("/api/workflow",body).then(function(j){
      if(j&&j.records&&j.orders)workflow=j;
      if(body.action==="staff-upsert"&&typeof toast==="function")
        toast("ok","Đã lưu nhân sự vào database"
          +(j&&j.neon?" Neon Nhân viên":"")
          +((j&&j.record&&j.record.pinAutoIssued)
            ?" · Mã đăng nhập đã tự cấp, bấm PIN để xem/Copy":""));
      if(body.action==="staff-upsert"){
        var rec=j&&j.record;
        if(rec){
          var sid=rec.sourceId||rec.legacyId||rec.id||body.sourceId||"";
          var person=(state.ktRoster||[]).filter(function(x){
            return sid&&(x.sourceId===sid||x.legacyId===sid||x.id===sid);
          })[0]||(state.ktRoster||[]).filter(function(x){
            return x.name===(body.origName||body.name); })[0];
          if(person){
            person.id=sid||person.id;person.sourceId=sid;
            person.legacyId=sid;person.name=rec.name||body.name;
            person.dept=deptKey(rec.dept||body.dept);
            person.role=rec.role||body.role;
            person.employeeCode=rec.employeeCode
              ||body.employeeCode||person.employeeCode||"";
            if(state.ktOpen)state.ktOpen["nhan-su"]=person.dept+"|"+person.name;
          }
          state.staffList=(state.staffList||[]).filter(function(x){
            return x.name!==(body.origName||body.name); });
          state.staffList.push({name:rec.name||body.name,
            role:rec.role||body.role,dept:deptKey(rec.dept||body.dept)});
          renderNav();renderScreen({preserve:true});
          var me=window.VITOT_AUTH_USER||{};
          if(me.name===(body.origName||body.name)
              &&deptKey(rec.dept||body.dept)!==state.dept){
            /* Tự đổi bộ phận: tải lại trang chủ để menu/quyền/route
               lấy đúng bộ phận mới từ phiên, không giữ menu cũ. */
            setTimeout(function(){location.replace("/");},350);
            return;
          }
          if(me.name===(body.origName||body.name)&&DEPTS[state.dept]){
            DEPTS[state.dept].role=rec.role||body.role;
            me.role=rec.role||body.role;renderNav();
          }
        }
        window.vitotReloadData("people");
      }
      return true;
    }).catch(function(e){
      if(body.action==="staff-upsert"&&typeof toast==="function")
        toast("err","Chưa lưu được nhân sự vào database: "
          +(e.message||e));
      throw e;
    });
    window.__vtLastSyncPromise=syncPromise;
    return syncPromise;
  }
  var UI_KINDS={go:1,"ws-cal-nav":1,"ws-week-step":1,"kpi-period-step":1,
    "rev3-step":1,"rev3-mode":1,"report-date-step":1,"report-date-today":1,
    "partner-date-today":1,"partner-date-open":1,"att-date":1,
    "hr-contract-filter":1,"kt-week-dept":1,"ws-dept":1,"pay-dept":1,
    "data-period":1,"lk-toggle":1,"ops-toggle":1,"kpi-cal-year":1,
    "scroll-work":1,"ship-refresh":1,"ship-items":1};
  var ADD_FORMS={
    "mkt-campaign-new":{title:"Thêm chiến dịch",key:"mktCampaigns",
      fields:[["name","Tên chiến dịch","text"],["channel","Kênh","text"],
        ["spend","Đã chi (đ)","number"],["lead","Lead","number"],
        ["orders","Đơn chốt","number"],["rev","Doanh thu (đ)","number"]],
      make:function(v){return {id:"mc-"+Date.now(),name:v.name,channel:v.channel||"MKT Ads",
        spend:num(v.spend),lead:num(v.lead),orders:num(v.orders),rev:num(v.rev),
        st:"Đang chạy",tone:"green",cat:"chay"};}},
    "mkt-lead-new":{title:"Thêm lead bàn giao",key:"mktLeads",
      fields:[["sale","Sale nhận lead","text"],["lead","Số lead","number"],
        ["contacted","Đã liên hệ","number"],["orders","Đơn chốt","number"],
        ["rev","Doanh thu (đ)","number"]],
      make:function(v){return {id:"ml-"+Date.now(),sale:v.sale,lead:num(v.lead),
        contacted:num(v.contacted),orders:num(v.orders),rev:num(v.rev)};}},
    "sp-order-new":{title:"Thêm đơn Shopee",key:"spOrders",
      fields:[["code","Mã đơn sàn","text"],["prod","Sản phẩm","text"],
        ["value","Giá trị đơn (đ)","number"],["partner","Đối tác sàn","text"],
        ["due","Hạn đóng / giao","text"]],
      make:function(v){return {id:"sp-"+Date.now(),code:v.code,prod:v.prod,
        value:num(v.value),partner:v.partner||"Đối tác sàn",due:v.due||"Đóng trong hôm nay",
        st:"Chờ Kho đóng",tone:"amber",cat:"cho-dong"};}},
    "sp-return-new":{title:"Ghi hoàn / hủy đơn sàn",key:"spReturns",
      fields:[["code","Mã đơn sàn","text"],["prod","Sản phẩm","text"],
        ["value","Giá trị đơn (đ)","number"],["reason","Lý do hoàn / hủy","text"],
        ["goods","Hàng hoàn","text"]],
      make:function(v){return {id:"hh-"+Date.now(),code:v.code,prod:v.prod,
        value:num(v.value),reason:v.reason,goods:v.goods||"Chưa về Kho",
        st:"Chờ xử lí",tone:"amber",cat:"cho"};}},
    "kt-ship-pay-new":{title:"Thêm phí ship nhà",key:"ktShipPay",
      fields:[["ship","Ship nhà","text"],["orders","Số đơn đã giao","number"],
        ["fee","Phí ship cần trả (đ)","number"]],
      make:function(v){return {id:"pay-"+Date.now(),ship:v.ship,orders:num(v.orders),
        fee:num(v.fee),paid:0,payDay:dmy(todayIso()),
        st:"Chờ trả ngày hôm sau",tone:"amber"};}},
    "tn-cod-new":{title:"Thêm COD ship nộp",key:"ktCod",
      fields:[["ship","Ship nhà","text"],["orders","Số đơn đã giao","number"],
        ["must","COD cần nộp (đ)","number"],["paid","Đã nộp (đ)","number"]],
      make:function(v){var must=num(v.must),paid=Math.min(must,num(v.paid));
        return {id:"cod-"+Date.now(),ship:v.ship,orders:num(v.orders),must:must,
          paid:paid,st:paid>=must?"Đã nộp đủ":"Còn thiếu",
          tone:paid>=must?"green":"amber",
          detail:[["COD cần nộp",must.toLocaleString("vi-VN")+"đ"],
            ["Đã nộp",paid.toLocaleString("vi-VN")+"đ"],
            ["Hạn bổ sung","Trước 22:00 hôm nay"]]};}}
  };
  function openAddForm(kind){
    var cfg=ADD_FORMS[kind]; if(!cfg)return false;
    var body=cfg.fields.map(function(f){
      return typeof fieldHTML==="function"?fieldHTML(f)
        :'<div class="field" data-field="'+f[0]+'"><label>'+f[1]
          +'</label><input id="f_'+f[0]+'" type="'+f[2]+'"></div>';
    }).join("");
    openModal(cfg.title,"Lưu vào dữ liệu dùng chung của bộ phận",body,"Lưu",function(){
      var v={},bad=false;
      cfg.fields.forEach(function(f){
        var el=document.getElementById("f_"+f[0]);
        v[f[0]]=el?String(el.value||"").trim():"";
        if(!v[f[0]]&&f[2]==="text")bad=true;
      });
      if(bad){if(typeof toast==="function")toast("err","Nhập đủ thông tin bắt buộc");return;}
      state[cfg.key]=[cfg.make(v)].concat(state[cfg.key]||[]);
      closeModal(); renderScreen({preserve:true});
      if(typeof toast==="function")toast("ok","Đã lưu "+cfg.title.toLowerCase());
    });
    return true;
  }

  function openRealPinView(arg){
    var parts=String(arg||"").split("|");
    var person=(state.ktRoster||[]).filter(function(x){
      return x.dept===parts[0]&&x.name===parts.slice(1).join("|");})[0]
      ||(state.ktRoster||[]).filter(function(x){return String(x.id||"")===String(arg||"");})[0];
    if(!person){toast("err","Chưa tìm thấy nhân viên");return;}
    if(!(window.VITOT_AUTH_USER&&window.VITOT_AUTH_USER.admin)&&state.dept!=="admin"){
      toast("err","Chỉ Admin mới xem PIN nhân viên");return;}
    var val="",shown=false,timer=null,busy=false;
    openModal("PIN của "+person.name,deptLabel(person.dept)+" · "+person.role+" · PIN tự ẩn sau 10 giây khi hiện",
      '<div class="pin-big" id="pinBig" aria-label="PIN đang che">••••••</div>'
      +'<div class="pin-row">'
      +'<button type="button" class="btn tinted sm" id="pinEye">'+ic("eye","sm")+'<span class="btn-label">Hiện PIN</span></button>'
      +'<button type="button" class="btn gray sm" id="pinCopy">'+ic("copy","sm")+'<span class="btn-label">Copy</span></button>'
      +'<button type="button" class="btn danger-tinted sm" id="pinReset">'+ic("refresh","sm")+'<span class="btn-label">Reset</span></button>'
      +'</div><p class="report-note" id="pinNote">Bấm mắt để xem ngay, không nhập lại PIN Admin. Lượt xem được ghi nhật ký, không ghi giá trị PIN. Reset cấp PIN tạm dùng một lần, hết hạn 30 phút; PIN cũ và mọi phiên mất hiệu lực.</p>',"",null);
    function setShown(v){
      shown=v; var el=$("pinBig"),btn=$("pinEye");
      if(el){el.textContent=v?val:"••••••";el.setAttribute("aria-label",v?"PIN đang hiện":"PIN đang che");}
      if(btn)btn.querySelector(".btn-label").textContent=v?"Che PIN":"Hiện PIN";
      if(timer){clearTimeout(timer);timer=null;}
      if(v)timer=setTimeout(function(){val="";setShown(false);},10000);
    }
    function reveal(){
      if(val)return Promise.resolve(val);
      if(busy)return Promise.reject(new Error("Đang lấy PIN"));
      busy=true;
      var sourceId=/^staff-[a-z0-9-]+$/i.test(String(person.sourceId||person.legacyId||person.id||""))
        ?String(person.sourceId||person.legacyId||person.id):"";
      return fetch("/api/legacy/staff/pin/reveal",{method:"POST",credentials:"same-origin",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:sourceId,name:person.name,dept:person.dept,role:person.role})})
        .then(function(r){return r.json().catch(function(){return{};}).then(function(j){
          if(r.status===401&&typeof window.vitotSessionExpired==="function")
            window.vitotSessionExpired(j.error);
          if(!r.ok||!j.pin)throw new Error(j.error||"Chưa xem được PIN");
          val=String(j.pin);return val;});})
        .finally(function(){busy=false;});
    }
    $("pinEye").addEventListener("click",function(){
      if(shown){val="";setShown(false);return;}
      reveal().then(function(){setShown(true);})
        .catch(function(e){var n=$("pinNote");if(n)n.textContent=e.message;toast("err",e.message);});
    });
    $("pinReset").addEventListener("click",function(){
      if(busy)return;
      var sourceId=/^staff-[a-z0-9-]+$/i.test(String(person.sourceId||person.legacyId||person.id||""))
        ?String(person.sourceId||person.legacyId||person.id):"";
      if(!sourceId){toast("err","Chưa xác định đúng nhân viên để Reset PIN");return;}
      openModal("Reset PIN · "+person.name,
        deptLabel(person.dept)+" · "+person.role,
        '<p class="report-note">Reset sẽ cấp <b>PIN tạm dùng một lần, hết hạn 30 phút</b>. '
        +'PIN cũ và mọi phiên đăng nhập của nhân viên mất hiệu lực ngay; đăng nhập bằng PIN tạm xong phải đặt PIN mới.</p>',
        "Reset PIN",function(){
          if(busy)return;busy=true;
          fetch("/api/legacy/staff/reset-pin",{method:"POST",credentials:"same-origin",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({id:sourceId})})
          .then(function(r){return r.json().catch(function(){return{};}).then(function(j){
            if(r.status===401&&typeof window.vitotSessionExpired==="function")
              window.vitotSessionExpired(j.error);
            if(!r.ok||!j.pin)throw new Error(j.error||"Chưa Reset được PIN");
            val=String(j.pin);shown=false;
            openModal("PIN tạm của "+person.name,
              "Dùng một lần, hết hạn 30 phút · không gửi PIN qua Facebook",
              '<div class="pin-big" id="pinBig">••••••</div>'
              +'<div class="pin-row">'
              +'<button type="button" class="btn tinted sm" id="pinEye">'+ic("eye","sm")+'<span class="btn-label">Hiện PIN</span></button>'
              +'<button type="button" class="btn gray sm" id="pinCopy">'+ic("copy","sm")+'<span class="btn-label">Copy</span></button>'
              +'</div><p class="report-note">PIN cũ và mọi phiên đã mất hiệu lực. PIN tự ẩn sau 10 giây khi hiện.</p>',"",null);
            $("pinEye").addEventListener("click",function(){
              if(shown){val="";setShown(false);return;}
              setShown(true);
            });
            $("pinCopy").addEventListener("click",function(){
              if(!val){toast("err","PIN đã tự ẩn, Reset lại nếu cần cấp mới");return;}
              if(!navigator.clipboard||!navigator.clipboard.writeText){toast("err","Chưa sao chép được trên máy này");return;}
              navigator.clipboard.writeText(val).then(function(){
                toast("ok","Đã sao chép PIN tạm của "+person.name);
              }).catch(function(){toast("err","Chưa sao chép được PIN");});
            });
            toast("ok","Đã Reset PIN cho "+person.name+" · PIN tạm hết hạn 30 phút");
          });})
          .catch(function(e){toast("err",e.message||"Chưa Reset được PIN");})
          .finally(function(){busy=false;});
        });
    });
    $("pinCopy").addEventListener("click",function(){
      reveal().then(function(v){
        if(!navigator.clipboard||!navigator.clipboard.writeText)throw new Error("Chưa sao chép được trên máy này");
        return navigator.clipboard.writeText(v);
      }).then(function(){toast("ok","Đã sao chép PIN của "+person.name);})
      .catch(function(e){toast("err",e.message);});
    });
  }
  function openStaffDelete(arg){
    var target={};
    try{target=JSON.parse(decodeURIComponent(String(arg||"")));}catch(e){}
    var sid=/^staff-[a-z0-9-]+$/i.test(String(target.sourceId||target.id||""))
      ?String(target.sourceId||target.id):"";
    var person=(state.ktRoster||[]).filter(function(x){
      return sid&&String(x.sourceId||x.legacyId||x.id||"")===sid;})[0]
      ||(state.ktRoster||[]).filter(function(x){
        return x.name===target.name&&x.dept===target.dept
          &&(!target.role||x.role===target.role)
          &&(!target.phone||String(x.phone||"")===String(target.phone));})[0];
    if(!person){toast("err","Chưa tìm thấy đúng dòng nhân sự để xóa");return;}
    var me=window.VITOT_AUTH_USER||{};
    if(!(state.dept==="hcns"||state.dept==="admin"||me.admin)){
      toast("err","Chỉ HCNS/Admin mới xóa nhân sự được");return;
    }
    var dup=(state.ktRoster||[]).filter(function(x){
      return x.name===person.name&&x.dept===person.dept;}).length;
    var busy=false;
    openModal("Chuyển Đã nghỉ · "+person.name,
      deptLabel(person.dept)+" · "+person.role+" · "+(person.employmentStatus||person.status||"Đang làm"),
      '<p class="report-note">Xác nhận xóa <b>'+esc(person.name)+'</b> thuộc bộ phận <b>'
      +esc(deptLabel(person.dept))+'</b> sang trạng thái <b>Đã nghỉ</b>. '
      +'Hồ sơ nghiệp vụ, lịch sử công, lương và nhật ký vẫn được giữ để Admin/HCNS tra cứu; '
      +'chỉ xóa tài khoản đăng nhập gồm PIN, phiên đăng nhập, thiết bị và PIN tạm. '
      +'Nhân viên Đã nghỉ không đăng nhập được và không hiện trong lịch/chấm công hiện hành.</p>'
      +(dup>1?'<p class="report-note">Đang có '+dup+' dòng trùng tên + bộ phận. '
        +'Chỉ đúng dòng đang bấm mới bị xóa, các dòng còn lại giữ nguyên.</p>':"")
      +'<div class="field" data-field="deleteReason"><label>Lý do nghỉ</label>'
      +'<textarea id="staffDeleteReason" rows="3" placeholder="Ví dụ: Dòng trùng Phạm Nhật, giữ dòng còn lại"></textarea></div>'
      +'<p class="report-note" id="staffDeleteNote">Thao tác được ghi nhật ký người xóa, thời gian và lý do.</p>'
      +'<div class="pin-row"><button type="button" class="btn gray sm" id="staffDeleteCancel">'
      +'<span class="btn-label">Hủy</span></button>'
      +'<button type="button" class="btn danger sm" id="staffDeleteConfirm">'
      +ic("trash","sm")+'<span class="btn-label">Chuyển Đã nghỉ</span></button></div>',"",null);
    $("staffDeleteCancel").addEventListener("click",function(){closeModal();});
    $("staffDeleteConfirm").addEventListener("click",function(){
      if(busy)return; busy=true;
      var btn=$("staffDeleteConfirm"),note=$("staffDeleteNote");
      btn.disabled=true; btn.querySelector(".btn-label").textContent="Đang chuyển…";
      var reason=String(($("staffDeleteReason")||{}).value||"").trim()
        ||(dup>1?"Xóa dòng nhân sự trùng":"Nhân sự không còn sử dụng");
      window.vitotApiFetch("/api/workflow",{action:"staff-delete",confirm:true,
        id:sid||person.id||"",sourceId:sid,legacyId:sid,name:person.name,
        dept:person.dept,role:person.role,phone:person.phone||"",reason:reason})
      .then(function(j){
        closeModal();
        person.status="Đã nghỉ";person.employmentStatus="Đã nghỉ";
        state.staffList=(state.staffList||[]).filter(function(x){
          return !(x.name===person.name&&x.dept===person.dept&&dup<=1);});
        if(dup<=1){
          state.salePeople=(state.salePeople||[]).filter(function(x){return x.name!==person.name;});
          state.onlineUsers=(state.onlineUsers||[]).filter(function(x){return x.name!==person.name;});
          if(state.devices)delete state.devices[person.name];
          if(state.workForms)delete state.workForms[person.name];
          try{var ix=SALE9.indexOf(person.name);if(ix>=0)SALE9.splice(ix,1);}catch(e){}
          try{var ix2=SHIP5.indexOf(person.name);if(ix2>=0)SHIP5.splice(ix2,1);}catch(e){}
          try{var ix3=KHO_STAFF.indexOf(person.name);if(ix3>=0)KHO_STAFF.splice(ix3,1);}catch(e){}
        }
        if(state.ktOpen&&state.ktOpen["nhan-su"]===person.dept+"|"+person.name)
          state.ktOpen["nhan-su"]="";
        if(typeof renderNav==="function")renderNav();
        renderScreen({preserve:true});
        toast("ok","Đã chuyển "+person.name+" · "+deptLabel(person.dept)
          +" sang Đã nghỉ, hồ sơ vẫn giữ");
        window.vitotReloadData("people");
      }).catch(function(e){
        busy=false; btn.disabled=false;
        btn.querySelector(".btn-label").textContent="Chuyển Đã nghỉ";
        if(note)note.textContent="Chưa xóa được: "+(e.message||e);
        toast("err","Chưa xóa được nhân sự: "+(e.message||e));
      });
    });
  }
  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="pin-view"){openRealPinView(arg);return;}
    if(kind==="hr-staff-delete"){openStaffDelete(arg);return;}
    if(ADD_FORMS[kind]){openAddForm(kind);
      persist(kind,label||kind,{});return;}
    if(kind==="kt-cashier-confirm"){
      (state.ktCashier||[]).forEach(function(x){
        if(num(x.sys)===num(x.real)){x.st="Khớp";x.tone="green";}});
      renderScreen({preserve:true});
      if(typeof toast==="function")toast("ok","Đã xác nhận các hạng mục khớp");
      persist(kind,label||kind,{});return;
    }
    var out=origHandleAct(kind,arg,label,el);
    if(!UI_KINDS[kind]&&kind!=="form:pin"&&kind!=="pin-view"&&kind!=="key-pos"){
      persist(kind,label||kind,{arg:String(arg||"").slice(0,200)});
      if(kind!=="common-att-out"&&kind!=="check-out")
        syncWorkflow(kind,arg,label,{});
    }
    return out;
  };
  window.handleAct=handleAct;
  var origOpenModal=openModal;
  openModal=function(title,sub,bodyHTML,okLabel,onOk){
    var origFields={};
    var wrapped=onOk?function(){
      var fields={};
      document.querySelectorAll("#modalBody [data-field]").forEach(function(w){
        var key=w.getAttribute("data-field");
        var input=w.querySelector("input,select,textarea");
        if(input&&!/pin|password/i.test(key))fields[key]=input.value;
      });
      if(origFields.name)fields.__origName=origFields.name;
      if(origFields.dept)fields.__origDept=origFields.dept;
      if(origFields.role)fields.__origRole=origFields.role;
      var out=onOk();
      if(!/PIN|key pos/i.test(String(title||""))){
        persist("form:"+String(title||"").slice(0,60),
          okLabel||title,fields);
        syncWorkflow("form:"+String(title||"").slice(0,60),"",
          title,fields);
      }
      return out;
    }:null;
    var modalOut=origOpenModal(title,sub,bodyHTML,okLabel,wrapped);
    document.querySelectorAll("#modalBody [data-field]").forEach(function(w){
      var key=w.getAttribute("data-field");
      var input=w.querySelector("input,select,textarea");
      if(input&&!/pin|password/i.test(key))origFields[key]=input.value;
    });
    return modalOut;
  };
  window.openModal=openModal;
  document.addEventListener("change",function(e){
    var el=e.target;
    if(!el||!el.closest||!el.closest("#content"))return;
    if(el.matches("[data-list-search],[data-page-size],.fchip,select[data-filter]"))
      return;
    persist("change:"+(el.id||el.name||el.type||"field"),
      "Lưu thay đổi trên màn",{value:String(el.value||"").slice(0,500)});
  });

  /* ---------- Nạp dữ liệu theo bộ phận ---------- */
  /* v44 June chốt bộ phận nào Neon đó, chặn tải lại toàn bộ:
     Sale chỉ db.sale, Kho db.kho, Ship/Vận đơn/Thu ngân
     db.ship, HCNS chỉ hr + db.nhanvien; lịch/chấm công/thông
     báo của chính mình từ Neon Nhân viên. Admin/Giám đốc/
     Quản trị tổng hợp qua đệm/summary — vào màn bộ phận nào
     delta scope đó mới nạp, không nạp cả 4 Neon lúc vào. */
  function keysForDept(){
    var d=state.dept;
    var hrMine=["hr.people","hr.attendance","hr.schedule"]; /* v89: roster tối thiểu đúng bộ phận để lịch tuần hiện đủ nhân viên; máy chủ cắt trường nhạy cảm + bộ phận khác. */
    var own={
      sale:["db.sale"].concat(hrMine),
      kho:["db.kho"].concat(hrMine),
      ship:["db.ship"].concat(hrMine),
      vandon:["db.ship"].concat(hrMine),
      thungan:["db.ship","pos.today"].concat(hrMine),
      /* v106: staff một đường hr.people; db.nhanvien chỉ dự phòng
         khi hr.people rỗng (retry bên dưới tự thêm). */
      hcns:["hr.people","hr.attendance","hr.schedule","hr.leave",
        "hr.contracts","hr.payroll",
        "hr.reminders","hr.errors"],
      admin:["hr.people","hr.attendance","hr.schedule","hr.leave",
        "hr.contracts","hr.payroll","ops.today"],
      giamdoc:["hr.people","hr.attendance","hr.schedule","hr.leave",
        "hr.contracts","hr.payroll","ops.today"],
      quantri:["hr.people","hr.attendance","hr.schedule","ops.today"],
      ketoan:["db.ship","hr.payroll"].concat(hrMine),
      "ketoan-th":["db.ship","hr.payroll"].concat(hrMine),
      mkt:["pos.today","inbox.pages"].concat(hrMine),
      shopee:["pos.shopee","pos.today"].concat(hrMine)
    }[d];
    if(own)return own.slice();
    var reg=(window.VITOT_SCREENS||{})[d]||{};
    return (reg.dataKeys||[]).filter(function(k){
      return k!=="db.tables";}).slice();
  }
  var loadQueued=false,retryTimer=null,loadPromise=null;
  /* v40 dataset retry giãn dần 30s -> 5 phút -> 15 phút (trước
     lặp 30s vô hạn khi một key thiếu/lỗi), tab ẩn/ngoài
     08:00-21:00 hoãn, chỉ kéo lại key còn thiếu. */
  var retryStep=0,retrySel=null;
  function scheduleDatasetRetry(sel){
    retrySel=sel||null;
    if(retryTimer)return;
    var waits=[30000,5*60*1000,15*60*1000];
    var wait=waits[Math.min(retryStep,waits.length-1)];
    retryStep++;
    retryTimer=setTimeout(function(){
      retryTimer=null;
      if(document.hidden
          ||(window.vitotInOperatingWindow
            &&!window.vitotInOperatingWindow())){
        /* Hoãn không gọi API; hiện tab/trong giờ mới kéo. */
        retryStep=Math.max(0,retryStep-1);
        scheduleDatasetRetry(retrySel);
        return;
      }
      var sel2=retrySel;retrySel=null;
      if(sel2)load(true,sel2);
      else load(true);
    },wait);
  }
  document.addEventListener("visibilitychange",function(){
    if(document.hidden||!retryTimer)return;
    /* Hiện tab: nếu đang hoãn vì ẩn thì kéo sớm một lượt. */
    clearTimeout(retryTimer);retryTimer=null;
    if(window.vitotInOperatingWindow
        &&!window.vitotInOperatingWindow()){
      retryStep=Math.max(0,retryStep-1);
      scheduleDatasetRetry(retrySel);return;
    }
    var sel2=retrySel;retrySel=null;
    setTimeout(function(){
      if(sel2)load(true,sel2);else load(true);
    },800);
  });
  function queueLoad(sel,serverForce){
    if(loadQueued&&loadQueued.full){
      loadQueued.serverForce=loadQueued.serverForce||!!serverForce;return;}
    if(!sel){loadQueued={full:true,serverForce:!!serverForce};return;}
    if(!loadQueued)loadQueued={keys:[],workflow:false,settings:false,serverForce:false};
    if(serverForce)loadQueued.serverForce=true;
    (sel.keys||[]).forEach(function(k){
      if(loadQueued.keys.indexOf(k)<0)loadQueued.keys.push(k);});
    loadQueued.workflow=loadQueued.workflow||!!sel.workflow;
    loadQueued.settings=loadQueued.settings||!!sel.settings;
  }
  function flushQueue(){
    if(!loadQueued)return;
    var q=loadQueued;loadQueued=false;
    setTimeout(function(){
      if(q.full)load(true,null,!!q.serverForce);
      else load(true,q,!!q.serverForce);},0);
  }
  /* load(force): full như cũ. load(true,sel): selective — chỉ kéo
     đúng dataset sel.keys (+workflow/settings nếu sel yêu cầu),
     gộp vào datasets đang có, chỉ áp phần vừa kéo. Selective
     không chạm mốc đệm 15 phút của full load. */
  function signalDataReady(ok,initial){
    window.__vtDataReadyAt=Date.now();
    window.__vtDataReadyOk=!!ok;
    try{window.dispatchEvent(new CustomEvent("vitot:data-ready",{
      detail:{ok:!!ok,initial:!!initial,dept:state.dept,
        screen:state.screen}}));}catch(e){}
  }
  function load(force,sel,serverForce){
    if(!document.body.classList.contains("authed"))return Promise.resolve();
    if(sel&&!Object.keys(datasets).length)sel=null; /* chưa full: nạp đủ */
    if(loading){if(force)queueLoad(sel||null,serverForce);
      return loadPromise||Promise.resolve();}
    if(!sel&&loadedByDept[state.dept]
        &&Date.now()-loadedByDept[state.dept]<TTL
        &&Object.keys(datasets).length){
      /* v44: đã có đệm bộ phận này -> chặn tải lại toàn bộ,
         chuyển tab quay lại hiện đệm, delta scope lo phần đổi.
         Force tay (serverForce) mới qua. */
      if(!serverForce){
        fillKpis(); enhanceTables(); signalDataReady(true,true);
        return Promise.resolve();
      }
    }
    if(!sel&&!force&&loadedDept===state.dept&&Date.now()-loadedAt<TTL){
      fillKpis(); enhanceTables(); signalDataReady(true,true);
      return Promise.resolve();
    }
    var keys=sel?(sel.keys||[]):keysForDept();
    if(sel&&!keys.length&&!sel.workflow&&!sel.settings)
      return Promise.resolve();
    var initialLoad=!loadedDept;
    var deptAtStart=state.dept;
    var userAtStart=String((window.VITOT_AUTH_USER||{}).id||"");
    loading=true;
    try{window.dispatchEvent(new CustomEvent("vitot:data-loading",{
      detail:{initial:initialLoad,dept:state.dept,
        screen:state.screen}}));}catch(e){}
    /* v2.201226.43: nguồn nào về trước hiện trước. Trước đây
       Promise.all chờ cả dữ liệu + workflow + cài đặt xong mới
       áp/vẽ, một nguồn chậm giữ cả màn hình trống dù dữ liệu
       chính đã về. Lượt cuối vẫn chốt loadedAt/retry như cũ. */
    function sameIdentity(){
      return deptAtStart===state.dept
        &&userAtStart===String((window.VITOT_AUTH_USER||{}).id||"")
        &&document.body.classList.contains("authed");
    }
    /* v72: dữ liệu chạy nền, màn cũ đứng nguyên; các nguồn về
       gần nhau chỉ vẽ MỘT lượt gộp, dữ liệu giống hệt không
       áp/vẽ lại. Lượt chốt cuối không lặp apply/render của
       nguồn đã hiện trước. */
    function sigOf(v){try{return JSON.stringify(v==null?null:v);}catch(e){return "";}}
    function datasetSig72(d){return d?sigOf([d.rows||null,d.rowsByTable||null,
      d.totalRows||0,d.orders||0,d.missing?1:0]):"";}
    var earlyAppliedKeys={},earlyWorkflowApplied=false;
    var earlyChanged=false,renderTimer72=0,renderDone72=false;
    function scheduleRender72(){
      if(renderTimer72)return;
      renderTimer72=setTimeout(function(){
        renderTimer72=0;renderDone72=true;
        if(!sameIdentity())return;
        if(typeof renderNav==="function")renderNav();
        renderScreen({preserve:true});
      },90);
    }
    var dataPromise=keys.length
      ?window.vitotApiFetch("/api/data?compact=1&keys="+encodeURIComponent(keys.join(","))
        +(function(){var have=keys.filter(function(k){
            return datasets[k]&&datasets[k].sig;})
          .map(function(k){return k+":"+datasets[k].sig;});
          return have.length?"&have="+encodeURIComponent(have.join(",")):"";})()
        +(serverForce?"&force=1":""))
        .catch(function(){return null;})
      :Promise.resolve(null);
    dataPromise.then(function(res){
      if(!sameIdentity()||!res||!res.datasets)return;
      var fresh={},changed={};
      keys.forEach(function(k){
        var d=res.datasets[k];
        if(!d||d.missing)return;
        if(d.rowsByTable&&(!Array.isArray(d.rows)||!d.rows.length))
          d.rows=Object.keys(d.rowsByTable).reduce(function(a,t){
            return a.concat(d.rowsByTable[t]||[]);},[]);
        if(initialLoad||datasetSig72(datasets[k])!==datasetSig72(d))
          changed[k]=1;
        datasets[k]=d; fresh[k]=1;
      });
      if(!Object.keys(fresh).length)return;
      if(Object.keys(changed).length){
        applyAll({keys:changed,workflow:false});
        Object.keys(changed).forEach(function(k){earlyAppliedKeys[k]=1;});
        earlyChanged=true;scheduleRender72();
      }
      signalDataReady(true,initialLoad);
    });
    var workflowPromise=(!sel||sel.workflow)
      ?window.vitotApiFetch("/api/workflow")
        .catch(function(){return null;})
      :Promise.resolve(null);
    workflowPromise.then(function(res){
      if(!sameIdentity()||!res)return;
      var changed=initialLoad||sigOf(workflow)!==sigOf(res);
      workflow=res;
      if(changed){
        applyAll({keys:{},workflow:true});
        earlyWorkflowApplied=true;earlyChanged=true;
        scheduleRender72();
      }
    });
    loadPromise=Promise.all([
      dataPromise,
      workflowPromise,
      /* v50: công tắc thiết bị hiện đúng giá trị server đã giải
         quyết mọi nguồn, không hiện mặc định snapshot. Selective
         chỉ kéo settings khi scope yêu cầu. */
      (sel?!!sel.settings
        :["admin","quantri","giamdoc"].indexOf(state.dept)>=0)
        ?window.vitotApiFetch("/api/settings").catch(function(){return null;})
        :Promise.resolve(null)
    ]).then(function(res){
      /* Phản hồi về muộn sau khi đổi bộ phận/tài khoản không áp
         lên màn mới; nạp lại đúng bộ phận hiện tại. */
      if(deptAtStart!==state.dept
          ||userAtStart!==String((window.VITOT_AUTH_USER||{}).id||"")){
        loading=false; loadedDept=""; loadedAt=0;
        flushQueue();
        if(document.body.classList.contains("authed"))
          setTimeout(function(){load(false);},0);
        return;
      }
      var dataOk=!!(res[0]&&res[0].datasets);
      /* v44: dataset unchanged (sig khớp) giữ bản đệm, tính
         là tươi — không áp/vẽ lại, không retry oan. */
      var unchangedKeys=(res[0]&&res[0].unchanged)||[];
      var nextDatasets=dataOk?res[0].datasets:{};
      Object.keys(nextDatasets).forEach(function(k){var d=nextDatasets[k];
        if(d&&d.rowsByTable&&(!Array.isArray(d.rows)||!d.rows.length))
          d.rows=Object.keys(d.rowsByTable).reduce(function(a,t){
            return a.concat(d.rowsByTable[t]||[]);},[]);});
      /* v2.201226.27: giữ dữ liệu cũ tới khi dữ liệu mới sẵn sàng.
         Gộp từng dataset ở cả full/selective: nguồn lỗi, thiếu
         hoặc missing giữ nguyên bản đang hiện; chỉ dataset máy
         chủ trả thành công mới thay, kể cả khi kết quả thật rỗng.
         Trước đây full load thay toàn bộ datasets chỉ vì một
         nguồn có dữ liệu, làm các màn còn lại về trống/0. */
      /* v2.201226.33: chặn nháy làm mới — dữ liệu trả về giống hệt
         bản đang hiện thì không áp lại, không vẽ lại màn hình.
         Chỉ so phần dữ liệu thật (rows/rowsByTable/totalRows),
         bỏ mốc thời gian sinh payload của máy chủ. */
      function dataSig(v){
        try{return JSON.stringify(v==null?null:v);}catch(e){return "";}
      }
      function datasetSig(d){
        if(!d)return "";
        return dataSig([d.rows||null,d.rowsByTable||null,
          d.totalRows||0,d.orders||0,d.missing?1:0]);
      }
      var dataChanged=false;
      var freshKeys={};
      if(dataOk)keys.forEach(function(k){
        var d=nextDatasets[k];
        if(d&&!d.missing){
          if(datasetSig(datasets[k])!==datasetSig(d))
            dataChanged=true;
          datasets[k]=d;freshKeys[k]=1;
        }
      });
      var workflowOk=!!res[1];
      if(workflowOk){
        if(dataSig(workflow)!==dataSig(res[1]))dataChanged=true;
        workflow=res[1];
      }
      var useful=Object.keys(datasets).some(function(k){var d=datasets[k];
        return d&&!d.missing&&((Array.isArray(d.rows)&&d.rows.length)
          ||Number(d.totalRows)>0||Number(d.orders)>0);})
        ||!!(workflow&&((workflow.orders||[]).length||(workflow.records||[]).length));
      /* v40: Admin/HCNS/Giám đốc mà nhân sự vẫn 0 thì không đệm
         15 phút dù dataset khác có dữ liệu — thử lại sau 30 giây. */
      if(["admin","giamdoc","hcns","quantri"].indexOf(state.dept)>=0
        &&!rows("hr.people").length
        &&!(((datasets["db.nhanvien"]||{}).rowsByTable||{}).staff||[]).length)
        useful=false;
      unchangedKeys.forEach(function(k){freshKeys[k]=1;});
      var partial=!dataOk&&keys.length>0
        ||keys.some(function(k){return !freshKeys[k];})
        ||((!sel||sel.workflow)&&!workflowOk);
      if(!sel||sel.__retry){
        loadedDept=state.dept;
        if(useful&&!partial)loadedByDept[state.dept]=Date.now();
        loadedAt=(useful&&!partial)?Date.now():Date.now()-TTL+30000;
      }
      loading=false;
      if((!sel||sel.__retry)&&(!useful||partial)){
        /* Chỉ kéo key thiếu/lỗi (+workflow nếu lỗi), không kéo
           lại toàn bộ db.* mỗi lượt retry. */
        var missing=keys.filter(function(k){return !freshKeys[k];});
        if(!useful&&missing.indexOf("hr.people")<0
            &&["admin","giamdoc","hcns","quantri"]
              .indexOf(state.dept)>=0)
          missing.push("hr.people","db.nhanvien");
        scheduleDatasetRetry({keys:missing,
          workflow:!workflowOk,__retry:true});
      }else if(!sel||sel.__retry){
        retryStep=0;retrySel=null;
      }
      flushQueue();
      /* Chỉ áp đúng phần vừa tải thành công. Full load lỗi một
         nguồn không áp lại dataset cũ/snapshot cũ lên màn hình;
         workflow lỗi cũng vậy. Không có phần mới thì giữ nguyên
         DOM đang hiện, không vẽ lại thành trống. */
      var hasFresh=Object.keys(freshKeys).length>0||workflowOk;
      var unappliedKeys={};
      Object.keys(freshKeys).forEach(function(k){
        if(!earlyAppliedKeys[k])unappliedKeys[k]=1;});
      var unappliedWorkflow=workflowOk&&!earlyWorkflowApplied;
      if((Object.keys(unappliedKeys).length||unappliedWorkflow)
          &&(dataChanged||initialLoad||earlyChanged))
        applyAll({keys:unappliedKeys,workflow:unappliedWorkflow});
      var sysSet=res[2];
      var settingsSigBefore="";
      try{settingsSigBefore=JSON.stringify(
        [state.settings||null,state.ipAllowlist||null,
         state.khoSettings||null]);}catch(e){}
      /* v84: nạp mọi khối Cài đặt bền từ máy chủ, không chỉ công tắc
         thiết bị; Vận hành tải lại phải giữ wifi/IP/tọa độ/OT. */
      if(sysSet&&sysSet.settings&&state.settings){
        var secMap={security:null,business:null,permissions:null};
        Object.keys(secMap).forEach(function(sec){
          var vals=sysSet.settings[sec]||{};
          Object.keys(vals).forEach(function(k){
            if(sec==="permissions"&&k==="levels"){
              state.settings.permLevels=JSON.parse(JSON.stringify(vals[k]||{}));
            }else if(k!=="devicePolicyUpdatedAt"
              &&!/UpdatedAt$|UpdatedBy$/.test(k)){
              state.settings[k]=JSON.parse(JSON.stringify(vals[k]));
            }
          });
        });
        /* v2.201226.14: IP nội bộ hiện từ state.ipAllowlist,
           công đoạn/định mức hiện từ khoSettings — nạp đúng
           hai nơi giao diện đọc, không để mẫu cũ thắng. */
        var sec0=sysSet.settings.security||{};
        if(Array.isArray(sec0.ipAllowlist))
          state.ipAllowlist=JSON.parse(JSON.stringify(sec0.ipAllowlist));
        var biz0=sysSet.settings.business||{};
        state.khoSettings=state.khoSettings||{};
        if(Array.isArray(biz0.stages))
          state.khoSettings.stages=JSON.parse(JSON.stringify(biz0.stages));
        if(Array.isArray(biz0.norms))
          state.khoSettings.norms=JSON.parse(JSON.stringify(biz0.norms));
        if(sysSet.myIp)window.__vtSettingsMyIp=String(sysSet.myIp);
        try{ if(typeof syncSettingsDraftFromSaved==="function")
          syncSettingsDraftFromSaved(); }catch(e){}
      }
      if(sysSet&&sysSet.devicePolicy
          &&typeof sysSet.devicePolicy.deviceRegister==="boolean"
          &&state.settings){
        state.settings.deviceRegister=sysSet.devicePolicy.deviceRegister;
        state.settings.shipDeviceExempt=sysSet.devicePolicy.shipDeviceExempt!==false;
        if(state.settingsDraft){
          state.settingsDraft.deviceRegister=state.settings.deviceRegister;
          state.settingsDraft.shipDeviceExempt=state.settings.shipDeviceExempt;
        }
      }
      var settingsChanged=false;
      try{settingsChanged=!!sysSet&&settingsSigBefore!==JSON.stringify(
        [state.settings||null,state.ipAllowlist||null,
         state.khoSettings||null]);}catch(e){}
      if(settingsChanged||Object.keys(unappliedKeys).length
          ||unappliedWorkflow
          ||(initialLoad&&!renderDone72&&!renderTimer72))
        scheduleRender72();
      signalDataReady(hasFresh||!!sysSet,initialLoad);
    }).catch(function(){
      /* Lỗi bất ngờ cũng giữ nguyên màn/dữ liệu đang hiện. */
      loading=false; flushQueue();
      signalDataReady(false,initialLoad);
    });
    return loadPromise;
  }
  window.vitotFillScreenData=function(){return load(false);};
  /* vitotReloadData(): full (đăng nhập, đổi kết nối). Có scope thì
     selective: chỉ kéo đúng dataset của scope đó thay vì toàn bộ
     db.*+workflow+settings sau mỗi thao tác nhỏ.
     Scope: people|attendance|schedule|notifications|sale|kho|
     ship|pos|settings|workflow, mảng key dataset, hoặc
     {keys:[...],workflow:bool,settings:bool}. Scope lạ -> full. */
  var RELOAD_SCOPES={
    people:{keys:["hr.people","hr.attendance","hr.leave","hr.payroll","hr.schedule"]},
    attendance:{keys:["hr.attendance"]},
    schedule:{keys:["hr.people","hr.schedule"]},
    notifications:{keys:["hr.reminders"]},
    sale:{keys:["db.sale"]},
    kho:{keys:["db.kho"]},
    ship:{keys:["db.ship"]},
    pos:{keys:["pos.today","pos.shopee"]},
    settings:{keys:[],settings:true},
    workflow:{keys:[],workflow:true},
    cod:{keys:["db.ship"]},
    connections:{keys:[],settings:true}
  };
  window.vitotReloadData=function(scope,opts){
    var serverForce=!!(opts&&opts.force);
    if(scope==null||scope===""||scope==="all"||scope===true){
      /* v44: đã có đệm thì full reload thành hiện đệm + delta;
         chỉ force tay mới tải lại toàn bộ. */
      if(!serverForce&&loadedByDept[state.dept]
          &&Object.keys(datasets).length)return load(false);
      return load(true,null,serverForce);
    }
    if(Array.isArray(scope)){
      var ks=scope.filter(function(k){
        return /^[a-z]+\.[a-z-]+$/.test(String(k||""));});
      return ks.length?load(true,{keys:ks},serverForce):load(false);
    }
    if(typeof scope==="object"){
      var ok=(scope.keys||[]).filter(function(k){
        return /^[a-z]+\.[a-z-]+$/.test(String(k||""));});
      if(ok.length||scope.workflow||scope.settings)
        return load(true,{keys:ok,workflow:!!scope.workflow,
          settings:!!scope.settings},serverForce);
      return load(false);
    }
    var sel=RELOAD_SCOPES[String(scope)];
    if(String(scope)==="people"){
      /* v106: delta người không kéo payroll/db.nhanvien/HRM full
         ngoài màn lương/hồ sơ/HRM; HCNS/Admin/Giám đốc/Quản trị/
         Kế toán giữ đủ như cũ. */
      var scr106=String(state.screen||"");
      var hrDept106=["hcns","admin","giamdoc","quantri","ketoan",
        "ketoan-tonghop","ketoan-noibo"].indexOf(state.dept)>=0;
      var hrScreen106=/luong|nhan-su|ho-so|hop-dong|tai-san|bhxh|tuyen|dao-tao|kpi|khen|ky-luat|phuc-loi|hcns|hrm|tai-khoan|thong-bao|quy-dinh/.test(scr106);
      if(!hrDept106&&!hrScreen106)
        sel={keys:["hr.people","hr.attendance","hr.leave","hr.schedule"]};
      if(window.__vtHrmLoad&&(hrDept106||hrScreen106))
        window.__vtHrmLoad(true);
    }
    return sel?load(true,{keys:sel.keys.slice(),
      workflow:!!sel.workflow,settings:!!sel.settings},serverForce)
      :load(false); /* v44 scope lạ không tải toàn bộ */
  };
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(function(){load(false);});
  var obs=new MutationObserver(function(){
    if(document.body.classList.contains("authed")
       &&loadedDept!==state.dept)load(false);
  });
  function start(){
    var c=document.getElementById("content");
    if(c)obs.observe(c,{childList:true,subtree:false});
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",start);
  else start();
})();
