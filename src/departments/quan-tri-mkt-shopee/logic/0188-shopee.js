"use strict";
function ktToggleDetail(arg){
  var p=String(arg).split("|"), screen=p[0], id=p.slice(1).join("|");
  state.ktOpen[screen]=state.ktOpen[screen]===id?"":id;
  renderPreservingScroll();
}
function ktAct(kind,arg,el){
  if(kind==="kt-detail"){ ktToggleDetail(arg); return; }
  if(kind==="kt-week-dept"){
    state.ktWeekDept=arg; renderPreservingScroll(); return;
  }
  if(kind==="kt-leave-ok"||kind==="kt-leave-no"){
    var x=state.ktLeave.filter(function(v){return v.id===arg;})[0];
    if(!x||x.st!=="Chờ duyệt") return;
    x.st=kind==="kt-leave-ok"?"Đã duyệt":"Từ chối"; x.by="Bùi Linh";
    if(state.ktOpen["nghi-phep"]===x.id) state.ktOpen["nghi-phep"]="";
    pushActivity("Bùi Linh",(kind==="kt-leave-ok"?"Duyệt":"Từ chối")+" đơn nghỉ của "+x.name,
      x.from+" – "+x.to+" · "+x.days+" ngày");
    if(state.deptNotifs[x.dept]) pushNotif(x.dept,"he-thong",
      "Bùi Linh đã "+(kind==="kt-leave-ok"?"duyệt":"từ chối")+" đơn nghỉ của "+x.name,
      "Nghỉ "+x.from+" – "+x.to+" · "+x.days+" ngày");
    toast("ok","Bùi Linh đã "+(kind==="kt-leave-ok"?"duyệt":"từ chối")
      +" đơn nghỉ của "+x.name);
    renderPreservingScroll(); return;
  }
  if(kind==="kt-pay-ship"){
    var px=state.ktShipPay.filter(function(v){return v.id===arg;})[0];
    if(!px||px.fee<=px.paid) return;
    openModal("Xác nhận đã trả phí ship",
      "Trả "+fmtMoney(px.fee-px.paid)+" phí ship cho "+px.ship+" · "+px.orders
      +" đơn đã giao ngày 15/12 · trả riêng, không trừ vào COD · người xác nhận Bùi Linh",
      "","Xác nhận đã trả",function(){
        px.paid=px.fee; px.st="Đã trả"; px.tone="green";
        closeModal();
        pushActivity("Bùi Linh","Trả phí ship cho "+px.ship,fmtMoney(px.fee)+" · "+px.orders+" đơn");
        if(state.deptNotifs.ship) pushNotif("ship","he-thong",
          "Kế toán đã trả phí ship cho "+px.ship,fmtMoney(px.fee)+" · "+px.orders+" đơn ngày 15/12");
        toast("ok","Bùi Linh đã xác nhận trả phí ship "+fmtMoney(px.fee)+" cho "+px.ship);
        renderPreservingScroll();
      });
    return;
  }
  if(kind==="kt-close-day"){
    var today=state.ktDaily[0];
    if(today.st!=="Chưa chốt"){ toast("ok","Đối soát tiền đã chốt · "+today.st); return; }
    openModal("Chốt đối soát tiền hôm nay",
      "Cần thu "+fmtMoney(ktDailySys(today))+" · thực tế đã về "
      +fmtMoney(ktDailyReal(today))+" · còn thiếu COD "+fmtMoney(ktDailySys(today)-ktDailyReal(today))
      +" của Nguyễn Bá Dần và Nguyễn Xuân Hoàng (hạn 22:00) · chốt xong ghi rõ phần còn lệch để theo dõi tiếp",
      "","Chốt đối soát",function(){
        today.st="Đã chốt còn lệch"; today.tone="amber";
        closeModal();
        pushActivity("Bùi Linh","Chốt đối soát tiền 15/12/2026",
          "Còn thiếu COD "+fmtMoney(ktDailySys(today)-ktDailyReal(today)));
        toast("ok","Bùi Linh đã chốt đối soát tiền hôm nay, còn lệch COD ghi rõ để theo dõi");
        renderPreservingScroll();
      });
    return;
  }
  if(kind==="kt-ask-kho"){
    var item=state.inventory.filter(function(v){return v.prod===arg;})[0];
    if(!item) return;
    var diff=item.real-item.book;
    pushActivity("Bùi Linh","Nhắc Kho giải trình chênh lệch "+item.prod,
      "Tồn sổ "+fmtQty(item.book)+" "+item.unit+", thực tế "+fmtQty(item.real)+" "+item.unit);
    if(state.deptNotifs.kho) pushNotif("kho","he-thong",
      "Kế toán nhắc giải trình chênh lệch "+item.prod,
      "Tồn sổ "+fmtQty(item.book)+" "+item.unit+", thực tế "+fmtQty(item.real)+" "+item.unit
      +" · lệch "+(diff>0?"+":"−")+fmtQty(Math.abs(diff))+" "+item.unit);
    toast("ok","Đã nhắc Kho giải trình chênh lệch "+item.prod);
    return;
  }
  if(kind==="kt-add-staff"){
    var sfields=[["name","Tên tài khoản nhân sự","text","","Ví dụ: Nguyễn Văn A",1],
      ["dept","Bộ phận","select",Object.keys(KT_DEPT_LBL).map(function(k){return KT_DEPT_LBL[k];})],
      ["role","Vai trò","text","","Ví dụ: Sale",1]];
    openModal("Thêm nhân sự","Nhân sự mới hiện ngay trong bảng Nhân sự và Chấm công",
      sfields.map(fieldHTML).join(""),"Thêm nhân sự",function(){
        var v=readForm(sfields);
        if(!v){ toast("err","Chưa đủ tên tài khoản và vai trò"); return; }
        var key=Object.keys(KT_DEPT_LBL).filter(function(k){
          return KT_DEPT_LBL[k]===v.dept; })[0]||"sale";
        state.ktRoster.push(ktPerson(v.name.trim(),key,v.role.trim(),
          "Chưa đặt","Chưa cài","Offline","","Mới thêm, chưa vào ca","31/12/2027","Thiếu hồ sơ"));
        closeModal();
        pushActivity("Bùi Linh","Thêm nhân sự "+v.name.trim(),v.dept+" · "+v.role.trim());
        toast("ok","Bùi Linh đã thêm nhân sự "+v.name.trim()+" vào "+v.dept);
        renderPreservingScroll();
      });
    return;
  }
  if(kind==="tn-chot"){
    openModal("Chốt đối soát cuối ngày",
      "Tiền mặt và chuyển khoản đã khớp · COD còn thiếu "+fmtMoney(tnCodThieu())
      +" của 2 ship (hạn 22:00) · phí ship còn cần trả tại quầy "
      +fmtMoney(tnPhiConTra())+" · chốt xong ghi rõ phần còn lệch để ca sau theo dõi",
      "","Chốt đối soát",function(){
        closeModal();
        pushActivity("Thu ngân trực ca","Chốt đối soát cuối ngày 15/12/2026",
          "COD còn thiếu "+fmtMoney(tnCodThieu())+" · phí còn cần trả "+fmtMoney(tnPhiConTra()));
        toast("ok","Thu ngân trực ca đã chốt đối soát cuối ngày");
        renderPreservingScroll();
      });
    return;
  }
  if(kind==="tn-export"){
    var tlines=["Ca,Tổng thu,COD ship nộp,Tiền mặt,Chuyển khoản,Phí trả tại quầy,Trạng thái"];
    state.tnCa.forEach(function(x){
      tlines.push([x.name,x.thu,x.cod,x.tienMat,x.chuyenKhoan,x.phiQuay,x.st].join(","));
    });
    downloadBlob(new Blob(["\ufeff"+tlines.join("\n")],{type:"text/csv;charset=utf-8"}),
      "bao-cao-ca-thu-ngan.csv");
    pushActivity("Thu ngân trực ca","Xuất báo cáo ca thu ngân",state.tnCa.length+" ca");
    toast("ok","Đã xuất báo cáo ca thu ngân dạng CSV");
    return;
  }
  if(kind==="kt-payroll"){
    var fineOf2=function(x){
      return typeof unpaidFine==="function"?unpaidFine(x.name):x.fine; };
    var net=state.ktSalary.reduce(function(t,x){
      return t+x.base+x.bonus-fineOf2(x); },0);
    var conPhat=state.ktSalary.filter(function(x){
      return fineOf2(x)>0; }).map(function(x){
        return x.name+" "+fmtMoney(fineOf2(x)); }).join(", ");
    openModal("Chốt lương kỳ 11/2026",
      "Bảng lương "+state.ktSalary.length+" người · thực nhận "+fmtMoney(net)
      +(conPhat?" · còn phạt chưa nộp: "+conPhat:" · không còn phạt chưa nộp"),
      "","Chốt lương kỳ",function(){
        closeModal();
        pushActivity("Bùi Linh","Chốt lương kỳ 11/2026",
          state.ktSalary.length+" người · thực nhận "+fmtMoney(net));
        toast("ok","Bùi Linh đã chốt lương kỳ 11/2026 · "+fmtMoney(net));
        renderPreservingScroll();
      });
    return;
  }
}
var ktOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="lk-toggle"){
    state.lkOpen=state.lkOpen===arg?"":arg;
    renderPreservingScroll(); return;
  }
  if(kind&&(kind.indexOf("qt-")===0||kind.indexOf("mkt-")===0||kind.indexOf("sp-")===0)){ nbAct(kind,arg); return; }
  if(kind&&(kind.indexOf("kt-")===0||kind.indexOf("tn-")===0)){ ktAct(kind,arg,el); return; }
  ktOrigHandleAct(kind,arg,label,el);
};
/* Bấm vào dòng bảng (không bấm nút) cũng mở/thu chi tiết dưới bảng,
   giữ nguyên vị trí đang xem, không nhảy đầu trang */
document.addEventListener("click",function(e){
  if(["ketoan","hcns","thungan","quantri","mkt","shopee"].indexOf(state.dept)<0) return;
  if(e.target.closest("button,a,input,select,textarea,label")) return;
  var tr=e.target.closest("tr[data-kt-row]");
  if(!tr) return;
  ktToggleDetail(tr.getAttribute("data-kt-row"));
});

/* ================= PHẦN CHUNG MỌI BỘ PHẬN =================
   Đồng bộ Giám đốc / HCNS / Quản trị & Tối ưu / Kế toán / MKT Ads /
   Sale / Shopee / Kho / Vận đơn / Ship / Thu ngân / Admin.
   Admin ngoài chuỗi vận hành nhưng phần chung giống các bộ phận:
   sáng mặc định, sidebar liền nội dung, 5 số chính, bảng gọn có
   TỔNG và chi tiết mở ngay bên dưới, nút ngắn bo 10px không tràn,
   Thông báo chỉ tin nhắn bộ phận + thông báo phạt (có Đã đọc tất
   cả), Quy trình & Quy định theo bộ phận, Lịch & chấm công,
   tìm kiếm / lọc / phân trang, tên tài khoản truy vết,
   Cài đặt cá nhân, trạng thái trống / lỗi ngắn.
   Chỉ demo để June kiểm tra, chưa dựng app thật. */
var COMMON_ORDER=["giamdoc","hcns","quantri","ketoan","mkt","sale",
  "shopee","kho","vandon","ship","thungan","admin"];
function commonNotifList(dept){
  return isAdminLike(dept)?state.adminNotifs:(state.deptNotifs[dept]||[]);
}
function commonNotif(type,fromDept,from,t,s,time,unread){
  return {type:type,fromDept:fromDept,from:from,t:t,s:s,time:time,unread:!!unread};
}
/* Thông báo chỉ còn 2 loại: tin nhắn giữa các bộ phận và phạt.
   Cảnh báo vận hành nằm ở Cần chú ý / Tổng quan từng bộ phận. */
state.adminNotifs=[
  commonNotif("tin","vandon","Vận đơn · Vận đơn trực ca",
    "COD chưa thu 39.964.330đ",
    "89 đơn tạo hôm nay · đã giao chưa thu 47 đơn · Vận đơn đối soát trước 22:00",
    "15:12 hôm nay",true),
  commonNotif("tin","sale","Sale · Vũ Thùy Linh",
    "17 đơn Mới đang tồn · 12.391.000đ",
    "Pipeline FOOD từ 13/12 · Sale xử lí trong hôm nay","14:58 hôm nay",true),
  commonNotif("phat","ship","Ship · Lê Tuấn Sơn",
    "Phạt SH08 · Không chụp, không lưu ảnh bill trong ngày",
    "Lê Tuấn Sơn chưa lưu ảnh bill 2 đơn đã giao · phạt 50.000đ chưa nộp · June (Admin) ghi 14/12",
    "14/12",true),
  commonNotif("phat","kho","Kho · Bùi Thúy Hằng",
    "Phạt K01 · Nhập hàng thiếu ảnh chụp phiếu",
    "Đã bổ sung ảnh, nhắc nhở · June (Admin) ghi 09/12","09/12",false)
];
state.deptNotifs={
  hcns:[
    commonNotif("tin","admin","Admin · June","3 đơn nghỉ phép chờ duyệt",
      "Hà Thị Kim, Giang Ngọc Bích, Đỗ Văn Chiến · Bùi Linh duyệt trong hôm nay","09:10 hôm nay",true),
    commonNotif("tin","kho","Kho · Bùi Thúy Hằng","Thiếu giấy khám sức khỏe",
      "Hồ sơ Bùi Thúy Hằng còn thiếu giấy khám sức khỏe · hạn bổ sung trong tuần này","08:40 hôm nay",true),
    commonNotif("phat","sale","Sale · Hoàng Thị Quỳnh","Còn phạt 200.000đ chưa nộp",
      "Hoàng Thị Quỳnh · bảng lương kỳ 11/2026 còn phạt chưa nộp","13/12",false)
  ],
  quantri:[
    commonNotif("tin","sale","Sale · Vũ Thùy Linh","17 đơn Mới tồn ở Sale",
      "Đơn Mới tồn lâu nhất từ 14/12 · Sale xử lí, Quản trị & Tối ưu theo dõi khép vòng","15:12 hôm nay",true),
    commonNotif("tin","ketoan","Kế toán · Bùi Linh","COD ship còn thiếu 2.960.000đ",
      "Nguyễn Bá Dần thiếu 1.460.000đ · Nguyễn Xuân Hoàng thiếu 1.500.000đ · hạn 22:00","14:45 hôm nay",true),
    commonNotif("phat","vandon","Vận đơn · Vận đơn trực ca",
      "Phạt VD04 · Đối soát COD chậm",
      "Vận đơn trực ca · phạt 200.000đ chưa nộp · June (Admin) ghi 13/12","13/12",false)
  ],
  ketoan:[
    commonNotif("tin","thungan","Thu ngân · Thu ngân trực ca",
      "COD ship còn thiếu 2.960.000đ",
      "Nguyễn Bá Dần thiếu 1.460.000đ · Nguyễn Xuân Hoàng thiếu 1.500.000đ · hạn nộp đủ trước 22:00",
      "15:05 hôm nay",true),
    commonNotif("tin","kho","Kho · Bùi Thúy Hằng","Kho chênh lệch Cua thịt Y8 −0,5 kg",
      "Phiếu kiểm KK-1512-01 · Bùi Thúy Hằng chờ giải trình, Kế toán theo dõi chốt","09:40 hôm nay",true),
    commonNotif("phat","ship","Ship · Nguyễn Bá Dần",
      "Phạt SH02 · Không nộp đủ COD trước 22:00",
      "Nguyễn Bá Dần đã nộp phạt 300.000đ · June (Admin) ghi 10/12","10/12",false)
  ],
  mkt:[
    commonNotif("tin","sale","Sale · Vũ Thùy Linh","24 lead hôm nay Sale chưa liên hệ",
      "Lead bàn giao từ MKT Ads · Sale liên hệ trong ca, kết quả chốt quay về MKT Ads","14:30 hôm nay",true),
    commonNotif("tin","admin","Admin · June","Ngân sách Facebook Ads sắp chạm trần ngày",
      "Đã chi 4.100.000đ / 4.500.000đ · còn 400.000đ cho hôm nay","14:05 hôm nay",true),
    commonNotif("phat","admin","Admin · June","Phạt nhắc nhở · Báo cáo chi phí quảng cáo nộp muộn",
      "MKT Ads trực ca nộp bổ sung trong hôm nay","13/12",false)
  ],
  sale:[
    commonNotif("tin","kho","Kho · Bùi Thúy Hằng","Đã cân xong phiếu PC-1041",
      "Tôm sú 2,35 kg · phiếu của Giang Ngọc Bích · xác nhận lấy theo dòng gắn mã đơn","14:20 hôm nay",true),
    commonNotif("tin","admin","Admin · June","Nhắc nộp báo cáo ngày",
      "Vũ Thùy Linh nộp trước 21:00 hôm nay","13:45 hôm nay",true),
    commonNotif("phat","admin","Admin · June","Phạt nhắc nhở · Lỗi nhẹ tháng này",
      "Vũ Thùy Linh · 1 lỗi nhẹ, chưa bị phạt tiền","12/12",false)
  ],
  shopee:[
    commonNotif("tin","kho","Kho · Đoàn Thị Phương Mai","6 đơn Shopee chờ Kho đóng hàng",
      "Đơn sàn xuống Kho đóng, đối tác sàn lấy giao · Vận đơn chỉ theo dõi ngoại lệ","14:50 hôm nay",true),
    commonNotif("tin","ketoan","Kế toán · Bùi Linh","Tiền sàn đợt 14/12 còn lệch 185.000đ",
      "Phí sàn và hoàn hủy chưa khớp · Thu ngân/Kế toán đối soát trước khi chốt","11:20 hôm nay",true),
    commonNotif("phat","admin","Admin · June","Phạt nhắc nhở · Hoàn / hủy đơn sàn xử lí chậm",
      "Shopee trực ca xử lí 3 đơn hoàn / hủy trong hôm nay","13/12",false)
  ],
  kho:[
    commonNotif("tin","sale","Sale · Vũ Thùy Linh","Phiếu cân PC-1042 chờ cân",
      "Cua thịt Y8 · ghi chú: cân đúng con lớn","08:15 hôm nay",true),
    commonNotif("tin","admin","Admin · June","2 đề xuất nhập chờ duyệt",
      "Cua thịt Y8 và bào ngư sống · chờ June (Admin) duyệt","09:05 hôm nay",true),
    commonNotif("phat","admin","Admin · June",
      "Phạt K04 · Phiếu cân chờ lâu không xử lí",
      "Đoàn Thị Phương Mai · phạt 100.000đ chưa nộp · June (Admin) ghi 14/12","14/12",true)
  ],
  vandon:[
    commonNotif("tin","ship","Ship · Lê Tuấn Sơn","Lê Tuấn Sơn giữ đơn #251090",
      "Chị Phương Linh · Chờ chuyển hàng · COD 860.000đ · chờ chụp ảnh đơn hàng","15:12 hôm nay",true),
    commonNotif("tin","kho","Kho · Đoàn Thị Phương Mai","Đơn Chờ chuyển hàng chờ gán ship",
      "Kho đóng xong bàn giao Vận đơn điều phối ship nhà","14:40 hôm nay",false),
    commonNotif("phat","admin","Admin · June","Phạt VD04 · Đối soát COD chậm",
      "Vận đơn trực ca · phạt 200.000đ chưa nộp · June (Admin) ghi 13/12","13/12",true)
  ],
  ship:[
    commonNotif("tin","vandon","Vận đơn · Vận đơn trực ca","Giữ đơn #251090",
      "Chị Phương Linh · Chờ chuyển hàng · COD 860.000đ · chụp ảnh đơn hàng hoặc quét QR để hiện nút kết quả",
      "15:12 hôm nay",true),
    commonNotif("tin","thungan","Thu ngân · Thu ngân trực ca","Nhắc nộp COD trước 22:00",
      "Lê Tuấn Sơn nộp đủ 100% COD theo bill, phí ship trả riêng","14:55 hôm nay",false),
    commonNotif("phat","admin","Admin · June",
      "Phạt SH08 · Không chụp, không lưu ảnh bill trong ngày",
      "Lê Tuấn Sơn chưa lưu ảnh bill 2 đơn đã giao · phạt 50.000đ chưa nộp · June (Admin) ghi 14/12",
      "14/12",true)
  ],
  thungan:[
    commonNotif("tin","ship","Ship · Nguyễn Bá Dần","2 ship còn thiếu COD 2.960.000đ",
      "Nguyễn Bá Dần thiếu 1.460.000đ · Nguyễn Xuân Hoàng thiếu 1.500.000đ · chốt trước 22:00",
      "15:05 hôm nay",true),
    commonNotif("tin","ketoan","Kế toán · Bùi Linh","Phí ship book còn cần trả tại quầy 360.500đ",
      "Ahamove còn 322.500đ · GrabExpress còn 38.000đ","13:30 hôm nay",true),
    commonNotif("phat","admin","Admin · June","Phạt nhắc nhở · Chốt đối soát cuối ngày muộn",
      "Thu ngân trực ca chốt tiền mặt, chuyển khoản, COD và phí trả quầy trước khi bàn giao ca",
      "13/12",false)
  ]
};
state.notifUnread=unreadFor("admin");
/* Mọi tin phát sinh trong demo đều về đúng 2 loại trên, ghi rõ
   tên tài khoản người gửi để truy vết. */
pushNotif=function(dept,type,t,s){
  var item={type:(type==="loi"||type==="phat")?"phat":"tin",
    fromDept:state.dept,
    from:DEPTS[state.dept].name+" · "+DEPTS[state.dept].user,
    t:t,s:s||"",time:"vừa xong",unread:true};
  if(isAdminLike(dept)) state.adminNotifs.unshift(item);
  else{
    if(!state.deptNotifs[dept]) state.deptNotifs[dept]=[];
    state.deptNotifs[dept].unshift(item);
  }
  state.notifUnread=unreadFor("admin");
  if(document.getElementById("sideNav")) renderNav();
};
function commonCompose(toDept){
  var opts=COMMON_ORDER.filter(function(k){
    return k!==state.dept&&!(isAdminLike()&&isAdminLike(k));
  }).map(function(k){ return DEPTS[k].name; });
  var defName=(toDept&&DEPTS[toDept])?DEPTS[toDept].name
    :(opts.indexOf("Admin")>=0?"Admin":opts[0]);
  var fields=[["dept","Gửi tới bộ phận","select",opts,defName],
    ["title","Tiêu đề","text","","Ví dụ: Nhắc đối soát COD hôm nay",1],
    ["body","Nội dung","textarea","Ví dụ: COD còn thiếu, hạn bổ sung 22:00 hôm nay","",1]];
  openModal("Nhắn bộ phận",
    "Tin gửi tới bộ phận nhận · ghi tên tài khoản "+DEPTS[state.dept].user+" người gửi",
    fields.map(fieldHTML).join(""),"Gửi tin",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa đủ tiêu đề hoặc nội dung"); return; }
      var target=COMMON_ORDER.filter(function(k){
        return DEPTS[k].name===v.dept; })[0]||"admin";
      var item={type:"tin",fromDept:state.dept,
        from:DEPTS[state.dept].name+" · "+DEPTS[state.dept].user,
        t:v.title,s:v.body,time:"vừa xong",unread:true};
      if(isAdminLike(target)) state.adminNotifs.unshift(item);
      else{
        if(!state.deptNotifs[target]) state.deptNotifs[target]=[];
        state.deptNotifs[target].unshift(item);
      }
      state.notifUnread=unreadFor("admin");
      pushActivity(DEPTS[state.dept].user,
        "Nhắn tin cho "+DEPTS[target].name,v.title);
      closeModal();
      toast("ok","Đã gửi tin cho "+DEPTS[target].name);
      renderPreservingScroll();
    });
}
CUSTOM.notifications=function(){
  var dept=isDirector()?"admin":state.dept;
  var list=commonNotifList(state.dept);
  var unread=list.filter(function(n){return n.unread;}).length;
  var tin=list.filter(function(n){return n.type==="tin";}).length;
  var phat=list.filter(function(n){return n.type==="phat";}).length;
  var h='<div class="common-tools"><span class="common-sum"><b>'+unread
    +' chưa đọc</b> · '+tin+' tin bộ phận · '+phat+' phạt</span>'
    +'<span class="row-actions">'
    +actBtn(["Nhắn bộ phận","common-notif-compose","","primary","megaphone"],true)
    +'<button type="button" class="btn gray sm" data-act="common-notif-readall"'
    +(unread?"":" disabled")+'>'+ic("check")
    +'<span class="btn-label">Đã đọc tất cả'+(unread?" ("+unread+")":"")+'</span></button>'
    +'</span></div>';
  h+=listSearchHTML("Tìm theo tên tài khoản, bộ phận gửi, nội dung…");
  h+='<div class="filter-row" role="group" aria-label="Lọc thông báo">'
    +[["all","Tất cả"],["tin","Tin bộ phận"],["phat","Phạt"]].map(function(f,i){
      return '<button type="button" class="fchip" data-filter="'+f[0]
        +'" aria-pressed="'+(i===0)+'">'+f[1]+'</button>';}).join("")+'</div>';
  h+='<div class="cards" data-paged data-filter="all">';
  list.forEach(function(n,i){
    var isPhat=n.type==="phat";
    var acts="";
    if(!isPhat&&n.fromDept&&n.fromDept!==state.dept
        &&!(isAdminLike()&&isAdminLike(n.fromDept)))
      acts+=actBtn(["Trả lời","common-notif-reply",n.fromDept,"tinted","megaphone"],true);
    if(n.unread)
      acts+=actBtn(["Đã đọc","common-notif-read",dept+"|"+i,"gray","check"],true);
    h+='<div class="card item-card notif-card'+(n.unread?" unread":"")
      +'" data-cat="'+esc(n.type)+'" data-search="'
      +esc((n.from||"")+" "+n.t+" "+n.s)+'"><div class="notif-top">'
      +'<span class="chip '+(isPhat?"red":"green")+'">'
      +ic(isPhat?"alert":"megaphone")+'</span>'
      +'<div class="r-main"><h4>'+esc(n.t)
      +(n.unread?' '+pill("Chưa đọc","blue"):"")+'</h4>'
      +'<div class="c-sub">'+esc(n.s)+'</div>'
      +'<div class="notif-meta">'+pill(isPhat?"Phạt":"Tin bộ phận",isPhat?"red":"blue")
      +'<span>'+esc(n.from||"")+(n.time?" · "+esc(n.time):"")+'</span></div>'
      +'</div></div>'
      +(acts?'<div class="row-actions">'+acts+'</div>':"")
      +'</div>';
  });
  return h+'<div class="empty short" data-empty hidden>'
    +'<span class="chip grey">'+ic("bell")+'</span>'
    +'<b>Chưa có thông báo</b><p>Mục này đang trống.</p></div></div>';
};

/* ----- Lịch & chấm công dùng chung ----- */
state.commonAttIn={}; state.commonAttOut={};
state.commonAttTomorrow={}; state.commonAttOpen="";
function commonAttDept(){ return isDirector()?"admin":state.dept; }
function commonAttRows(){
  var dk=commonAttDept();
  var rows=(state.ktRoster||[]).filter(function(p){return p.dept===dk;})
    .map(function(p){
      return {name:p.name,role:p.role,mode:p.mode||"Offline",
        in:p.in||"",flag:p.flag||""};
    });
  if(dk==="admin"&&!rows.some(function(r){return r.name==="Giám đốc";}))
    rows.push({name:"Giám đốc",role:"Giám đốc",mode:"Offline",in:"08:00",flag:""});
  if(!rows.length)
    rows.push({name:DEPTS[state.dept].user,role:DEPTS[state.dept].role,
      mode:"Offline",in:"08:00",flag:""});
  rows.forEach(function(r){
    var key=dk+"|"+r.name;
    if(state.commonAttIn[key]) r.in=state.commonAttIn[key];
    r.out=state.commonAttOut[key]||"";
    r.tomorrow=state.commonAttTomorrow[key]||"Offline";
    if(r.mode==="Nghỉ phép"||r.mode==="Nghỉ"){ r.st="Nghỉ"; r.cat="nghi"; r.tone="grey"; }
    else if(r.out){ r.st="Đã hoàn thành"; r.cat="hoan-thanh"; r.tone="green"; }
    else if(r.in){ r.st="Đang làm"; r.cat="dang-lam"; r.tone="green"; }
    else{ r.st="Chưa vào ca"; r.cat="chua-vao"; r.tone="amber"; }
    r.minutes=0;
    if(r.in&&r.out){
      var a=r.in.split(":"),b=r.out.split(":");
      r.minutes=Math.max(0,(+b[0]*60+ +b[1])-(+a[0]*60+ +a[1]));
    }
  });
  return rows;
}
function commonFmtMinutes(m){
  if(!m) return "—";
  var h=Math.floor(m/60),mm=m%60;
  return h+" giờ "+(mm<10?"0":"")+mm+" phút";
}
CUSTOM.commonAtt=function(){
  var dk=commonAttDept(), rows=commonAttRows();
  var me=rows.filter(function(r){
    return r.name===DEPTS[state.dept].user; })[0]||rows[0];
  var dang=rows.filter(function(r){return r.cat==="dang-lam";}).length;
  var chua=rows.filter(function(r){return r.cat==="chua-vao";}).length;
  var nghi=rows.filter(function(r){return r.cat==="nghi";}).length;
  var h='<div class="panel"><div class="att-me"><div class="r-main">'
    +'<b>'+esc(me.name)+' · '+esc(DEPTS[dk].name)+'</b>'
    +'<span>Hôm nay: '+esc(me.mode)
    +(me.in?" · vào ca "+esc(me.in):" · chưa vào ca")
    +(me.out?" · ra ca "+esc(me.out)+" · "+commonFmtMinutes(me.minutes):"")
    +'</span></div><span class="row-actions">'
    +(!me.in?actBtn(["Vào ca","common-att-in","","primary","clock"],true)
      :!me.out?actBtn(["Ra ca","common-att-out","","danger","clock"],true)
      :pill("Đã hoàn thành","green"))
    +'</span></div>'
    +'<div class="att-tomorrow"><span class="common-sum">Ngày mai của '
    +esc(me.name)+':</span>'
    +["Offline","Online","Parttime","Nghỉ"].map(function(m){
        return '<button type="button" class="btn '
          +(me.tomorrow===m?"tinted":"gray")+' sm" data-act="common-att-tomorrow"'
          +' data-arg="'+esc(m)+'" aria-pressed="'+(me.tomorrow===m)+'">'
          +'<span class="btn-label">'+esc(m)+'</span></button>';
      }).join("")
    +'</div></div>';
  h+='<div class="common-tools"><span class="common-sum"><b>'+dang+' đang làm</b>'
    +' · '+chua+' chưa vào ca · '+nghi+' nghỉ · giờ làm = ra ca − vào ca</span></div>';
  h+='<div class="filter-row" role="group" aria-label="Lọc chấm công">'
    +[["all","Tất cả"],["dang-lam","Đang làm"],["chua-vao","Chưa vào ca"],
      ["hoan-thanh","Đã hoàn thành"],["nghi","Nghỉ"]].map(function(f,i){
      return '<button type="button" class="fchip" data-filter="'+f[0]
        +'" aria-pressed="'+(i===0)+'">'+f[1]+'</button>';}).join("")+'</div>';
  var open=state.commonAttOpen;
  var body=rows.map(function(r){
    return '<tr data-cat="'+r.cat+'" data-common-att="'+esc(r.name)+'"'
      +(open===r.name?' class="kt-open"':"")
      +' data-search="'+esc(r.name+" "+r.role+" "+r.mode+" "+r.st)+'"'
      +' data-minutes="'+r.minutes+'">'
      +dtNameCell("Tài khoản",r.name,r.role)
      +dtCell("Hình thức",esc(r.mode),"dt-center")
      +dtCell("Vào ca",esc(r.in||"—"),"dt-center")
      +dtCell("Ra ca",esc(r.out||"—"),"dt-center")
      +'<td class="dt-num" data-label="Giờ làm">'
      +esc(r.out?commonFmtMinutes(r.minutes):(r.in?"Đang làm":"—"))+'</td>'
      +dtCell("Trạng thái",pill(r.st,r.tone),"dt-center")
      +dtActsCell([[open===r.name?"Thu gọn":"Chi tiết","common-att-detail",r.name,
        open===r.name?"gray":"tinted",open===r.name?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var foot='<tr>'+dtTotalName("người",rows.length,"Giờ đã chốt = ra ca − vào ca")
    +dtCell("Hình thức","—","dt-center")+dtCell("Vào ca","—","dt-center")
    +dtCell("Ra ca","—","dt-center")
    +'<td class="dt-num" data-label="Giờ làm" data-total="minutes"'
    +' data-total-format="hours">'
    +esc(commonFmtMinutes(rows.reduce(function(t,r){return t+r.minutes;},0)))
    +'</td>'+dtCell("Trạng thái","—","dt-center")
    +dtCell("Thao tác","","dt-actions")+'</tr>';
  h+=dtPanel("clock","green","Lịch & chấm công hôm nay · "+DEPTS[dk].name,
    pill(rows.length+" người","grey"),
    listSearchHTML("Tìm theo tên tài khoản…")
    +dtPagedWrap(dtTable("Bảng lịch và chấm công "+DEPTS[dk].name,
      [["Tài khoản","dt-left"],["Hình thức","dt-center"],["Vào ca","dt-center"],
       ["Ra ca","dt-center"],["Giờ làm"],["Trạng thái","dt-center"],["Thao tác"]],
      body,foot),"Chưa có ai ở mục này"));
  var cur=rows.filter(function(r){return r.name===open;})[0];
  if(cur) h+=ktDetailPanel(cur.name+" · "+cur.role,cur.st,[
    ["Tên tài khoản",cur.name],["Bộ phận",DEPTS[dk].name],
    ["Hình thức hôm nay",cur.mode],["Vào ca",cur.in||"Chưa vào ca"],
    ["Ra ca",cur.out||"Chưa ra ca"],
    ["Giờ làm",cur.out?commonFmtMinutes(cur.minutes)
      :(cur.in?"Đang làm, chưa chốt giờ":"0 giờ · thiếu lần nhấn chấm công")],
    ["Đăng ký ngày mai",cur.tomorrow],
    ["Ghi chú",cur.flag||"HCNS theo dõi chấm công mọi bộ phận"]]);
  return h;
};
document.addEventListener("click",function(e){
  if(e.target.closest("button,a,input,select,textarea,label")) return;
  var tr=e.target.closest("tr[data-common-att]");
  if(!tr) return;
  var name=tr.getAttribute("data-common-att");
  state.commonAttOpen=state.commonAttOpen===name?"":name;
  renderPreservingScroll();
});

/* ----- Cài đặt cá nhân dùng chung (19/12/2026): chỉ hai nhóm
   Thông tin cá nhân (panel hồ sơ gắn phía trên) và Bảo mật tài
   khoản. Thông báo, Lịch làm việc, Quy trình & Quy định ở Chung;
   Đăng xuất ở menu tài khoản; giao diện sáng thống nhất toàn hệ
   thống nên không có công tắc riêng tại đây. ----- */
CUSTOM.account=function(){
  return '<div class="panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("shield")+'</span>'
    +'<h3>Bảo mật tài khoản</h3></div>'
    +'<button type="button" class="func-row" data-act="form:pin" '
    +'data-arg="" data-label="Đổi PIN">'
    +'<span class="chip green">'+ic("key")+'</span>'
    +'<span class="fr-main"><b>Đổi PIN cá nhân</b>'
    +'<span>PIN 6 số dùng để đăng nhập app</span></span>'
    +'<span class="fr-chev">'+ic("chev","sm")+'</span></button></div>';
};

/* ----- 5 số chính: bổ sung Sale / Kho / Vận đơn / Ship ----- */
function commonAddKpi(key,make){
  var orig=DYNAMIC[key];
  if(!orig) return;
  DYNAMIC[key]=function(sc){
    var out=orig(sc);
    if(out&&out.kpis&&out.kpis.length===4) out.kpis=out.kpis.concat([make()]);
    return out;
  };
}
commonAddKpi("sale:trang-chu",function(){
  var u=unreadFor("sale");
  return ["bell","Thông báo chưa đọc",u+" <small>tin</small>",
    "Tin bộ phận & phạt",u?"warn":""];
});
commonAddKpi("kho:trang-chu",function(){
  var team=(state.ktRoster||[]).filter(function(p){
    return p.dept==="kho"&&p.in; });
  return ["users","Kho đang làm",team.length+" <small>người</small>",
    team.map(function(p){return p.name;}).join(" · "),"warn"];
});
commonAddKpi("vandon:tong-quan-dvvc",function(){
  var n=orderStats().unassigned;
  return ["route","Chưa gán ship",n+" <small>đơn</small>",
    "Đang đóng hàng và Chờ chuyển hàng",n?"warn":""];
});
var commonOrigShipOrders=CUSTOM.shipOrders;
CUSTOM.shipOrders=function(){
  var done=todayOrders().filter(function(o){
    return o.ship===MY_SHIP&&o.stage==="done"; });
  var held=done.reduce(function(t,o){return t+(o.codCollected||0);},0);
  var cod=Math.max(0,held-Math.min(held,state.codPaid[MY_SHIP]||0));
  var kpis=[
    ["receipt","Đơn của tôi",shipPool("mine").length+" <small>đơn</small>",MY_SHIP,""],
    ["box","Đang đóng hàng",shipPool("dong").length+" <small>đơn</small>","Giữ đơn được",""],
    ["truck","Chờ chuyển hàng",shipPool("cho").length+" <small>đơn</small>","Quét hoặc giữ đơn",""],
    ["check","Đã giao hôm nay",done.length+" <small>đơn</small>",MY_SHIP,""],
    ["wallet","COD đang giữ",fmtMoney(cod).replace("đ","<small>đ</small>"),
      "Nộp đủ trước 22:00",cod?"warn":""]
  ];
  return '<div class="kpi-grid admin-kpis">'+kpis.map(kpiHTML).join("")+'</div>'
    +commonOrigShipOrders();
};

/* ----- Menu phần chung + Quy trình & Quy định ----- */
Object.keys(DEPTS).forEach(function(dk){
  if(dk==="giamdoc") return; /* Giám đốc dùng chung menu Admin */
  var d=DEPTS[dk];
  d.groups.forEach(function(g){
    g[1].forEach(function(it){
      if(it[0]==="tai-khoan") it[1]="Cài đặt cá nhân";
    });
  });
  var chung=d.groups.filter(function(g){return g[0]==="Chung";})[0];
  if(!chung){ chung=["Chung",[],"file"]; d.groups.push(chung); }
  if(dk==="admin"){
    d.groups.forEach(function(g){
      if(g!==chung) g[1]=g[1].filter(function(it){
        return it[0]!=="thong-bao"; });
    });
    if(!chung[1].some(function(it){return it[0]==="thong-bao";}))
      chung[1].unshift(["thong-bao","Thông báo","bell"]);
  }
  var needAtt=["admin","kho","vandon","ship","ketoan","thungan",
    "quantri","mkt","shopee"].indexOf(dk)>=0;
  if(needAtt&&!chung[1].some(function(it){
      return it[0]==="lich-cham-cong"; })){
    var item=["lich-cham-cong","Lịch & chấm công","cal"], replaced=false;
    chung[1]=chung[1].map(function(it){
      if(it[0]==="lich-kho"){ replaced=true; return item; }
      return it;
    });
    if(!replaced){
      var at=chung[1].length;
      chung[1].forEach(function(it,i){
        if(it[0]==="thong-bao"&&at===chung[1].length) at=i;
      });
      chung[1].splice(at,0,item);
    }
    def(dk+":lich-cham-cong",{
      sub:"Lịch hôm nay, đăng ký ngày mai · giờ làm = ra ca − vào ca · thiếu 1 lần nhấn = 0 giờ",
      src:"demo",custom:"commonAtt"});
  }
  TITLES[dk+":lich-cham-cong"]="Lịch & chấm công";
  TITLES[dk+":tai-khoan"]="Cài đặt cá nhân";
  if(S[dk+":thong-bao"])
    S[dk+":thong-bao"].sub="Chỉ tin nhắn bộ phận và thông báo phạt";
  if(S[dk+":tai-khoan"])
    S[dk+":tai-khoan"].sub="Thông tin cá nhân và bảo mật tài khoản";
});
ADMIN_FUNC_DESC["thong-bao"]="Thông báo";
ADMIN_FUNC_DESC["lich-cham-cong"]="Lịch làm việc và chấm công của Admin";
Object.keys(RULES).forEach(function(dk){
  var r=RULES[dk];
  r.rules=r.rules.map(function(x){
    return x.indexOf("Thông báo hệ thống và lỗi nhân viên gộp")>=0
      ?"Thông báo chỉ gồm tin nhắn giữa các bộ phận và thông báo phạt; bấm Đã đọc tất cả để đánh dấu đã đọc."
      :x;
  });
  if(!r.rules.some(function(x){return x.indexOf("Đã đọc tất cả")>=0;}))
    r.rules.push("Thông báo chỉ gồm tin nhắn giữa các bộ phận và thông báo phạt; bấm Đã đọc tất cả để đánh dấu đã đọc.");
  if(!r.rules.some(function(x){return x.indexOf("0 giờ")>=0;}))
    r.rules.push("Lịch & chấm công: giờ làm = ra ca − vào ca; thiếu 1 lần nhấn vào hoặc ra ca là 0 giờ, không tính công.");
});

/* ----- Thao tác phần chung ----- */
function commonAct(kind,arg){
  var me=DEPTS[state.dept].user;
  if(kind==="common-notif-compose"){ commonCompose(""); return; }
  if(kind==="common-notif-reply"){ commonCompose(arg); return; }
  if(kind==="common-notif-read"){
    var p=String(arg).split("|"), list=commonNotifList(p[0]);
    var n=list[Number(p[1])];
    if(n) n.unread=false;
    state.notifUnread=unreadFor("admin");
    toast("ok","Đã đánh dấu đã đọc");
    renderPreservingScroll(); return;
  }
  if(kind==="common-notif-readall"){
    var count=0;
    commonNotifList(state.dept).forEach(function(n){
      if(n.unread){ n.unread=false; count++; }
    });
    state.notifUnread=unreadFor("admin");
    if(count) pushActivity(me,"Đã đọc tất cả thông báo",
      DEPTS[state.dept].name+" · "+count+" thông báo");
    toast("ok",count?"Đã đọc tất cả "+count+" thông báo"
      :"Không còn thông báo chưa đọc");
    renderPreservingScroll(); return;
  }
  if(kind==="common-att-detail"){
    state.commonAttOpen=state.commonAttOpen===arg?"":arg;
    renderPreservingScroll(); return;
  }
  var dk=commonAttDept(), key=dk+"|"+me;
  if(kind==="common-att-in"){
    state.commonAttIn[key]=nowTime();
    pushActivity(me,"Vào ca",DEPTS[dk].name+" · "+state.commonAttIn[key]);
    toast("ok",me+" đã vào ca lúc "+state.commonAttIn[key]);
    renderPreservingScroll(); return;
  }
  if(kind==="common-att-out"){
    openModal("Ra ca","Xác nhận ra ca hôm nay? Giờ làm = ra ca − vào ca.",
      "","Ra ca",function(){
        state.commonAttOut[key]=nowTime();
        closeModal();
        pushActivity(me,"Ra ca",DEPTS[dk].name+" · "+state.commonAttOut[key]);
        toast("ok",me+" đã ra ca lúc "+state.commonAttOut[key]);
        renderPreservingScroll();
      });
    return;
  }
  if(kind==="common-att-tomorrow"){
    state.commonAttTomorrow[key]=arg;
    pushActivity(me,"Đăng ký lịch ngày mai",arg);
    toast("ok","Ngày mai của "+me+": "+arg);
    renderPreservingScroll(); return;
  }
}
var commonOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind&&kind.indexOf("common-")===0){ commonAct(kind,arg); return; }
  commonOrigHandleAct(kind,arg,label,el);
};


/* ============================================================
   ĐỒNG BỘ DEMO THEO APP THẬT v3.171226.187 (17/12/2026)
   Chỉ sửa demo: mọi thao tác đổi state trong trang, không ghi
   app thật / POS / Sheets / database. Giữ nguyên các bộ phận
   demo mới: Kế toán, HCNS, Thu ngân, MKT Ads, Shopee, Quản trị
   & Tối ưu, Luồng kín, Cây vận hành.
   ============================================================ */
APP_VER="App nội bộ v3.171226.187";
/* Kho có nút quét nổi giữa tab bar như Ship */
DEPTS.kho.tabs=[["trang-chu","Trang chủ","grid"],["phieu-can","Phiếu cân","scale"],["FAB"],["nhap-hang","Nhập hàng","in"],["chuc-nang","Chức năng","list"]];
DEPTS.kho.fab=true;
/* Admin: tab chính Dữ liệu hệ thống */
DEPTS.admin.tabs=[["tong-quan","Trang chủ","grid"],["du-lieu-ket-noi","Dữ liệu","globe"],["van-don-giam-sat","Vận đơn","route"],["thong-bao","Thông báo","bell"],["chuc-nang","Chức năng","list"]];
DEPTS.giamdoc.tabs=DEPTS.admin.tabs;
