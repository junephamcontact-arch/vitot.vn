"use strict";
function setDept(dept){
  if(dept!==state.dept&&confirmLeaveSettings(function(){setDept(dept);})) return;
  /* Đổi vai đóng vai: thông báo nổi và hộp thoại của vai
     trước không dính sang vai mới; trạng thái dùng chung
     (khóa lịch, đơn từ…) vẫn phản hồi ngay ở màn vai mới */
  if(dept!==state.dept){
    var toastBox=document.getElementById("toasts");
    if(toastBox) toastBox.innerHTML="";
    if(typeof closeModal==="function") closeModal();
  }
  /* June đóng vai tài khoản trên thanh chuyển bộ phận:
     giữ nguyên màn đang xem nếu bộ phận kia cũng có màn đó,
     trạng thái dùng chung phản hồi ngay theo vai mới */
  var cur=state.screen;
  var lookup=(dept==="giamdoc"?"admin":dept)+":"+cur;
  var keep=cur==="chuc-nang"||!!S[lookup]
    ||DEPTS[dept].groups.some(function(g){
      return g[1].some(function(it){return it[0]===cur;});
    });
  /* Lần đầu sang bộ phận kia ở cùng màn: giữ ngữ cảnh đang xem.
     Đã từng xem màn đó ở bộ phận đích: về đúng chỗ cũ của vai đó. */
  var keptSaved=(dept!==state.dept&&keep
    &&!screenViewMemory[viewMemoryKey(dept,cur)])
    ?captureViewState():null;
  state.dept=dept;
  state.screen=keep?cur:DEPTS[dept].home;
  if(keep) DEPTS[dept].groups.forEach(function(g,gi){
    if(g[1].some(function(it){return it[0]===cur;}))
      state.navOpen[dept+":"+gi]=true;
  });
  document.querySelectorAll("[data-dept]").forEach(function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-dept")===dept?"true":"false"); });
  if(keptSaved) renderScreen({preserve:true,saved:keptSaved});
  else renderScreen();
}

/* ================= Màn chuyên biệt ================= */
var CUSTOM = {};
/* Màn có số liệu tính lại từ dữ liệu đơn dùng chung mỗi lần mở */
var DYNAMIC = {};

/* Admin gom theo bộ phận: ngoại lệ lên trước, mỗi bộ phận một khối */
var ADMIN_FUNC_DESC = {
  "tong-quan-sale":"Xếp hạng KPI và cả đội",
  "ke-hoach-kpi":"Kế hoạch KPI theo tháng / quý",
  "bao-cao-sale":"Báo cáo Sale",
  "lich-sale":"Lịch Sale",
  "giam-sat-cham-cong":"Trạng thái chấm công",
  "ca-chuan":"Hình thức mặc định",
  "loi-phat":"Mã lỗi & điểm thái độ",
  "danh-gia":"Đánh giá năng lực",
  "chuong-trinh-sale":"Chương trình gửi khách",
  "kho-so":"Phiếu cân, nhập, xuất, kiểm, chế biến, đề xuất · chỉ Admin/Giám đốc xóa phiếu kèm lý do",
  "de-xuat-nhap":"Đề xuất nhập Kho",
  "doi-soat-dvvc":"Đối soát đối tác",
  "van-don-giam-sat":"Giám sát ship",
  "nhan-vien-dang-lam":"Đang trong ca",
  "nhac-viec":"Nhắc việc",
  "nhan-su":"Nhân sự",
  "theo-doi":"Nhật ký thao tác",
  "thong-bao":"Thông báo",
  "cai-dat":"Cài đặt hệ thống",
  "quy-trinh-quy-dinh":"Quy trình làm việc và quy định làm việc"
};
function adminDeptBlocks(){
  var loi = state.adminNotifs.filter(function(n){return n.unread;});
  var st = orderStats();
  var weighWait = state.weighTickets.filter(function(x){return String(x.createdAt||"").slice(0,10)===new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"})&&x.lines.some(function(l){return l.st==="cho";});}).length;
  var suggWait = state.khoSuggests.filter(function(g){return g.status==="Chờ duyệt";});
  var reported = state.salePeople.filter(function(x){return x.today.reported;}).length;
  var teamToday = saleTeamToday();
  var chuaVao = SALE9.filter(function(n){return attStatus(n)[2]==="chua-vao";}).length;
  var chuaNop = state.salePeople.filter(function(x){return !x.today.reported;}).map(function(x){return x.name;});
  var tkSale = teamKpiScore();
  var nhacChuaXong = state.reminders.filter(function(r){return !r.done;}).length;
  return [
    {key:"sale",screen:"bo-phan-sale",group:0,title:"Sale",icon:"chart",color:"green",
     status:chuaNop.length?"warn":"ok",statusTxt:chuaNop.length?"Cần chú ý":"Ổn",
     metrics:[["Doanh thu bán hàng",fmtMoney(teamToday.rev),teamToday.orders+" đơn · lead "+teamToday.lead],
              ["Đơn lead mới",teamToday.newOrders+" đơn",pctTxt(teamToday.newOrders,teamToday.lead)+" trên "+teamToday.lead+" lead"],
              ["Đã nộp báo cáo",reported+"/9 Sale",chuaNop.length?"Chưa nộp: "+chuaNop.join(", "):"Đã nộp đủ 9/9"],
              ["KPI đội",pctTxt(tkSale.rev,tkSale.revT),fmtTr(tkSale.rev)+" / "+fmtTr(tkSale.revT)]],
     hl:chuaNop.length?[chuaNop.length+" Sale chưa nộp",chuaNop.join(", ")]
        :["Đã nộp đủ báo cáo hôm nay","9/9 Sale đã nộp"],
     note:"Doanh thu bán hàng "+fmtMoney(teamToday.rev)+" ("+teamToday.orders+" đơn, lead "+teamToday.lead+", đơn lead mới "+teamToday.newOrders+"), "+reported+"/9 Đã nộp báo cáo."},
    {key:"kho",screen:"bo-phan-kho",group:1,title:"Kho",icon:"box",color:"teal",
     status:"warn",statusTxt:"Cần chú ý",
     metrics:[["Phiếu cân chờ",weighWait+" phiếu","Chờ Kho cân"],["Cảnh báo tồn",invAlerts().length+" mặt hàng","Tôm sú hết hàng · cua thịt Y8 lệch tồn"],
              ["Lệch tồn","1 mặt hàng","Cua thịt Y8 lệch −0,5 kg"],["Đề xuất nhập chờ duyệt",suggWait.length+" đề xuất",suggWait.map(function(g){return g.by;}).filter(function(n,i,a){return a.indexOf(n)===i;}).join(", ")+" đề xuất"]],
     hl:["Kho cần xử lí trong ca","Mở Kho để xem phiếu cân, tồn và đề xuất nhập"],
     note:"Kho vận hành độc lập kiểm soát hàng hóa và số lượng dưới kho: tồn kho, phiếu cân, nhập / xuất / kiểm / chế biến và đối soát trừ kho. Cần xử lí tôm sú hết hàng, lệch tồn cua thịt Y8 và "+suggWait.length+" đề xuất nhập chờ duyệt của "+suggWait.map(function(g){return g.by;}).filter(function(n,i,a){return a.indexOf(n)===i;}).join(", ")+"."},
    {key:"giao-hang",screen:"bo-phan-giao-hang",group:2,title:"Giao hàng",icon:"truck",color:"blue",
     status:(st.unassigned||st.sentCod)?"warn":"ok",statusTxt:(st.unassigned||st.sentCod)?"Cần chú ý":"Ổn",
     metrics:[["Đang đóng hàng",st.dong+" đơn","Hồ chung Ship · chưa gán "+st.assignableDong+" đơn"],["Chờ chuyển hàng",st.cho+" đơn","Hồ chung Ship · chưa gán "+st.assignableCho+" đơn"],
              ["Đã thu tiền",fmtMoney(SNAP.collected),SNAP.collectedOrders+" đơn đã thu"],["Đơn đã hủy",SNAP.canceled+" đơn","Trong ngày snapshot"]],
     hl:["Đối soát COD trước 22:00","Mở Vận đơn · Ship để xử lí đơn và COD trong ngày"],
     note:"Pipeline FOOD từ 13/12: "+SNAP.moi+" Mới, "+SNAP.xacNhan+" Đã xác nhận chờ Kho đóng hàng, không còn Đang đóng hàng/Chờ chuyển hàng, "+SNAP.daGui+" Đã gửi hàng. COD chưa thu "+fmtMoney(SNAP.codUnpaidToday)+" — chốt trước 22:00."},
    {key:"nhan-su",screen:"bo-phan-nhan-su",group:3,title:"Nhân sự & Hệ thống",icon:"users",color:"purple",
     status:loi.length?"warn":"ok",statusTxt:loi.length?"Cần chú ý":"Ổn",
     metrics:[["Đang online",state.onlineUsers.length+" tài khoản",state.onlineUsers.map(function(o){return o.name;}).join(", ")],["Chưa vào ca",chuaVao+" Sale","Theo Giám sát chấm công hôm nay"],
              ["Thông báo chưa đọc",loi.length+" tin","Tin bộ phận và phạt · có Đã đọc tất cả"],["Nhắc việc chưa xong",nhacChuaXong+" việc","Giao cho June, Vận đơn, Kho và Sale"]],
     hl:["Nhân sự cần rà soát trong ngày","Mở HCNS để xem chấm công, nghỉ phép và lương"],
     note:"Thông báo chỉ gồm tin nhắn giữa các bộ phận và thông báo phạt, có Đã đọc tất cả; tài khoản đang online nằm trong Cài đặt."}
  ];
}
function deptMetricsHTML(b,wide){
  return '<div class="dept-metrics'+(wide?" wide":"")+'">'+b.metrics.map(function(m){
    return '<div class="dept-metric"><span class="dm-lbl">'+esc(m[0])+'</span><span class="dm-val">'+esc(m[1])+'</span>'
      +(m[2]?'<span class="dm-sub">'+String(m[2]).split(" · ").map(function(x){return '<span>'+esc(x)+'</span>';}).join("")+'</span>':"")+'</div>';
  }).join("")+'</div>';
}
function deptBlockHTML(b){
  return '<article class="dept-block" data-open-dept="'+esc(b.screen)+'">'
    +'<div class="dept-head"><span class="chip '+b.color+'">'+ic(b.icon)+'</span><h3>'+esc(navGroupLabel(b.title))+'</h3>'
    +'<span class="dept-status '+b.status+'"><span class="dot" aria-hidden="true"></span>'+esc(b.statusTxt)+'</span></div>'
    +deptMetricsHTML(b,false)
    +'<div class="dept-hl '+b.status+'">'+ic(b.status==="warn"?"alert":"check","sm")
    +'<div><b>'+esc(b.hl[0])+'</b><span>'+esc(b.hl[1])+'</span></div></div>'
    +'<div class="dept-foot"><button type="button" class="btn tinted sm" data-go="'+esc(b.screen)+'"><span class="btn-label">Mở bộ phận</span>'+ic("chev","sm")+'</button></div>'
    +'</article>';
}
CUSTOM.adminHome = function(){
  var st=orderStats();
  /* Tổng 4 luồng: snapshot Shopee/Online/Cửa hàng cộng luồng
     Sỉ mới (số demo) để khớp thẻ luồng và biểu đồ bên dưới */
  var siAgg=(typeof rev3Agg==="function")
    ?rev3Agg("2026-12-15","2026-12-15"):null;
  var siRev=siAgg?siAgg.wholesale.rev:0;
  var siOrders=siAgg?siAgg.wholesale.orders.reduce(
    function(t,n){return t+n;},0):0;
  var kpis = [
    ["money","Doanh thu hôm nay · gồm Sỉ demo",fmtMoney(SNAP.rev+siRev).replace("đ","<small>đ</small>"),(SNAP.revOrders+siOrders)+" đơn tính doanh thu · FOOD "+fmtMoney(SNAP.revFood)+" · STORE 1 "+fmtMoney(SNAP.revStore)+" · Sỉ demo "+fmtMoney(siRev),"","",""],
    ["receipt","Đơn Mới tồn",SNAP.moi+" <small>đơn</small>",fmtMoney(SNAP.moiSum)+" · pipeline FOOD từ 13/12","warn","",""],
    ["box","Đã xác nhận chờ Kho",SNAP.xacNhan+" <small>đơn</small>",fmtMoney(SNAP.xacNhanSum)+" · cũ nhất 14:00 hôm nay","warn","",""],
    ["truck","Đã gửi hàng",SNAP.daGui+" <small>đơn</small>",fmtMoney(SNAP.daGuiSum)+" · pipeline FOOD từ 13/12","","",""],
    ["wallet","COD chưa thu",fmtMoney(SNAP.codUnpaidToday).replace("đ","<small>đ</small>"),SNAP.codUnpaidTodayN+" đơn tạo hôm nay · đã giao chưa thu "+SNAP.codDeliveredUnpaidN+" đơn","warn","",""]
  ];
  var h = '<div class="kpi-grid admin-kpis">'+kpis.map(kpiHTML).join("")+'</div>';
  if(typeof rev3HomeHTML==="function") h+=rev3HomeHTML();
  h += '<div class="attention"><h3>'+ic("alert")+'Cần chú ý</h3><div class="rows">'
    +'<div class="row"><div class="r-main"><b>Xử lí đơn Mới đang tồn trong hôm nay</b><span>Ưu tiên đơn cũ nhất #251037 từ 17:43 14/12 · pipeline FOOD từ 13/12</span></div>'
    +'<div class="row-actions"><button type="button" class="btn tinted sm" data-go="tong-quan-sale"><span class="btn-label">Xem Sale</span></button></div></div>'
    +'<div class="row"><div class="r-main"><b>Chưa thu COD '+esc(fmtMoney(SNAP.codDeliveredUnpaid))+'</b><span>'+SNAP.codDeliveredUnpaidN+' đơn · lớn nhất #251098 COD 3.454.500đ · chốt trước 22:00</span></div>'
    +'<div class="row-actions"><button type="button" class="btn tinted sm" data-go="doi-soat-dvvc"><span class="btn-label">Đối soát</span></button></div></div>'
    +'</div></div>';
  h += '<div class="dept-grid">'+adminDeptBlocks().map(deptBlockHTML).join("")+'</div>';
  return h;
};
CUSTOM.adminDept = function(sc){
  var b = adminDeptBlocks().filter(function(x){return x.key===sc.deptKey;})[0];
  if(!b) return "";
  var items = DEPTS.admin.groups[b.group][1];
  var h = deptMetricsHTML(b,true);
  h += '<div class="insight"><h3>'+ic("star")+'Nhận định nhanh</h3><ul><li>'+esc(b.note)+'</li></ul></div>';
  h += '<div class="panel"><div class="panel-head"><span class="chip '+b.color+'">'+ic(b.icon)+'</span><h3>Chức năng · '+esc(navGroupLabel(b.title))+'</h3></div><div>';
  items.forEach(function(it){
    var badge = adminBadge(it[0]);
    var lbl=navLabel(it[0],it[1]);
    h += '<button type="button" class="func-row" data-go="'+esc(it[0])+'" data-rename="item" data-rename-key="'+esc(it[0])
      +'" data-rename-label="'+esc(lbl)+'">'
      +'<span class="chip '+b.color+'">'+ic(it[2])+'</span>'
      +'<span class="fr-main"><b>'+esc(lbl)+'</b><span>'+esc(it[0]==="cai-dat"&&isDirector()
        ?"Kết nối (tổng quan) · Vận hành (chỉ xem) · Cá nhân · Bảo mật, Phân quyền chỉ Admin"
        :(ADMIN_FUNC_DESC[it[0]]||""))+'</span></span>'
      +(badge?'<span class="bdg">'+badge+'</span>':"")
      +'<span class="fr-chev">'+ic("chev","sm")+'</span></button>';
  });
  return h + '</div></div>';
};
/* Quy trình & Quy định theo bộ phận: bấm mục trong menu/Chức năng
   là đọc ngay trong app, nội dung gọn theo đúng việc của bộ phận */
var RULES = {
  admin:{
    process:[
      ["Xem Tổng quan theo bộ phận","mở ngày bằng 5 số chính và mục Cần chú ý, bấm khối Sale / Kho / Giao hàng / Nhân sự & Hệ thống để vào chi tiết."],
      ["Xử lí bất thường trước","đơn Mới tồn lâu, COD chưa thu, tin bộ phận và thông báo phạt xử lí trong ngày, không để dồn qua hôm sau."],
      ["Duyệt và sửa có giữ vết","duyệt đề xuất nhập của Kho; sửa báo cáo Sale giữ vết sửa và báo Sale, KPI tính lại."],
      ["Theo dõi người và quyền","nhân sự và nhật ký ở menu Nhân sự & Hệ thống; phân quyền, tài khoản đang online và cấp PIN tạm ở Cài đặt."],
      ["Chốt cuối ngày","đối soát COD, kiểm tra đơn chờ xử lí và nhắc việc chưa xong trước khi kết thúc ca."]
    ],
    rules:[
      "Admin giữ toàn bộ quyền, kể cả quyền mới sau này; quyền bộ phận khác chỉ mở đúng việc của bộ phận đó.",
      "Giám đốc nhìn thấy toàn bộ như Admin, trừ Cài đặt: Bảo mật, Phân quyền chỉ Admin thấy đầy đủ; Giám đốc xem tổng quan Kết nối, chỉ xem Vận hành và dùng Cá nhân của mình.",
      "Thao tác ảnh hưởng số liệu cần hiện rõ đối tượng và số kết quả trước khi xác nhận.",
      "Thao tác phá hủy hoặc của Admin cần lý do và nhập lại PIN; không xóa cứng, dữ liệu đã xóa vẫn giữ vết để đối soát.",
      "Thông báo hệ thống và lỗi nhân viên gộp một nơi để xử lí, không rải nhiều màn.",
      "Tài khoản đang online chỉ Admin thấy, nằm trong Cài đặt mục Bảo mật.",
      "Mọi thông báo, nhật ký thao tác, thẻ đơn và phiếu đều hiện tên tài khoản người thực hiện / liên quan để truy tìm khi cần; tìm kiếm lọc được theo tên tài khoản."
    ]
  },
  sale:{
    process:[
      ["Vào ca và xem việc hôm nay","chấm vào ca, xem lịch làm, KPI và nhắc việc của mình ở Trang chủ."],
      ["Tư vấn và chốt đơn","trả lời khách, tạo đơn, theo dõi đơn Mới của mình không để tồn lâu; gửi chương trình Sale cho khách khi cần."],
      ["Tạo phiếu cân khi cần cân hàng","phiếu nhiều sản phẩm, mỗi dòng ghi ghi chú cho Kho; Kho cân xong nghe báo rồi xác nhận lấy theo từng dòng, gắn mã đơn."],
      ["Đăng ký lịch làm","Admin mở đăng kí lịch thì bấm ô ngày để đăng ký Offline / Online / Parttime / Nghỉ."],
      ["Nộp báo cáo ngày","nộp trước 21:00; sai thì sửa trực tiếp trên báo cáo đã có, không cộng dồn."]
    ],
    rules:[
      "Giờ làm = giờ ra ca − giờ vào ca, nghỉ trưa tính trọn; thiếu 1 lần nhấn vào hoặc ra ca là 0 giờ, không tính công.",
      "Xác nhận lấy hàng cân dòng nào thì trừ kho dòng đó, gắn mã đơn để đối soát không trừ hai lần.",
      "Chỉ xem KPI, lỗi và điểm thái độ của chính mình; việc Kho và Giao hàng không thuộc menu Sale.",
      "Quên PIN thì báo Admin cấp PIN tạm dùng một lần, đăng nhập xong đổi PIN mới ngay.",
      "Phiếu cân ghi tên tài khoản Sale tạo phiếu và người Kho cân để truy tìm khi cần."
    ]
  },
  kho:{
    process:[
      ["Kiểm tồn đầu ca","xem cảnh báo hết hàng và lệch tồn; mặt hàng lệch cần giải trình trong ngày."],
      ["Cân hàng cho Sale","nghe báo có phiếu chờ cân, bấm Cân + chụp ảnh là cân và chụp luôn, ghi số kg thực tế 2 số thập phân; phiếu chờ lâu nhất ở đầu, cân xong Sale nghe báo để xác nhận lấy."],
      ["Nhập hàng","tạo phiếu nhập đúng sản phẩm và số lượng, kèm ảnh chụp rồi mới lưu được; hàng hết thì đề xuất nhập gửi Admin duyệt."],
      ["Xuất hàng và chế biến","xuất theo nhu cầu hoặc sang chế biến bằng phiếu xuất, kèm ảnh chụp rồi mới lưu được; chỉ chế biến khi phiếu sang chế biến còn tồn, phần dư còn dùng ghi riêng."],
      ["Kiểm kê và đối soát trừ kho","kiểm tồn thực tế, quét đối soát hàng hóa trong phiên; Kho chốt phiên xong hệ thống mới tạo phiếu xuất trừ kho."]
    ],
    rules:[
      "Kho vận hành độc lập với mục tiêu chính là kiểm soát được hàng hóa và số lượng dưới kho; Kho không xử lí trạng thái đơn.",
      "Mọi phiếu nhập / xuất / kiểm / cân / chế biến đều ghi tên tài khoản người tạo và người thực hiện để truy tìm khi cần.",
      "Trong lúc quét / kiểm đối soát không trừ kho gì; chỉ khi chính Kho chốt phiên mới trừ, không trừ tự động ngoài ý Kho.",
      "Dòng không khớp sản phẩm kho chuyển hàng chờ Admin xử lí, chưa trừ kho.",
      "Sản phẩm cần có sẵn trong danh mục mới nhập được; nhân viên không tự tạo sản phẩm, thiếu thì báo quản lí.",
      "Phần dư chế biến còn dùng ghi riêng, không gộp vào hao hụt; hàng hủy kèm ảnh + lý do.",
      "Kho không tự xóa bất kỳ phiếu / thẻ nào (phiếu cân, nhập, xuất, kiểm, chế biến, đề xuất); cần xóa thì báo Admin, chỉ Admin mới xóa được, xóa kèm lý do và ghi nhật ký tên tài khoản Admin."
    ]
  },
  vandon:{
    process:[
      ["Theo dõi hồ đơn","xem đơn Đang đóng hàng và Chờ chuyển hàng; đơn đang đóng đã điều phối trước được, không phải chờ đóng xong."],
      ["Điều phối ship theo tuyến","chọn một loạt đơn bằng ô chọn trên thẻ, xem địa chỉ và ghi chú để gom tuyến, rồi bấm Gán ship hàng loạt cho ship nhà."],
      ["Giám sát ship","theo dõi kết quả Đã nhận / Hủy / Hoàn / Hoàn 1 phần của từng ship, bấm vào số để xem chi tiết đơn và khách."],
      ["Đối soát COD","theo dõi COD chưa thu, nhắc ship nộp đủ trước 22:00, đơn đã giao chưa thu tiền xử lí trong ngày."],
      ["Xuất báo cáo khi cần","xuất Excel bảng giám sát ship theo kỳ đã chọn để đối soát nhanh."]
    ],
    rules:[
      "Giao diện này chỉ làm việc với ship nhà, không book đối tác ngoài tại màn điều phối.",
      "COD nộp đủ 100% theo bill trước 22:00 cùng ngày; phí ship trả riêng, không trừ vào COD.",
      "Phí báo khách và chi phí book thực tế là hai khoản riêng, không tự sửa phí đã báo khách.",
      "Vận đơn không in đơn nữa; bill duy nhất do Kho in và để vào gói cho khách.",
      "Đơn chờ xử lí phối hợp Sale và ship xử lí trong hôm nay, không để tồn qua ngày.",
      "Mọi lần gán, đổi, hủy gán đều ghi tên tài khoản Vận đơn thực hiện và ship nhận đơn để truy tìm khi cần."
    ]
  },
  ship:{
    process:[
      ["Nhận đơn","giữ/quét/chụp ở Đang đóng hàng/Chờ chuyển hàng; Kho chuyển Đã gửi hàng mới hiện 4 nút kết quả."],
      ["Xếp đơn theo chuyến","ở Đơn của tôi, kéo tay cầm 6 chấm hoặc bấm mũi tên lên / xuống để xếp thứ tự giao."],
      ["Giao hàng","đọc địa chỉ và ghi chú đầy đủ trên thẻ, bấm SĐT xanh để gọi khách; COD cần thu 0đ là khách đã thanh toán, không thu tiền."],
      ["Ghi kết quả","chọn Đã nhận / Hủy / Hoàn / Hoàn 1 phần; Hủy, Hoàn và Hoàn 1 phần nhập lý do."],
      ["Nộp COD và đối soát Ví tiền","nộp đủ COD trước 22:00, mở Ví tiền xem đơn đã giao Hôm nay / Hôm qua để đối soát; chụp ảnh bill lưu trong ngày ở Ảnh bill."]
    ],
    rules:[
      "Đơn giữ chưa chụp ảnh đơn hàng thì chưa bấm được nút kết quả nào; quét QR nhận trực tiếp thì không cần chụp.",
      "Hủy giữ bằng icon × ở Đơn của tôi, đơn quay về Chờ chuyển hàng.",
      "Nộp đủ 100% COD theo bill trước 22:00 cùng ngày; phí ship trả riêng, không trừ vào COD.",
      "Ảnh bill gắn mã đơn, lưu 7 ngày rồi tự xóa.",
      "Không tìm thấy đơn khi quét mã thì báo Admin, không tự ghi kết quả cho đơn khác.",
      "Thẻ đơn hiện tên tài khoản ship giữ đơn và người gán đơn để truy tìm khi cần."
    ]
  }
};
function rulesDataFor(dept){
  if(!state.rulesData) state.rulesData=JSON.parse(JSON.stringify(RULES));
  if(!state.rulesData[dept]) state.rulesData[dept]={process:[],rules:[]};
  return state.rulesData[dept];
}
function rulesViewDept(){
  return isAdminLike()?(state.rulesDept||"admin"):state.dept;
}
CUSTOM.rules=function(){
  var isAdmin=isAdminLike();
  var canViewAll=isAdminLike();
  var viewDept=rulesViewDept();
  var d=DEPTS[viewDept], r=rulesDataFor(viewDept);
  var h="";
  if(canViewAll){
    h+='<div class="filter-row" role="group" aria-label="Chọn bộ phận để xem quy trình và quy định">'
      +Object.keys(DEPTS).filter(function(k){return k!=="giamdoc";}).map(function(k){
        return '<button type="button" class="fchip" data-rules-dept="'+k+'" aria-pressed="'+(viewDept===k)+'">'+esc(DEPTS[k].name)+'</button>';
      }).join("")+'</div>'
      +'';
  }
  function itemActs(kind,i,label){
    if(!isAdmin) return "";
    return '<span class="rule-acts">'
      +'<button type="button" class="btn tinted sm icon-only" data-act="rules-edit" data-arg="'+kind+'|'+i+'" aria-label="Sửa '+esc(label)+'" title="Sửa">'+ic("edit","sm")+'</button>'
      +'<button type="button" class="btn danger-tinted sm icon-only" data-act="rules-del" data-arg="'+kind+'|'+i+'" aria-label="Xóa '+esc(label)+'" title="Xóa">'+ic("trash","sm")+'</button>'
      +'</span>';
  }
  h+='<div class="cards rules-grid">';
  h+='<article class="card rule-card"><div class="rule-head"><span class="chip green">'+ic("route")+'</span>'
    +'<h3>Quy trình · '+esc(d.name)+'</h3>'
    +(isAdmin?actBtn(["Thêm bước","rules-add","process","primary","plus"],true):"")
    +'</div><p class="rule-sub">Các bước làm việc theo đúng thứ tự trong ca.</p>';
  if(r.process.length){
    h+='<ol class="rule-steps">'+r.process.map(function(st,i){
      return '<li><span class="rule-no" aria-hidden="true">'+(i+1)+'</span><span class="rule-text"><b>'+esc(st[0])+':</b> '+esc(st[1])+'</span>'
        +itemActs("process",i,"bước "+st[0])+'</li>';
    }).join("")+'</ol>';
  }else{
    h+='<div class="empty"><b>Chưa có bước quy trình nào</b><p>'+(isAdmin?"Bấm Thêm bước để bổ sung quy trình cho "+esc(d.name)+".":"June (Admin) chưa bổ sung quy trình cho bộ phận này.")+'</p></div>';
  }
  h+='</article>';
  h+='<article class="card rule-card"><div class="rule-head"><span class="chip orange">'+ic("shield")+'</span>'
    +'<h3>Quy định · '+esc(d.name)+'</h3>'
    +(isAdmin?actBtn(["Thêm quy định","rules-add","rules","primary","plus"],true):"")
    +'</div><p class="rule-sub">Quy định khi làm việc trong bộ phận.</p>';
  if(r.rules.length){
    h+='<ul class="rule-list">'+r.rules.map(function(x,i){
      return '<li><span class="rule-dot" aria-hidden="true"></span><span class="rule-text">'+esc(x)+'</span>'
        +itemActs("rules",i,"quy định")+'</li>';
    }).join("")+'</ul>';
  }else{
    h+='<div class="empty"><b>Chưa có quy định nào</b><p>'+(isAdmin?"Bấm Thêm quy định để bổ sung cho "+esc(d.name)+".":"June (Admin) chưa bổ sung quy định cho bộ phận này.")+'</p></div>';
  }
  h+='</article>';
  return h+'</div>';
};
/* Admin bổ sung Quy trình & Quy định theo từng bộ phận:
   thêm / sửa / xóa mục, nhân viên các bộ phận chỉ xem phần của mình */
function openRuleForm(kind,index){
  if(!isAdminLike()) return;
  var viewDept=rulesViewDept(), d=DEPTS[viewDept], r=rulesDataFor(viewDept);
  var isProcess=kind==="process";
  var editing=index!=null&&index>=0;
  var cur=editing?(isProcess?r.process[index]:r.rules[index]):null;
  if(editing&&cur==null) return;
  var title=(editing?"Sửa ":"Thêm ")+(isProcess?"bước quy trình":"quy định")+" · "+d.name;
  var body=isProcess
    ?fieldHTML(["ruleTitle","Tên bước","text",editing?cur[0]:"","Ví dụ: Nhận đơn và đóng hàng",1])
      +fieldHTML(["ruleBody","Nội dung bước","textarea",editing?cur[1]:"","Mô tả gọn cách làm bước này",1])
    :fieldHTML(["ruleBody","Nội dung quy định","textarea",editing?cur:"","Nhập quy định, viết gọn một ý",1]);
  /* fieldHTML textarea không nhận giá trị sẵn qua tham số placeholder,
     nên điền lại sau khi mở hộp thoại */
  openModal(title,isProcess?"Quy trình làm việc của "+d.name:"Quy định làm việc của "+d.name,
    body,editing?"Lưu thay đổi":"Thêm mục",function(){
      var titleEl=$("f_ruleTitle"), bodyEl=$("f_ruleBody");
      var titleVal=titleEl?titleEl.value.trim():"";
      var bodyVal=bodyEl?bodyEl.value.trim():"";
      if((isProcess&&!titleVal)||!bodyVal){
        toast("err","Chưa đủ nội dung, kiểm tra lại các ô còn trống"); return;
      }
      if(isProcess){
        if(editing) r.process[index]=[titleVal,bodyVal];
        else r.process.push([titleVal,bodyVal]);
      }else{
        if(editing) r.rules[index]=bodyVal;
        else r.rules.push(bodyVal);
      }
      closeModal();
      if(viewDept!=="admin") pushNotif(viewDept,"he-thong",DEPTS[state.dept].user+" ("+DEPTS[state.dept].role+") cập nhật Quy trình & Quy định",
        DEPTS[state.dept].user+" vừa "+(editing?"sửa":"thêm")+" "+(isProcess?"bước quy trình":"quy định")+" cho "+d.name);
      pushActivity(DEPTS[state.dept].user,(editing?"Sửa ":"Thêm ")+(isProcess?"bước quy trình":"quy định")+" của "+d.name,"");
      toast("ok",(editing?"Đã sửa ":"Đã thêm ")+(isProcess?"bước quy trình":"quy định")+" cho "+d.name);
      renderPreservingScroll();
    });
  var bodyEl2=$("f_ruleBody");
  if(bodyEl2&&editing) bodyEl2.value=isProcess?cur[1]:cur;
}
function openRuleDelete(kind,index){
  if(!isAdminLike()) return;
  var viewDept=rulesViewDept(), d=DEPTS[viewDept], r=rulesDataFor(viewDept);
  var isProcess=kind==="process";
  var cur=isProcess?r.process[index]:r.rules[index];
  if(cur==null) return;
  var label=isProcess?cur[0]:cur;
  openModal("Xóa "+(isProcess?"bước quy trình":"quy định")+" · "+d.name,
    "Mục này sẽ bị xóa khỏi phần "+d.name+" xem trong app.",
    '<div class="d-row"><span>'+(isProcess?"Bước":"Quy định")+'</span><b>'+esc(label)+'</b></div>',
    "Xóa mục",function(){
      if(isProcess) r.process.splice(index,1);
      else r.rules.splice(index,1);
      closeModal();
      if(viewDept!=="admin") pushNotif(viewDept,"he-thong",DEPTS[state.dept].user+" ("+DEPTS[state.dept].role+") cập nhật Quy trình & Quy định",
        DEPTS[state.dept].user+" vừa xóa một "+(isProcess?"bước quy trình":"quy định")+" của "+d.name);
      pushActivity(DEPTS[state.dept].user,"Xóa một "+(isProcess?"bước quy trình":"quy định")+" của "+d.name,label);
      toast("ok","Đã xóa "+(isProcess?"bước quy trình":"quy định")+" của "+d.name);
      renderPreservingScroll();
    });
}
CUSTOM.saleRank = function(){
  var rows=[["Vũ Thùy Linh","21 đơn", "18,4 tr",92],["Lê Thị Tâm","15 đơn","11,6 tr",74],
            ["Giang Ngọc Bích","13 đơn","9,1 tr",63],["Nguyễn Thị Thanh Trúc","14 đơn","8,7 tr",60],["Hoàng Thị Quỳnh","5 đơn","3,1 tr",28]];
  var h='<div class="bento"><div class="panel"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>Xếp hạng KPI</h3></div>';
  rows.forEach(function(r,i){ h+='<div class="rank'+(i===0?" top":"")+'"><span class="no">'+(i+1)+'</span><div class="r-main"><b>'+esc(r[0])+'</b><span>'+esc(r[1])+'</span><span class="prog"><i style="width:'+r[3]+'%"></i></span></div><div class="r-amt">'+esc(r[2])+'</div></div>'; });
  h+='</div><div class="panel"><div class="panel-head"><span class="chip blue">'+ic("users")+'</span><h3>KPI cả đội</h3></div><div class="rows">'
    +rowHTML({t:"Doanh thu đội hôm nay",s:"21 đơn đã chốt",amt:"8.829.329đ",badge:["Hôm nay","green"],acts:[]})
    +rowHTML({t:"Lead",s:"65 đơn lead mới",amt:"265 lead",badge:["Hôm nay","blue"],acts:[]})
    +rowHTML({t:"Tiến độ KPI của đội",s:"Kế hoạch tháng này",amt:"69%",prog:69,acts:[["Kế hoạch KPI","go","admin:ke-hoach-kpi","gray","target"]]})
    +'</div></div></div>';
  return h;
};
CUSTOM.saleSchedule = function(){
  var days=["T2 15/12","T3 16/12","T4 17/12","T5 18/12","T6 19/12","T7 20/12","CN 21/12"];
  var h='<div class="panel"><div class="panel-head" style="margin-bottom:0"><span class="chip green">'+ic("cal")+'</span><h3>Lịch tuần này</h3></div></div>'
    +'<div class="cards" data-paged>';
  SALE9.forEach(function(n,i){
    var today=["Offline","Offline","Online","Online","Online","Offline","Offline","Online","Offline"][i];
    h+=cardHTML({t:n,s:days.map(function(d,j){return d.split(" ")[0]+": "+(j===6?"Nghỉ":(j%3===i%3?"Online":"Offline"));}).join(" · "),
      badge:[today,today==="Online"?"blue":"green"],acts:[["Sửa đăng ký","form:schedule-edit","tinted","edit"]]});
  });
  return h+'</div>';
};
CUSTOM.attendance = function(){
  var data=[
    ["Vũ Thùy Linh","Offline","Offline","08:02","—","dang-lam","Đang làm","green"],
    ["Giang Ngọc Bích","Offline","Offline","08:05","—","dang-lam","Đang làm","green"],
    ["Nguyễn Thị Thanh Trúc","Online","Online","09:01","—","dang-lam","Đang làm","green"],
    ["Hoàng Thị Quỳnh","Online","Online","09:00","—","dang-lam","Đang làm","green"],
    ["Lê Thị Tâm","Online","Online","08:00","—","dang-lam","Đang làm","green"],
    ["Hà Thị Kim","Offline","Nghỉ phép","—","—","nghi","Nghỉ","grey"],
    ["Nguyễn Thị Mai Phương","Offline","Offline","—","—","chua-vao","Chưa vào ca","amber"],
    ["Bùi Ngọc Trúc Linh","Online","Online","14:01","18:02","hoan-thanh","Đã hoàn thành","blue"],
    ["Mai Thị Viện","Offline","Nghỉ","—","—","nghi","Nghỉ","grey"]
  ];
  var h='<div class="filter-row" role="group" aria-label="Lọc chấm công">'
    +[["all","Tất cả"],["dang-lam","Đang làm"],["chua-vao","Chưa vào ca"],["hoan-thanh","Đã hoàn thành"],["nghi","Nghỉ"]].map(function(f,i){
      return '<button type="button" class="fchip" data-filter="'+f[0]+'" aria-pressed="'+(i===0)+'">'+f[1]+'</button>';}).join("")+'</div>';
  h+='<div class="panel"><div class="panel-head" style="margin-bottom:0"><span class="chip green">'+ic("clock")+'</span><h3>Ngày xem: 15/12/2026</h3></div></div>'
    +'<div class="cards" data-paged data-filter="all">';
  data.forEach(function(r){
    var acts=[];
    if(r[3]!=="—") acts.push(["Xóa lượt vào","confirm-del","lượt vào ca của "+r[0],"danger-tinted","trash"]);
    if(r[4]!=="—") acts.push(["Xóa lượt ra","confirm-del","lượt ra ca của "+r[0],"danger-tinted","trash"]);
    h+=cardHTML({t:r[0],s:"Mặc định "+r[1]+" · hôm nay "+r[2]+" · vào "+r[3]+" · ra "+r[4],badge:[r[6],r[7]],cat:r[5],acts:acts});
  });
  return h+'<div class="empty" data-empty hidden><b>Chưa có ai</b><p>Không có nhân viên ở trạng thái này.</p></div></div>';
};
CUSTOM.penalty = function(){
  var h='<div class="bento"><div class="panel"><div class="panel-head"><span class="chip red">'+ic("alert")+'</span><h3>Lỗi L01–L19</h3></div><div class="rows">';
  for(var i=1;i<=19;i++){
    var code="L"+(i<10?"0":"")+i, count=(i*7)%5;
      h+=rowHTML({t:"Lỗi "+code,s:count?count+" lượt trong tháng · June (Admin) ghi":"Chưa ghi nhận lượt nào",amt:count?count+" lượt":"0",
      badge:count?["Có lỗi","amber"]:["Sạch","green"],acts:count?[["Ghi lỗi","form:penalty","tinted","edit"]]:[["Ghi lỗi","form:penalty","gray","plus"]]});
  }
  h+='</div></div><div><div class="panel"><div class="panel-head"><span class="chip orange">'+ic("star")+'</span><h3>Chấm thái độ 4 mục</h3></div><div class="rows">'
    +["Thái độ với khách","Tuân thủ quy trình","Phối hợp đội","Chủ động báo cáo"].map(function(m){
      return rowHTML({t:m,s:"June (Admin) chấm theo kỳ cho từng Sale",acts:[["Chấm điểm","form:attitude","tinted","star"]]});}).join("")
    +'</div></div><div class="insight"><h3>'+ic("alert")+'Thang xử lí</h3><ul><li>Nhắc nhở trước, tái phạm mới phạt tiền theo quy định.</li><li>Sale chỉ thấy lỗi và điểm của chính mình.</li></ul></div></div></div>';
  return h;
};
function promoThumbHTML(p){
  var src="",fileId=p.photoFileId||"";
  if(!fileId&&p.photoUrl){
    var m=String(p.photoUrl).match(/\/d\/([\w-]{4,200})/)
      ||String(p.photoUrl).match(/[?&]id=([\w-]{4,200})/);
    if(m&&/drive\.google\.com|docs\.google\.com/.test(p.photoUrl))
      fileId=m[1];
  }
  if(fileId)src="/api/legacy/photo-file?kind=sale-promo&fileId="
    +encodeURIComponent(fileId)+"&size=thumb";
  else if(p.photoUrl)src=String(p.photoUrl);
  var fallback='<span>VITOT FOOD</span><b>'+esc(fmtMoney(p.salePrice))
    +' <s>'+esc(fmtMoney(p.price))+'</s></b>';
  if(!src)return '<div class="promo-thumb" role="img" aria-label="'
    +esc("Chưa có ảnh · "+p.name)+'">'+fallback+'</div>';
  /* Ảnh cột Ảnh là nút thật: bấm/chạm/Enter mở viewer dùng chung
     ở bản size=view (rõ nét), đóng X/nền/Esc, giữ vị trí danh sách.
     Nút Tải ảnh/Sao chép/Chia sẻ ở cột Thao tác giữ nguyên. */
  return '<button type="button" class="promo-thumb has-img promo-thumb-view" '
    +'data-vt-photo data-vt-photo-kind="sale-promo" '
    +'data-vt-photo-file="'+esc(fileId)+'" '
    +'data-vt-photo-src="'+esc(fileId?"":src)+'" '
    +'data-vt-photo-url="'+esc(p.photoUrl||"")+'" '
    +'data-vt-photo-title="'+esc("Ảnh chương trình "+p.name)+'" '
    +'data-vt-photo-sub="'+esc((p.by||"")+" đăng · "+(p.status||""))+'" '
    +'aria-label="'+esc("Xem ảnh chương trình "+p.name)+'" '
    +'title="Bấm để xem ảnh phóng to"><img src="'+esc(src)
    +'" alt="'+esc("Ảnh chương trình "+p.name)
    +'" loading="lazy" decoding="async" '
    +'onerror="this.parentNode.classList.remove(\'has-img\');this.remove()">'
    +fallback+'</button>';
}
function promoTable(manage){
  /* June duyệt 22:14 01/01/2027: Đang chạy lên đầu (mới hơn
     trước), Sắp chạy tiếp, Đã kết thúc chìm cuối và mờ dòng.
     Giữ index gốc để Sửa/Kết thúc/Xóa không nhầm chương trình. */
  var promoToday=(function(){var d=new Date();
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")
      +"-"+String(d.getDate()).padStart(2,"0");})();
  function promoEffStatus(p){
    if(p.status==="Đã kết thúc"||(p.to&&p.to<promoToday))
      return "Đã kết thúc";
    if(p.from&&p.from>promoToday)return "Sắp chạy";
    return "Đang chạy";
  }
  var promoOrdered=(state.promos||[]).map(function(p,i){
    return {p:p,i:i,st:promoEffStatus(p)};
  }).sort(function(a,b){
    var rank={"Đang chạy":0,"Sắp chạy":1,"Đã kết thúc":2};
    if(rank[a.st]!==rank[b.st])return rank[a.st]-rank[b.st];
    var fa=String(a.p.from||""),fb=String(b.p.from||"");
    if(fa!==fb)return fb.localeCompare(fa);
    var ta=String(a.p.to||""),tb=String(b.p.to||"");
    if(ta!==tb)return tb.localeCompare(ta);
    return a.i-b.i;
  });
  var rows=promoOrdered.map(function(x){
    var p=x.p,i=x.i,effStatus=x.st;
    var discount=p.price?Math.round((1-p.salePrice/p.price)*100):0;
    var acts=manage
      ?[["Sửa chương trình "+p.name,"form:promo",String(i),"tinted","edit","icon"]]
        .concat(effStatus!=="Đã kết thúc"
          ?[["Kết thúc","promo-end",String(i),"gray","flag"]]:[])
        .concat([["Xóa chương trình "+p.name,"promo-del",String(i),"danger-tinted","trash"]])
      :[["Tải ảnh","promo-download",p.name,"primary","download"],
        ["Sao chép","promo-copy",p.name,"tinted","copy"],
        ["Chia sẻ","promo-share",p.name,"gray","share"]];
    return '<tr'+(effStatus==="Đã kết thúc"?' class="promo-ended"':"")
      +' data-search="'+esc(p.name+" "+p.by+" "+effStatus+" "+p.img)
      +'" data-discount="'+discount+'">'
      +dtNameCell("Chương trình",p.name,
        p.by+" đăng"+(p.note?" · "+p.note:"")+" · "+p.img)
      +dtCell("Ảnh",promoThumbHTML(p),"dt-left")
      +dtCell("Giá thường",'<s>'+esc(fmtMoney(p.price))+'</s>',"dt-num")
      +dtCell("Giá KM",esc(fmtMoney(p.salePrice)),"dt-rev")
      +dtCell("Giảm",discount+"%","dt-num")
      +dtCell("Thời gian",esc(p.from.split("-").reverse().join("/"))
        +" – "+esc(p.to.split("-").reverse().join("/"))
        ,"dt-time dt-wrap")
      +dtCell("Trạng thái",pill(effStatus,
        effStatus==="Đang chạy"?"green":effStatus==="Sắp chạy"?"blue":"grey"),"dt-center")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  var table=dtTable("Bảng chương trình Sale",
    [["Chương trình","dt-left"],["Ảnh","dt-left"],["Giá thường"],
     ["Giá KM"],["Giảm"],["Thời gian"],["Trạng thái","dt-center"],["Thao tác"]],
    rows,
    '<tr>'+dtTotalName("chương trình",state.promos.length,"Cộng các dòng đang hiện")
    +dtCell("Ảnh","—","dt-left muted")
    +dtCell("Giá thường","—","dt-num")
    +dtCell("Giá KM","—","dt-num")
    +'<td class="dt-num" data-label="Giảm" data-total-avg="discount" data-total-format="pct1">'
    +(state.promos.length?dtDec(state.promos.reduce(function(t,p){
        return t+(p.price?(1-p.salePrice/p.price)*100:0);},0)/state.promos.length)+"%":"—")
    +'</td>'
     +dtCell("Thời gian","—","dt-time muted")
    +'<td class="dt-center" data-label="Trạng thái"><span class="pill green">'
    +promoOrdered.filter(function(x){return x.st==="Đang chạy";}).length
    +' đang chạy</span></td>'
    +dtCell("Thao tác","","dt-actions")+'</tr>');
  return dtPanel("img","purple","Chương trình Sale",
      pill(state.promos.length+" chương trình","grey"),
      listSearchHTML("Tìm chương trình, tên tài khoản người đăng…")
      +dtPagedWrap(table,"Chưa có chương trình nào"));
}
CUSTOM.promoAdmin=function(){
  return '<div class="row-actions" style="margin-bottom:10px">'+actBtn(["Thêm chương trình","form:promo","Thêm chương trình Sale","primary","plus"])+'</div>'+promoTable(true);
};
CUSTOM.promoSale=function(){ return promoTable(false); };
/* Chi tiết đơn dùng chung cho giám sát ship và tổng quan ĐVVC:
   mã đơn, khách, SĐT gọi được, địa chỉ đầy đủ, sản phẩm, ghi chú,
   kết quả, COD và phí book. */
var ORDER_CUSTOMERS=["Chị Thu Hằng","Anh Quốc Bảo","Chị Ngọc Mai","Anh Văn Đức","Chị Hồng Nhung","Anh Minh Quân","Chị Khánh Ly","Anh Đức Anh","Chị Mai Phương","Anh Hoàng Nam","Chị Phương Anh","Anh Tuấn Kiệt","Chị Bảo Châu","Anh Gia Huy","Chị Thảo Nguyên","Anh Nhật Minh","Chị Vân Anh","Anh Khắc Duy","Chị Diệu Linh","Anh Thành Công"];
var ORDER_ADDRESSES=[
  "Số 12 phố Hàng Bạc, phường Hàng Bạc, quận Hoàn Kiếm, Hà Nội",
  "Ngõ 45 phố Huế, phường Phạm Đình Hổ, quận Hai Bà Trưng, Hà Nội",
  "Số 78 phố Bạch Mai, phường Cầu Dền, quận Hai Bà Trưng, Hà Nội",
  "Số 210 phố Kim Mã, phường Kim Mã, quận Ba Đình, Hà Nội",
  "Tòa C, chung cư An Bình, phường Cổ Nhuế 1, quận Bắc Từ Liêm, Hà Nội",
  "Số 33 phố Đội Cấn, phường Đội Cấn, quận Ba Đình, Hà Nội",
  "Số 9, ngõ 12 phố Chùa Bộc, phường Quang Trung, quận Đống Đa, Hà Nội",
  "Số 156 phố Nguyễn Trãi, phường Thượng Đình, quận Thanh Xuân, Hà Nội",
  "Số 64 phố Xã Đàn, phường Phương Liên, quận Đống Đa, Hà Nội",
  "Số 27 phố Lạc Long Quân, phường Nghĩa Đô, quận Cầu Giấy, Hà Nội",
  "Phòng 1204, tòa B, khu đô thị Times City, 458 Minh Khai, phường Vĩnh Tuy, quận Hai Bà Trưng, Hà Nội",
  "Số 18, ngõ 3 phố Thái Hà, phường Trung Liệt, quận Đống Đa, Hà Nội — nhà cổng xanh, cạnh tiệm thuốc",
  "Tòa A, chung cư Riverside, số 12 phố Nguyễn Văn Cừ, phường Bồ Đề, quận Long Biên, Hà Nội",
  "Số 45, ngõ 68 phố Cầu Giấy, phường Quan Hoa, quận Cầu Giấy, Hà Nội — gọi trước khi tới cổng",
  "Số 92 phố Trần Hưng Đạo, phường Cửa Nam, quận Hoàn Kiếm, Hà Nội",
  "Ngõ 30 phố Mai Hắc Đế, phường Bùi Thị Xuân, quận Hai Bà Trưng, Hà Nội"
];
var ORDER_PRODUCTS=[["Cua thịt Y8","2 con"],["Bào ngư sống","10 con"],["Tôm sú","1 kg"],["Mực ống","1 kg"],["Cua gạch","1 con"],["Cá hồi phi lê","0,5 kg"],["Ghẹ xanh","2 con"],["Ốc hương","1 kg"]];
var ORDER_NOTES=["Gọi trước 10 phút","Giao giờ hành chính","Khách hẹn sau 17h, tới nơi gọi trước","Gửi bảo vệ nếu khách chưa xuống","Không để hàng ở quầy lễ tân","","","",""];
function seedFromText(txt){
  var seed=0; txt=String(txt||"");
  for(var i=0;i<txt.length;i++) seed=(seed*31+txt.charCodeAt(i))%100000;
  return seed;
}
function distributeMoney(total,count,seed){
  if(count<=0) return [];
  total=Math.max(0,Math.round(total||0));
  if(count===1||total===0) return Array.from({length:count},function(_,i){return i===0?total:0;});
  var weights=[],sumW=0;
  for(var i=0;i<count;i++){ var w=7+((seed+i*11)%9); weights.push(w); sumW+=w; }
  var out=[],used=0;
  for(var j=0;j<count-1;j++){
    var v=Math.round(total*weights[j]/sumW/1000)*1000;
    v=Math.max(0,Math.min(v,total-used));
    out.push(v); used+=v;
  }
  out.push(Math.max(0,total-used));
  return out;
}
function makeOrderDetail(owner,index,result,cod,fee,seedKey){
  var seed=seedFromText(seedKey||owner)+index*37;
  var codeNum=251000+((seed*13)%180);
  var itemCount=1+(seed%3), items=[];
  for(var i=0;i<itemCount;i++) items.push(ORDER_PRODUCTS[(seed+index+i*3)%ORDER_PRODUCTS.length]);
  return {
    code:"#"+codeNum,
    cust:ORDER_CUSTOMERS[(seed+index*7)%ORDER_CUSTOMERS.length],
    phone:"0900 000 "+String(codeNum).slice(-3),
    addr:ORDER_ADDRESSES[(seed+index*5)%ORDER_ADDRESSES.length],
    items:items,
    note:ORDER_NOTES[(seed+index*3)%ORDER_NOTES.length],
    result:result,cod:cod||0,fee:fee||0,owner:owner,
    assignedBy:"Vận đơn trực ca",
    packedBy:KHO_STAFF[seed%KHO_STAFF.length],
    sale:SALE9[seed%SALE9.length]
  };
}
function orderDetailsFor(owner,totalCount,successCount,codTotal,feeTotal,displayCount,forcedResult,seedKey){
  totalCount=Math.max(0,Math.round(totalCount||0));
  successCount=Math.max(0,Math.min(totalCount,Math.round(successCount||0)));
  var shown=Math.min(totalCount,displayCount||20);
  if(!shown) return [];
  var successShown=forcedResult
    ?(forcedResult==="Đã nhận"?shown:0)
    :Math.round(successCount*shown/Math.max(1,totalCount));
  var ratio=shown/Math.max(1,totalCount);
  var codShownTotal=forcedResult&&forcedResult!=="Đã nhận"&&forcedResult!=="Hoàn 1 phần"
    ?0:Math.round((codTotal||0)*ratio/1000)*1000;
  var feeShownTotal=Math.round((feeTotal||0)*ratio/1000)*1000;
  var codParts=distributeMoney(codShownTotal,Math.max(successShown,forcedResult==="Hoàn 1 phần"?shown:0),seedFromText(seedKey||owner)+17);
  var feeParts=distributeMoney(feeShownTotal,shown,seedFromText(seedKey||owner)+29);
  var otherResults=["Đang giao","Hoàn","Hủy","Hoàn 1 phần"], codIdx=0, out=[];
  for(var i=0;i<shown;i++){
    var result=forcedResult||(i<successShown?"Đã nhận":otherResults[(i-successShown)%otherResults.length]);
    var cod=(result==="Đã nhận"||result==="Hoàn 1 phần")?(codParts[codIdx++]||0):0;
    out.push(makeOrderDetail(owner,i,result,cod,feeParts[i]||0,seedKey));
  }
  return out;
}
function resultTone(result){
  return {"Đã nhận":"green","Hủy":"red","Hoàn":"amber","Hoàn 1 phần":"blue","Đang giao":"blue",
    "Đã gửi hàng":"green","Hủy giữ":"grey","Đang giữ":"amber","Chờ chuyển hàng":"amber"}[result]||"grey";
}
function orderDetailHTML(o,ownerLabel){
  var feeTxt=o.feeText||fmtMoney(o.fee||0);
  return '<article class="order-detail"><div class="order-detail-head"><h4>'+esc(o.code)+' '+pill(o.result,resultTone(o.result))+'</h4>'
    +'<div class="order-detail-money"><b>'+esc(fmtMoney(o.cod||0))+'</b><span>COD</span></div></div>'
    +'<div class="ship-cust">'+ic("user","xs")+'<b>'+esc(o.cust)+'</b>'
    +'<a class="ship-call" href="tel:'+esc(o.phone.replace(/[^0-9+]/g,""))+'" aria-label="Gọi khách '+esc(o.cust)+' '+esc(o.phone)+'" title="Bấm để gọi khách">'+ic("call")+'<span>'+esc(o.phone)+'</span></a></div>'
    +'<div class="ship-addr">'+ic("pin","xs")+'<span class="addr-text">'+esc(o.addr)+'</span></div>'
    +'<div class="order-products" aria-label="Sản phẩm đơn '+esc(o.code)+'">'
    +(o.items||[]).map(function(it){return '<span>'+esc(it[0])+' · '+esc(it[1])+'</span>';}).join("")+'</div>'
    +(o.note?shipNoteHTML(o):'<div class="order-no-note">Không có ghi chú</div>')
    +'<div class="order-detail-foot"><span>COD: <b>'+esc(fmtMoney(o.cod||0))+'</b></span>'
    +'<span>Phí book: <b>'+esc(feeTxt)+'</b></span>'
    +(ownerLabel?'<span>'+esc(ownerLabel)+': <b>'+esc(o.owner)+'</b></span>':"")
    +(o.assignedBy?'<span>Người gán: <b>'+esc(o.assignedBy)+'</b></span>':"")
    +(o.packedBy?'<span>Đóng gói: <b>'+esc(o.packedBy)+'</b></span>':"")
    +(o.sale?'<span>Sale tạo đơn: <b>'+esc(o.sale)+'</b></span>':"")
    +'</div></article>';
}
function openOrderDetails(title,sub,orders,totalCount,summaryHTML,ownerLabel){
  var body=(summaryHTML||"");
  if(!orders.length) body+='<div class="empty"><b>Chưa có đơn nào</b><p>Mục này đang bằng 0 trong kỳ đã chọn.</p></div>';
  else body+='<div class="order-detail-list">'+orders.map(function(o){return orderDetailHTML(o,ownerLabel);}).join("")+'</div>'
    +(totalCount>orders.length?'<p style="color:var(--muted);font-size:12.5px;margin:8px 0 0">Hiển thị '+orders.length+'/'+totalCount+' đơn đầu tiên.</p>':"");
  openModal(title,sub,body,"",null);
  var modal=document.querySelector(".modal");
  if(modal) modal.classList.add("wide");
}

/* ================= Logic dùng chung Vận đơn → Ship → Admin =================
   Một đơn một bản ghi trong state.orders. Điều phối, Đơn của tôi, Giám sát
   ship, Ví tiền, đối soát ĐVVC, tổng quan Admin/Vận đơn đều tính từ đây:
   Vận đơn gán/đổi/hủy gán thì phía Ship đổi theo ngay; Ship giữ/chụp/quét/
   hủy giữ/bấm kết quả thì Vận đơn và Admin cập nhật ngay.
   Kho vận hành độc lập kiểm soát hàng hóa số lượng dưới kho, không hiện
   trạng thái đơn POS. Mọi thao tác đều ghi tên tài khoản để truy tìm. */
var MY_SHIP="Lê Tuấn Sơn"; /* tài khoản Ship đang xem */
var MY_ADMIN=DEPTS.admin.user, MY_SALE=DEPTS.sale.user,
    MY_KHO=DEPTS.kho.user, MY_VANDON=DEPTS.vandon.user;
var KHO_STAFF=["Đoàn Thị Phương Mai","Bùi Thúy Hằng","Đoàn Thị Lành"];
/* Dòng tên tài khoản liên quan (ship giữ đơn, người gán, người đóng gói,
   Sale tạo đơn) hiện đầy đủ ở thẻ điều phối Vận đơn; thẻ đơn Ship chỉ hiện
   riêng dòng Sale tạo đơn (shipSaleHTML) cho gọn — các tên còn lại vẫn giữ
   ở thông báo, chi tiết đơn và nhật ký thao tác */
function orderActorParts(o){
  var parts=[];
  if(o.ship) parts.push("Ship: <b>"+esc(o.ship)+"</b>");
  else parts.push("Chưa gán ship");
  if(o.assignedBy) parts.push(esc(o.assignedBy)+" gán");
  else if(o.ship) parts.push(o.receive==="qr"?"Quét QR nhận":"Tự giữ");
  if(o.packedBy) parts.push((o.stage==="dong"?"Đang đóng: ":"Đóng gói: ")+"<b>"+esc(o.packedBy)+"</b>");
  if(o.sale) parts.push("Sale tạo: "+esc(o.sale));
  return parts;
}
function actorLineHTML(parts){
  if(!parts||!parts.length) return "";
  return '<div class="actor-line">'+ic("user","xs")+'<span>'+parts.join(" · ")+'</span></div>';
}
function orderActorLine(o){ return actorLineHTML(orderActorParts(o)); }
function orderActorText(o){
  return [o.ship,o.assignedBy,o.packedBy,o.sale].filter(Boolean).join(" ");
}
/* Nhật ký thao tác: ghi tên tài khoản người thực hiện cho mọi thao tác */
function pushActivity(actor,action,detail){
  var deptName=actor===MY_ADMIN?"Admin":actor===MY_VANDON?"Vận đơn"
    :SHIP5.indexOf(actor)>=0?"Ship":KHO_STAFF.indexOf(actor)>=0?"Kho"
    :SALE9.indexOf(actor)>=0?"Sale":DEPTS[state.dept].name;
  var tone=deptName==="Kho"?"green":deptName==="Ship"?"amber":deptName==="Admin"?"blue":"grey";
  state.activityLog.unshift({actor:actor,dept:deptName,action:action,
    detail:detail||"",time:nowTime()+" hôm nay",badge:[deptName,tone]});
}
function stageLabel(o){
  if(Number(o.posStatusCode)===6) return "Đã hủy";
  if(Number(o.posStatusCode)===7) return "Đã xóa";
  /* Đơn đã chuyển trạng thái trên POS (ví dụ Đã thu tiền) thì báo rõ
     trạng thái đó ở mọi nơi, thay nhãn vận hành nội bộ */
  if(o.posStatus) return o.posStatus;
  return o.stage==="dong"?"Đang đóng hàng":o.stage==="cho"?"Chờ chuyển hàng"
    :o.stage==="sent"?"Đã gửi hàng":(o.result||"Đã xong");
}
function findOrder(code){ return state.orders.filter(function(o){return o.code===code;})[0]; }
function findShipOrder(code){ return findOrder(code); }
function todayOrders(){ return state.orders.filter(function(o){return o.day==="today";}); }
/* v81 MỘT NGUỒN Vận đơn/Ship: state.orders đã gộp classify máy chủ.
   Overview, Điều phối, tìm mã, Giám sát đều đếm/tìm từ đây:
   assignable = chưa gán, gán Ship nhà được (gồm dispatch-only có
   ghi chú thường); common = hồ chung Ship (không ghi chú, chưa ai
   giữ); blocked = Vận đơn thấy kèm lý do, không gán Ship nhà.
   Chưa gán 2 mà hồ chung 1 là đúng khi 1 đơn dispatch-only. */
function vandonPoolOrders(){
  var by={},out=[];
  (state.orders||[]).forEach(function(o){
    if(!o||(o.stage!=="dong"&&o.stage!=="cho")
      ||[6,7].indexOf(Number(o.posStatusCode))>=0)return;
    var code=String(o.code||"").replace(/\D/g,"")||String(o.code||"");
    if(!code)return;
    if(!by[code]){by[code]=Object.assign({},o);out.push(by[code]);return;}
    var prev=by[code];
    /* Thẻ dispatch mang classify thật thắng thẻ hồ trùng mã. */
    if(o.assignable===false)prev.assignable=false;
    else if(o.assignable===true&&prev.assignable!==false)prev.assignable=true;
    if(o.dispatchOnly)prev.dispatchOnly=true;
    ["ship","hiddenReason","flow","internalNote","partnerName","cust","phone","addr","assignedBy"].forEach(function(k){
      if(o[k]&&!prev[k])prev[k]=o[k];});
    if(o.stage==="cho")prev.stage="cho";
  });
  return out.sort(function(a,b){
    return Number(String(b.code).replace(/\D/g,""))-Number(String(a.code).replace(/\D/g,""));});
}
function vandonPoolStats(){
  var all=vandonPoolOrders();
  var assignable=all.filter(function(o){return !o.ship&&o.assignable!==false;});
  var common=all.filter(function(o){
    return !o.ship&&!o.dispatchOnly&&o.assignable!==false;});
  var blocked=all.filter(function(o){return !o.ship&&o.assignable===false;});
  return {all:all,assignable:assignable,common:common,blocked:blocked,
    claimed:all.filter(function(o){return !!o.ship;}),
    unassigned:assignable.length,
    assignableDong:assignable.filter(function(o){return o.stage==="dong";}).length,
    assignableCho:assignable.filter(function(o){return o.stage==="cho";}).length,
    commonDong:common.filter(function(o){return o.stage==="dong";}).length,
    commonCho:common.filter(function(o){return o.stage==="cho";}).length,
    blockedCount:blocked.length};
}
function dispatchSearchOrders(q){
  var needle=String(q||"").trim().toLowerCase().replace(/^#/,"");
  var digits=needle.replace(/\D/g,"");
  var list=vandonPoolOrders();
  if(!needle)return list;
  return list.filter(function(o){
    var hay=[o.code,o.cust,o.phone,o.addr,o.ship,o.assignedBy,o.sale,
      o.internalNote,o.partnerName,o.hiddenReason,stageLabel(o)]
      .join(" ").toLowerCase();
    return hay.indexOf(needle)>=0
      ||(digits&&String(o.code||"").replace(/\D/g,"").indexOf(digits)>=0)
      ||(digits&&String(o.phone||"").replace(/\D/g,"").indexOf(digits)>=0);
  });
}
if(typeof window!=="undefined"){
  window.vitotVandonPoolStats=vandonPoolStats;
  window.vitotDispatchSearchOrders=dispatchSearchOrders;
}
function dispatchList(){
  /* v81 Điều phối = toàn bộ 8/9 một nguồn: assignable + blocked
     kèm lý do + đã gán; POS 6/7 rời hẳn. */
  return vandonPoolOrders();
}
function shipPool(tab){
  var list;
  if(tab==="mine") list=state.orders.filter(function(o){
    return o.ship===MY_SHIP&&[6,7].indexOf(Number(o.posStatusCode))<0
      &&(o.stage==="dong"||o.stage==="cho"||o.stage==="sent");});
  /* v86 June: Ship chỉ một tab Đơn chờ lấy = POS 8 Đang đóng +
     POS 9 Chờ chuyển (hồ chung không ghi chú như luật cũ). */
  else if(tab==="waiting"||tab==="dong"||tab==="cho")
    list=vandonPoolStats().common.filter(function(o){
      return tab==="waiting"
        ?(o.stage==="dong"||o.stage==="cho"):o.stage===tab;});
  else list=[];
  if(tab==="mine") list=list.slice().sort(function(a,b){
    var ia=state.shipSeq.indexOf(a.code), ib=state.shipSeq.indexOf(b.code);
    return (ia<0?999:ia)-(ib<0?999:ib);
  });
  return list;
}
function orderStats(){
  var pool=vandonPoolStats();
  var s={dong:pool.commonDong,dongCod:0,cho:pool.commonCho,
    unassigned:pool.unassigned,assignable:pool.unassigned,
    assignableDong:pool.assignableDong,assignableCho:pool.assignableCho,
    common:pool.common.length,commonDong:pool.commonDong,
    commonCho:pool.commonCho,blocked:pool.blockedCount,
    sent:0,sentCod:0,sentCodCount:0,
    received:0,receivedCod:0,notDone:0,doneToday:0,totalToday:0,feeToday:0,holdingMine:0};
  pool.common.forEach(function(o){if(o.stage==="dong")s.dongCod+=Number(o.cod)||0;});
  todayOrders().forEach(function(o){
    if(o.stage==="sent"&&!o.posStatus){ s.sent++; s.sentCod+=o.cod; if(o.cod>0) s.sentCodCount++; }
    if(o.stage==="done"){
      s.doneToday++; s.feeToday+=o.feeCollected||0;
      if(o.result==="Đã nhận"){ s.received++; s.receivedCod+=o.codCollected||0; }
      else if(o.result==="Hoàn 1 phần"){ s.notDone++; s.receivedCod+=o.codCollected||0; }
      else s.notDone++;
    }
    if(o.stage==="sent"||o.stage==="done") s.totalToday++;
    if(o.ship===MY_SHIP&&(o.stage==="dong"||o.stage==="cho"||o.stage==="sent")) s.holdingMine++;
  });
  return s;
}
function unreadFor(dept){
  var list=isAdminLike(dept)?state.adminNotifs:(state.deptNotifs[dept]||[]);
  return list.filter(function(n){return n.unread;}).length;
}
function pushNotif(dept,type,t,s){
  var item={type:type,t:t,s:s||"Vừa xong",unread:true};
  if(isAdminLike(dept)) state.adminNotifs.unshift(item);
  else if(state.deptNotifs[dept]) state.deptNotifs[dept].unshift(item);
  state.notifUnread=unreadFor("admin");
  if(document.getElementById("sideNav")) renderNav();
}
function nowTime(){
  var p={}; new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
    hour:"2-digit",minute:"2-digit",hour12:false})
    .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});
  return String(Number(p.hour)%24).padStart(2,"0")+":"+p.minute;
}
/* Vận đơn gán/đổi ship (kể cả đơn Đang đóng hàng): đơn vào Đơn của tôi
   của đúng ship đó; đổi ship sau khi đã chụp/quét thì ship mới nhận lại
   từ đầu (chưa chụp ảnh), đơn quay về Chờ chuyển hàng. */
function assignOrder(o,ship){
  if(!o||!ship||o.stage==="done") return false;
  var prev=o.ship;
  if(prev===ship) return false;
  o.ship=ship; o.partner="SHIP VITOT"; o.assignedBy=MY_VANDON;
  if(o.stage==="sent") o.stage="cho";
  o.receive="assign"; o.photo=false;
  delete state.dispatchSelected[o.code];
  if(ship===MY_SHIP&&state.shipSeq.indexOf(o.code)<0) state.shipSeq.push(o.code);
  if(ship===MY_SHIP) pushNotif("ship","he-thong",
    MY_VANDON+(prev?" đổi đơn ":" gán đơn ")+o.code+" cho "+ship,
    o.cust+" · "+stageLabel(o)+" · COD "+fmtMoney(o.cod)+" · chụp ảnh đơn hàng hoặc quét QR để hiện nút kết quả");
  if(prev===MY_SHIP) pushNotif("ship","he-thong",
    MY_VANDON+" đã chuyển đơn "+o.code+" từ "+prev+" cho "+ship,"Đơn đã rời Đơn của tôi của "+prev);
  return true;
}
/* Hủy gán (Vận đơn) / hủy giữ (Ship): đơn quay về hồ chung
   Đang đóng hàng hoặc Chờ chuyển hàng, hai phía cùng thấy. */
function unassignOrder(o,byShip){
  if(!o||!o.ship||o.stage==="done") return false;
  var prev=o.ship;
  if(byShip) state.cancelHoldEvents.unshift({code:o.code,ship:prev,cust:o.cust,phone:o.phone,
    addr:o.addr,note:o.note,items:o.items,cod:o.cod,fee:0,result:"Hủy giữ",time:nowTime()});
  o.ship=""; o.receive=""; o.photo=false; o.assignedBy="";
  if(o.stage==="sent") o.stage="cho";
  return prev;
}
/* Ship bấm kết quả: đơn rời Đơn của tôi, vào Ví tiền của ship,
   Giám sát/đối soát ĐVVC/Admin cộng đúng COD và phí của đơn này. */
function completeOrder(o,result,reason,codCollected){
  if(o.posStatus) return false;
  o.stage="done"; o.result=result; o.reason=reason||""; o.day="today"; o.time=nowTime();
  o.codCollected=result==="Đã nhận"?o.cod:result==="Hoàn 1 phần"?Math.max(0,Math.min(o.cod,codCollected||0)):0;
  o.feeCollected=result==="Đã nhận"?o.fee:result==="Hoàn 1 phần"?Math.round(o.fee/2/1000)*1000:0;
  pushNotif("vandon","he-thong","Ship "+o.ship+" báo "+result+" đơn "+o.code,
    o.cust+" · COD đã thu "+fmtMoney(o.codCollected)+" · phí ship "+fmtMoney(o.feeCollected)+(reason?" · "+reason:""));
  pushNotif("admin","he-thong","Ship "+o.ship+" báo "+result+" đơn "+o.code,
    o.cust+" · COD đã thu "+fmtMoney(o.codCollected)+(o.assignedBy?" · "+o.assignedBy+" gán":" · ship tự giữ"));
  if(result==="Hoàn"||result==="Hoàn 1 phần")
    pushNotif("kho","he-thong","Hàng hoàn về kho · đơn "+o.code,
      "Ship "+o.ship+" báo "+result+" · Kho kiểm lại số lượng khi nhận hàng"+(reason?" · "+reason:""));
  pushActivity(o.ship,"Báo "+result+" đơn "+o.code,
    o.cust+" · COD đã thu "+fmtMoney(o.codCollected)+(reason?" · "+reason:""));
}
/* Số giám sát ship hôm nay tính thẳng từ đơn thật */
function shipMonTodayRows(){
  return SHIP5.concat(["Ahamove"]).map(function(name){
    var r={name:name,total:0,received:0,cancel:0,ret:0,partial:0,sent:0,
      cancelHold:state.cancelHoldEvents.filter(function(e){return e.ship===name;}).length,
      holding:0,cod:0,fee:0};
    todayOrders().forEach(function(o){
      if(o.ship!==name) return;
      if(o.stage==="dong"||o.stage==="cho"||o.stage==="sent") r.holding++;
      if(o.stage==="sent"&&!o.posStatus){ r.sent++; r.total++; }
      if(o.stage==="done"){
        r.total++; r.cod+=o.codCollected||0; r.fee+=o.feeCollected||0;
        if(o.result==="Đã nhận") r.received++;
        else if(o.result==="Hủy") r.cancel++;
        else if(o.result==="Hoàn") r.ret++;
        else if(o.result==="Hoàn 1 phần") r.partial++;
      }
    });
    return r;
  });
}
/* Đối soát ĐVVC hôm nay tính thẳng từ đơn thật, khớp giám sát ship */
function partnerTodayRows(){
  var defs=[["SHIP VITOT","Ship nhà · 5 ship"],["SHIP NỘI THÀNH","Đối tác ngoài"],
    ["Ahamove","Đối tác ngoài"],["GrabExpress","Đối tác ngoài"],["BeDelivery","Đối tác ngoài"]];
  return defs.map(function(d){
    var r={name:d[0],type:d[1],total:0,success:0,cod:0,fee:0};
    todayOrders().forEach(function(o){
      if(o.partner!==d[0]) return;
      if(o.stage==="sent"&&!o.posStatus) r.total++;
      if(o.stage==="done"){
        r.total++; r.cod+=o.codCollected||0; r.fee+=o.feeCollected||0;
        if(o.result==="Đã nhận") r.success++;
      }
    });
    return r;
  }).filter(function(r){return r.total>0;});
}
function orderDetailOf(o,owner){
  return {code:o.code,cust:o.cust,phone:o.phone,addr:o.addr,items:o.items,note:o.note,
    result:o.posStatus?o.posStatus:o.stage==="done"?o.result:o.stage==="sent"?"Đã gửi hàng":stageLabel(o),
    cod:o.stage==="done"?(o.codCollected||0):o.cod,
    fee:o.stage==="done"?(o.feeCollected||0):0,
    feeText:o.stage==="done"?fmtMoney(o.feeCollected||0):"Chưa phát sinh",
    owner:owner||o.ship||o.partner,
    assignedBy:o.assignedBy||"",packedBy:o.packedBy||"",sale:o.sale||""};
}
/* Dữ liệu đầu ngày: đơn đã giao/đang giao hôm nay của từng ship và ĐVVC
   (số tổng khớp bảng giám sát và đối soát ĐVVC) + đơn đang vận hành
   để test qua lại Kho → Vận đơn → Ship. */
function seedOrders(){
  var codeNum=250600;
  function nextCode(){ return "#"+(++codeNum); }
  function person(seed){
    var c=ORDER_CUSTOMERS[seed%ORDER_CUSTOMERS.length];
    var code=nextCode();
    return {code:code,cust:c,phone:"0900 000 "+code.slice(-3),
      addr:ORDER_ADDRESSES[seed%ORDER_ADDRESSES.length],
      note:ORDER_NOTES[seed%ORDER_NOTES.length],
      packedBy:KHO_STAFF[seed%KHO_STAFF.length],
      sale:SALE9[seed%SALE9.length],
      items:[ORDER_PRODUCTS[seed%ORDER_PRODUCTS.length],ORDER_PRODUCTS[(seed+3)%ORDER_PRODUCTS.length]]};
  }
  function pushDone(ship,partner,result,cod,codCollected,feeCollected,time,seed,reason){
    var b=person(seed);
    state.orders.push({code:b.code,cust:b.cust,phone:b.phone,addr:b.addr,note:b.note,items:b.items,
      cod:cod,fee:feeCollected,paid:cod===0,stage:"done",ship:ship,partner:partner,day:"today",
      result:result,reason:reason||"",codCollected:codCollected,feeCollected:feeCollected,
      time:time,receive:"assign",photo:false,
      assignedBy:SHIP5.indexOf(ship)>=0?MY_VANDON:"",packedBy:b.packedBy,sale:b.sale});
  }
  function pushSent(ship,partner,cod,fee,seed){
    var b=person(seed);
    state.orders.push({code:b.code,cust:b.cust,phone:b.phone,addr:b.addr,note:b.note,items:b.items,
      cod:cod,fee:fee,paid:cod===0,stage:"sent",ship:ship,partner:partner,day:"today",
      result:"",reason:"",codCollected:0,feeCollected:0,time:"",receive:"assign",photo:false,
      assignedBy:SHIP5.indexOf(ship)>=0?MY_VANDON:"",packedBy:b.packedBy,sale:b.sale});
  }
  function timeAt(i){ var h=8+Math.floor(i/2), m=(i%2)*27+8; return (h<10?"0":"")+h+":"+(m<10?"0":"")+m; }
  /* Lê Tuấn Sơn: đúng danh sách Ví tiền hôm nay, tổng COD/phí khớp giám sát */
  var sonToday=[
    ["#251041","Chị Thu Hằng","0900 000 041","Số 12 phố Hàng Bạc, quận Hoàn Kiếm, Hà Nội","08:12","Đã nhận",450000,25000,""],
    ["#251045","Anh Quốc Bảo","0900 000 045","Ngõ 45 phố Huế, quận Hai Bà Trưng, Hà Nội","08:47","Đã nhận",360000,20000,""],
    ["#251052","Chị Ngọc Mai","0900 000 052","Số 78 phố Bạch Mai, quận Hai Bà Trưng, Hà Nội","09:20","Hủy",0,0,"Khách hủy khi ship đã tới nơi"],
    ["#251058","Anh Văn Đức","0900 000 058","Số 210 phố Kim Mã, quận Ba Đình, Hà Nội","09:55","Đã nhận",280000,20000,""],
    ["#251063","Chị Hồng Nhung","0900 000 063","Tòa C, chung cư An Bình, quận Cầu Giấy, Hà Nội","10:31","Đã nhận",0,25000,"Khách đã thanh toán trước, không thu COD"],
    ["#251067","Anh Minh Quân","0900 000 067","Số 33 phố Đội Cấn, quận Ba Đình, Hà Nội","11:08","Đã nhận",420000,20000,""],
    ["#251072","Chị Khánh Ly","0900 000 072","Số 9 ngõ 12 phố Chùa Bộc, quận Đống Đa, Hà Nội","11:46","Hoàn",0,0,"Khách không nhận, hàng đã mang về kho"],
    ["#251076","Anh Đức Anh","0900 000 076","Số 156 phố Nguyễn Trãi, quận Thanh Xuân, Hà Nội","13:15","Đã nhận",220000,25000,""],
    ["#251081","Chị Mai Phương","0900 000 081","Số 64 phố Xã Đàn, quận Đống Đa, Hà Nội","14:02","Đã nhận",360000,20000,""],
    ["#251088","Anh Hoàng Nam","0900 000 088","Số 27 phố Lạc Long Quân, quận Tây Hồ, Hà Nội","14:47","Đã nhận",360000,25000,""]
  ];
  sonToday.forEach(function(r,i){
    state.orders.push({code:r[0],cust:r[1],phone:r[2],addr:r[3],note:r[8],
      items:[ORDER_PRODUCTS[i%ORDER_PRODUCTS.length]],
      cod:r[5]==="Đã nhận"?r[6]:420000,fee:r[7],paid:r[6]===0&&r[5]==="Đã nhận",
      stage:"done",ship:MY_SHIP,partner:"SHIP VITOT",day:"today",result:r[5],reason:r[8],
      codCollected:r[6],feeCollected:r[7],time:r[4],receive:"assign",photo:false,
      assignedBy:MY_VANDON,packedBy:KHO_STAFF[i%KHO_STAFF.length],sale:SALE9[i%SALE9.length]});
  });
  /* Ví tiền hôm qua của Sơn */
  var sonYesterday=[
    ["#250961","Chị Phương Anh","0900 000 961","Số 18 phố Hàng Đào, quận Hoàn Kiếm, Hà Nội","08:05","Đã nhận",520000,20000,""],
    ["#250968","Anh Tuấn Kiệt","0900 000 968","Số 92 phố Trần Hưng Đạo, quận Hoàn Kiếm, Hà Nội","08:52","Đã nhận",610000,25000,""],
    ["#250974","Chị Bảo Châu","0900 000 974","Ngõ 30 phố Mai Hắc Đế, quận Hai Bà Trưng, Hà Nội","09:37","Đã nhận",430000,20000,""],
    ["#250981","Anh Gia Huy","0900 000 981","Số 145 phố Láng Hạ, quận Đống Đa, Hà Nội","10:24","Đã nhận",380000,15000,""],
    ["#250987","Chị Thảo Nguyên","0900 000 987","Tòa B, khu đô thị Royal City, quận Thanh Xuân, Hà Nội","11:10","Đã nhận",0,20000,"Khách đã thanh toán trước, không thu COD"],
    ["#250993","Anh Nhật Minh","0900 000 993","Số 51 phố Nguyễn Chí Thanh, quận Đống Đa, Hà Nội","11:58","Đã nhận",295000,25000,""],
    ["#251002","Chị Vân Anh","0900 000 002","Số 84 phố Giảng Võ, quận Ba Đình, Hà Nội","13:26","Đã nhận",540000,20000,""],
    ["#251009","Anh Khắc Duy","0900 000 009","Số 203 phố Tây Sơn, quận Đống Đa, Hà Nội","14:14","Đã nhận",460000,20000,""],
    ["#251016","Chị Diệu Linh","0900 000 016","Số 40 phố Thái Hà, quận Đống Đa, Hà Nội","15:03","Đã nhận",315000,15000,""],
    ["#251023","Anh Thành Công","0900 000 023","Số 119 phố Cầu Giấy, quận Cầu Giấy, Hà Nội","16:21","Đã nhận",420000,20000,""],
    ["#251031","Chị Quỳnh Chi","0900 000 031","Số 66 phố Xuân Thủy, quận Cầu Giấy, Hà Nội","17:40","Hoàn 1 phần",150000,10000,"Khách nhận 1 phần, phần còn lại đã mang về kho"]
  ];
  sonYesterday.forEach(function(r,i){
    state.orders.push({code:r[0],cust:r[1],phone:r[2],addr:r[3],note:r[8],
      items:[ORDER_PRODUCTS[(i+2)%ORDER_PRODUCTS.length]],
      cod:r[5]==="Hoàn 1 phần"?320000:r[6],fee:r[7],paid:r[6]===0,
      stage:"done",ship:MY_SHIP,partner:"SHIP VITOT",day:"yesterday",result:r[5],reason:r[8],
      codCollected:r[6],feeCollected:r[7],time:r[4],receive:"assign",photo:false,
      assignedBy:MY_VANDON,packedBy:KHO_STAFF[(i+1)%KHO_STAFF.length],sale:SALE9[(i+2)%SALE9.length]});
  });
  /* 4 ship nhà còn lại + Ahamove: [ship, nhận, hủy, hoàn, hoàn 1 phần,
     đã gửi, hủy giữ, COD thành công, phí] khớp bảng giám sát đầu ngày */
  var hist=[
    [MY_SHIP,0,0,0,0,1,2,0,0],
    ["Đỗ Văn Chiến",6,0,1,1,1,1,1860000,150000],
    ["Nguyễn Bá Dần",10,1,0,0,2,4,3120000,210000],
    ["Nguyễn Gia Bảo",5,0,1,0,1,0,1540000,120000],
    ["Nguyễn Xuân Hoàng",7,1,0,1,0,1,2010000,165000],
    ["Ahamove",4,0,0,0,3,2,980000,260000]
  ];
  hist.forEach(function(h,hi){
    var ship=h[0], partner=ship==="Ahamove"?"Ahamove":"SHIP VITOT";
    var partialCod=h[4]*150000, partialFee=h[4]*10000;
    var codParts=distributeMoney(h[7]-partialCod,h[1],seedFromText(ship)+11);
    var feeParts=distributeMoney(h[8]-partialFee,h[1],seedFromText(ship)+23);
    var idx=0;
    for(var i=0;i<h[1];i++,idx++)
      pushDone(ship,partner,"Đã nhận",codParts[i],codParts[i],feeParts[i],timeAt(idx),hi*31+idx*7+3,"");
    for(var a=0;a<h[2];a++,idx++)
      pushDone(ship,partner,"Hủy",380000+a*70000,0,0,timeAt(idx),hi*31+idx*7+5,"Khách hủy khi ship đã tới nơi");
    for(var b=0;b<h[3];b++,idx++)
      pushDone(ship,partner,"Hoàn",460000+b*60000,0,0,timeAt(idx),hi*31+idx*7+6,"Khách không nhận, hàng đã mang về kho");
    for(var c=0;c<h[4];c++,idx++)
      pushDone(ship,partner,"Hoàn 1 phần",320000,150000,10000,timeAt(idx),hi*31+idx*7+8,"Khách nhận 1 phần, phần còn lại đã mang về kho");
    for(var d=0;d<h[5];d++,idx++)
      pushSent(ship,partner,320000+((hi*7+d*13)%9)*65000,20000+((hi+d)%3)*5000,hi*31+idx*7+9);
    for(var e=0;e<h[6];e++){
      var p=person(hi*41+e*13+7);
      state.cancelHoldEvents.push({code:p.code,ship:ship,cust:p.cust,phone:p.phone,addr:p.addr,
        note:p.note,items:p.items,cod:300000+e*80000,fee:0,result:"Hủy giữ",time:timeAt(e+2),
        packedBy:p.packedBy,sale:p.sale});
    }
  });
  /* Đối tác ngoài còn lại: [tên, thành công, đang giao, COD, phí] */
  [["SHIP NỘI THÀNH",9,3,2640000,420000],["GrabExpress",5,1,1350000,330000],
   ["BeDelivery",3,1,860000,210000]].forEach(function(h,hi){
    var codParts=distributeMoney(h[3],h[1],seedFromText(h[0])+5);
    var feeParts=distributeMoney(h[4],h[1],seedFromText(h[0])+9);
    for(var i=0;i<h[1];i++)
      pushDone(h[0],h[0],"Đã nhận",codParts[i],codParts[i],feeParts[i],timeAt(i),hi*53+i*11+4,"");
    for(var d=0;d<h[2];d++)
      pushSent(h[0],h[0],380000+((hi*5+d*7)%8)*70000,35000,hi*53+d*11+6);
  });
  /* Đơn đang vận hành để test qua lại Vận đơn ↔ Ship:
     Vận đơn gán → Ship giữ/chụp/quét → kết quả.
     #251090 Sơn đã tự giữ, chưa chụp ảnh. */
  var active=[
    {code:"#251098",stage:"dong",ship:"",cod:3484500,fee:30000,paid:false,packedBy:"Bùi Thúy Hằng",sale:"Vũ Thùy Linh",
     cust:"Anh Tuấn Anh",phone:"0900 000 098",
     addr:"Tòa A, chung cư Riverside, số 12 phố Nguyễn Văn Cừ, phường Bồ Đề, quận Long Biên, Hà Nội",
     note:"Giao giờ hành chính",
     items:[["Cua thịt Y8","2 con"],["Bào ngư sống","10 con"],["Tôm sú","1 kg"]]},
    {code:"#251104",stage:"dong",ship:"",cod:720000,fee:20000,paid:false,packedBy:"Đoàn Thị Lành",sale:"Lê Thị Tâm",
     cust:"Chị Thu Hằng",phone:"0900 000 104",
     addr:"Số 12 phố Hàng Bạc, phường Hàng Bạc, quận Hoàn Kiếm, Hà Nội",
     note:"Gọi trước khi tới, khách ở tầng 3",
     items:[["Ghẹ xanh","2 con"],["Ốc hương","1 kg"]]},
    {code:"#251102",stage:"cho",ship:"",cod:1250000,fee:25000,paid:false,packedBy:"Đoàn Thị Phương Mai",sale:"Giang Ngọc Bích",
     cust:"Chị Minh Anh",phone:"0900 000 102",
     addr:"Số 45, ngõ 68 phố Cầu Giấy, phường Quan Hoa, quận Cầu Giấy, Hà Nội — gọi trước khi tới cổng",
     note:"Gọi trước 10 phút",
     items:[["Cua thịt Y8","2 con"],["Mực ống","1 kg"]]},
    {code:"#251103",stage:"cho",ship:"",cod:0,fee:20000,paid:true,packedBy:"Bùi Thúy Hằng",sale:"Nguyễn Thị Thanh Trúc",
     cust:"Anh Đức Huy",phone:"0900 000 103",
     addr:"Phòng 1204, tòa B, khu đô thị Times City, 458 Minh Khai, phường Vĩnh Tuy, quận Hai Bà Trưng, Hà Nội",
     note:"Khách đã thanh toán trước, không thu COD",
     items:[["Cá hồi phi lê","0,5 kg"],["Tôm sú","1 kg"]]},
    {code:"#251105",stage:"cho",ship:"",cod:540000,fee:20000,paid:false,packedBy:"Đoàn Thị Lành",sale:"Hoàng Thị Quỳnh",
     cust:"Anh Minh Quân",phone:"0900 000 105",
     addr:"Số 33 phố Đội Cấn, phường Đội Cấn, quận Ba Đình, Hà Nội",
     note:"",
     items:[["Cua gạch","1 con"]]},
    {code:"#251106",stage:"sent",ship:MY_SHIP,cod:680000,fee:25000,paid:true,packedBy:"Bùi Thúy Hằng",sale:"Giang Ngọc Bích",
     cust:"Chị Thu Trang",phone:"0900 000 106",
     addr:"Số 52 phố Lò Đúc, phường Phạm Đình Hổ, quận Hai Bà Trưng, Hà Nội",
     note:"Khách đã chuyển khoản trước khi giao",
     items:[["Cua thịt Y8","1 con"],["Ốc hương","1 kg"]],
     receive:"qr",assignedBy:MY_VANDON,posStatus:"Đã thu tiền"},
    {code:"#251090",stage:"cho",ship:MY_SHIP,cod:860000,fee:25000,paid:false,packedBy:"Đoàn Thị Phương Mai",sale:"Vũ Thùy Linh",
     cust:"Chị Phương Linh",phone:"0900 000 090",
     addr:"Số 18, ngõ 3 phố Thái Hà, phường Trung Liệt, quận Đống Đa, Hà Nội — nhà cổng xanh, cạnh tiệm thuốc",
     note:"Khách hẹn sau 17h — tới nơi gọi trước 10 phút, khách chưa xuống thì gửi bảo vệ cổng xanh, không để hàng ở tiệm thuốc bên cạnh",
     items:[["Bào ngư sống","6 con"],["Cua gạch","1 con"]]}
  ];
  active.forEach(function(o){
    o.partner="SHIP VITOT"; o.day="today"; o.result=""; o.reason="";
    o.codCollected=0; o.feeCollected=0; o.time="";
    o.receive=o.receive||(o.ship?"hold":""); o.photo=!!o.photo; o.assignedBy=o.assignedBy||"";
    state.orders.push(o);
  });
  state.shipSeq=["#251106","#251090"];
}
seedOrders();

/* Tổng quan đối soát: tất cả ĐVVC đã giao đơn trong khoảng ngày đã chọn.
   Vận đơn chọn từ ngày đến ngày bằng lịch ở góc phải tiêu đề; Admin giữ hôm nay. */
var PARTNER_TODAY_DATE="2026-12-15";
var PARTNERS_TODAY=[
  {name:"SHIP VITOT",type:"Ship nhà · 5 ship",total:49,success:36,cod:10980000,fee:825000},
  {name:"SHIP NỘI THÀNH",type:"Đối tác ngoài",total:12,success:9,cod:2640000,fee:420000},
  {name:"Ahamove",type:"Đối tác ngoài",total:7,success:4,cod:980000,fee:260000},
  {name:"GrabExpress",type:"Đối tác ngoài",total:6,success:5,cod:1350000,fee:330000},
  {name:"BeDelivery",type:"Đối tác ngoài",total:4,success:3,cod:860000,fee:210000}
];
function fmtPartnerDate(iso){
  var p=String(iso||"").split("-");
  return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:String(iso||"");
}
function partnerRowsForDate(iso,keepZero){
  /* Hôm nay tính thẳng từ đơn thật; ngày khác là số lịch sử của ngày đó */
  if(!iso||iso===PARTNER_TODAY_DATE) return partnerTodayRows();
  var seed=seedFromText("partner-"+iso);
  var rows=PARTNERS_TODAY.map(function(p,i){
    var s=seed+i*97;
    var factor=0.55+((s*37)%71)/100;
    var total=Math.max(0,Math.round(p.total*factor));
    if(i>=3&&s%11===0) total=0;
    var rate=p.total?p.success/p.total:0;
    rate=Math.min(0.92,Math.max(0.45,rate+(((s*13)%21)-10)/100));
    var success=total?Math.min(total,Math.round(total*rate)):0;
    var codPer=p.success?p.cod/p.success:0;
    var feePer=p.total?p.fee/p.total:0;
    return {name:p.name,type:p.type,total:total,success:success,
      cod:Math.round(success*codPer*(0.92+((s*17)%17)/100)/1000)*1000,
      fee:Math.round(total*feePer*(0.94+((s*19)%13)/100)/1000)*1000};
  });
  return keepZero?rows:rows.filter(function(p){return p.total>0;});
}
/* Khoảng ngày xem ĐVVC: từ ngày đến ngày, cộng số từng ngày trong kỳ */
function partnerRangeDays(from,to){
  var days=[], d=new Date(from+"T00:00:00"), end=new Date(to+"T00:00:00");
  while(d<=end&&days.length<367){
    var y=d.getFullYear(), m=d.getMonth()+1, dd=d.getDate();
    days.push(y+"-"+(m<10?"0":"")+m+"-"+(dd<10?"0":"")+dd);
    d.setDate(d.getDate()+1);
  }
  return days;
}
function partnerRowsForRange(from,to){
  if(from===to) return partnerRowsForDate(from);
  var sums=PARTNERS_TODAY.map(function(p){
    return {name:p.name,type:p.type,total:0,success:0,cod:0,fee:0};
  });
  partnerRangeDays(from,to).forEach(function(iso){
    partnerRowsForDate(iso,true).forEach(function(p){
      var s=sums.filter(function(x){return x.name===p.name;})[0];
      if(!s) return;
      s.total+=p.total; s.success+=p.success; s.cod+=p.cod; s.fee+=p.fee;
    });
  });
  return sums.filter(function(p){return p.total>0;});
}
function currentPartnerRange(){
  if(state.dept==="vandon"&&state.screen==="tong-quan-dvvc"){
    return {from:state.partnerFrom||PARTNER_TODAY_DATE,to:state.partnerTo||PARTNER_TODAY_DATE};
  }
  return {from:PARTNER_TODAY_DATE,to:PARTNER_TODAY_DATE};
}
function currentPartnerRows(){
  var r=currentPartnerRange();
  return partnerRowsForRange(r.from,r.to);
}
function partnerRangeLabel(r){
  return r.from===r.to?fmtPartnerDate(r.from)
    :fmtPartnerDate(r.from)+" – "+fmtPartnerDate(r.to);
}
function partnerPeriodKind(r){
  if(r.from===PARTNER_TODAY_DATE&&r.to===PARTNER_TODAY_DATE) return "today";
  return r.from===r.to?"day":"range";
}
function partnerDateToolsHTML(){
  var r=currentPartnerRange(), kind=partnerPeriodKind(r);
  var label="Chọn khoảng ngày xem ĐVVC, đang xem "+(kind==="today"?"hôm nay ":kind==="day"?"ngày ":"kỳ ")+partnerRangeLabel(r);
  return '<div class="partner-date-tools">'
    +(kind==="today"?"":'<button type="button" class="btn gray" data-act="partner-date-today" aria-label="Về hôm nay '+fmtPartnerDate(PARTNER_TODAY_DATE)+'"><span class="btn-label">Hôm nay</span></button>')
    +'<button type="button" class="partner-range-btn" data-act="partner-date-open" aria-label="'+esc(label)+'" title="'+esc(label)+'">'
    +ic("cal")+'<span class="pr-label">'+esc(partnerRangeLabel(r))+'</span></button>'
    +'</div>';
}
function openPartnerRangePicker(){
  var r=currentPartnerRange();
  openModal("Chọn khoảng ngày xem ĐVVC","Từ ngày – đến ngày",
    '<div class="form-grid">'
    +'<div class="field" data-field="pfrom"><label for="f_pfrom">Từ ngày</label>'
    +'<input id="f_pfrom" type="date" value="'+esc(r.from)+'" max="'+PARTNER_TODAY_DATE+'">'
    +'<span class="err-msg">Vui lòng chọn từ ngày</span></div>'
    +'<div class="field" data-field="pto"><label for="f_pto">Đến ngày</label>'
    +'<input id="f_pto" type="date" value="'+esc(r.to)+'" max="'+PARTNER_TODAY_DATE+'">'
    +'<span class="err-msg">Vui lòng chọn đến ngày</span></div>'
    +'</div>',
    "Xem theo kỳ",function(){
      var from=$("f_pfrom")?$("f_pfrom").value:"", to=$("f_pto")?$("f_pto").value:"";
      if(!from||!to){ toast("err","Chưa chọn đủ từ ngày và đến ngày"); return; }
      if(from>to){ toast("err","Từ ngày cần trước hoặc bằng đến ngày"); return; }
      if(to>PARTNER_TODAY_DATE){ toast("err","Chưa có dữ liệu sau hôm nay "+fmtPartnerDate(PARTNER_TODAY_DATE)); return; }
      if(partnerRangeDays(from,to).length>366){ toast("err","Khoảng ngày quá dài, chọn tối đa 1 năm"); return; }
      state.partnerFrom=from; state.partnerTo=to;
      closeModal();
      renderPreservingScroll();
      toast("ok",from===to&&from===PARTNER_TODAY_DATE
        ?"Đã về hôm nay "+fmtPartnerDate(from)
        :from===to?"Đã xem ĐVVC ngày "+fmtPartnerDate(from)
        :"Đã xem ĐVVC kỳ "+partnerRangeLabel({from:from,to:to}));
    });
}
function openPartnerDetail(name){
  var rows=currentPartnerRows(), r=currentPartnerRange(), kind=partnerPeriodKind(r);
  var p=rows.filter(function(x){return x.name===name;})[0];
  if(!p) return;
  var totalAll=rows.reduce(function(a,x){return a+x.total;},0);
  var share=totalAll?(p.total/totalAll*100).toFixed(1).replace(".",","):"0";
  var summary='<div class="partner-summary">'
    +'<div class="ps"><b>'+p.total+' đơn</b><span>Tỉ trọng '+share+'% '+(kind==="today"?"hôm nay":kind==="day"?"trong ngày":"trong kỳ")+'</span></div>'
    +'<div class="ps"><b>'+p.success+'/'+p.total+'</b><span>Đã giao</span></div>'
    +'<div class="ps"><b>'+esc(fmtMoney(p.cod))+'</b><span>COD thành công</span></div>'
    +'<div class="ps"><b>'+esc(fmtMoney(p.fee))+'</b><span>Phí book thực tế</span></div></div>';
  var detailOrders=kind==="today"
    ? todayOrders().filter(function(o){return o.partner===p.name&&(o.stage==="sent"||o.stage==="done");})
        .map(function(o){return orderDetailOf(o,o.ship||p.name);})
    : orderDetailsFor(p.name,p.total,p.success,p.cod,p.fee,20,null,p.name+" "+r.from+"_"+r.to);
  openOrderDetails(p.name+(kind==="today"?" — đơn hôm nay":kind==="day"?" — đơn ngày "+fmtPartnerDate(r.from):" — đơn kỳ "+partnerRangeLabel(r)),
    "Thông tin khách hàng mua hàng",
    detailOrders.slice(0,20),
    p.total,summary,p.name==="SHIP VITOT"?"Ship":"ĐVVC");
}
CUSTOM.partnerRecon=function(){
  var rows=currentPartnerRows(), r=currentPartnerRange(), kind=partnerPeriodKind(r);
  var snapH=kind==="today"?snapSummaryHTML()
    +(isAdminLike()?'<p class="admin-note"><b>Snapshot 15/12 20:34</b> là số chốt ở hàng trên. Chi tiết từng ĐVVC chưa có trong snapshot nên các thẻ dưới chỉ để xem bố cục đối soát, không cộng vào COD snapshot.</p>':""):"";
  var total=0,success=0,cod=0,fee=0;
  rows.forEach(function(p){total+=p.total;success+=p.success;cod+=p.cod;fee+=p.fee;});
  var h=snapH+'<div class="panel"><div class="panel-head" style="margin-bottom:0"><span class="chip green">'+ic("truck")+'</span>'
    +'<h3>'+(kind==="today"
      ?"Tất cả ĐVVC đã giao đơn hôm nay · "+fmtPartnerDate(r.from)
      :kind==="day"?"Tất cả ĐVVC đã giao đơn ngày "+fmtPartnerDate(r.from)
      :"Tất cả ĐVVC đã giao đơn kỳ "+partnerRangeLabel(r))+'</h3></div></div>'
    +'<div class="partner-summary">'
    +'<div class="ps"><b>'+total+' đơn</b><span>'+(kind==="today"?"Tổng đơn":kind==="day"?"Tổng đơn trong ngày":"Tổng đơn trong kỳ")+'</span></div>'
    +'<div class="ps"><b>'+success+' đơn</b><span>Đã giao</span></div>'
    +'<div class="ps"><b>'+esc(fmtMoney(cod))+'</b><span>COD thành công</span></div>'
    +'<div class="ps"><b>'+esc(fmtMoney(fee))+'</b><span>Phí book thực tế</span></div></div>';
  if(!rows.length){
    return h+'<div class="empty"><span class="chip grey">'+ic("truck")+'</span><b>Chưa có ĐVVC nào giao đơn</b><p>'
      +(kind==="range"?"Kỳ "+esc(partnerRangeLabel(r)):"Ngày "+esc(fmtPartnerDate(r.from)))+' chưa có đơn giao.</p></div>';
  }
  h+='<div class="cards" data-paged>';
  rows.forEach(function(p){
    var share=total?p.total/total*100:0;
    var shareTxt=share.toFixed(1).replace(".",",")+"%";
    var successPct=p.total?Math.round(p.success/p.total*100):0;
    h+='<article class="card item-card partner-card" data-act="partner-detail" data-arg="'+esc(p.name)+'">'
      +'<div class="partner-head"><h4>'+esc(p.name)+' '+pill(p.type,p.name==="SHIP VITOT"?"green":"blue")+'</h4></div>'
      +'<div class="partner-main"><span class="p-orders">'+p.total+' <small>'+(kind==="today"?"đơn hôm nay":kind==="day"?"đơn trong ngày":"đơn trong kỳ")+'</small></span>'
      +'<span class="p-share">Tỉ trọng '+shareTxt+'</span></div>'
      +'<div class="partner-metrics">'
      +'<div class="partner-metric"><span>Đã giao</span><b>'+p.success+' đơn</b><span>Trên '+p.total+' đơn · tỉ lệ '+successPct+'%</span></div>'
      +'<div class="partner-metric"><span>Chưa thành công</span><b>'+(p.total-p.success)+' đơn</b></div>'
      +'<div class="partner-metric"><span>COD thành công</span><b>'+esc(fmtMoney(p.cod))+'</b></div>'
      +'<div class="partner-metric"><span>Phí book thực tế</span><b>'+esc(fmtMoney(p.fee))+'</b></div>'
      +'</div><div class="row-actions">'
      +actBtn(["Chi tiết đơn","partner-detail",p.name,"tinted","eye"],true)
      +'</div></article>';
  });
  return h+'</div>';
};

/* Vận đơn điều phối từ cùng dữ liệu đơn với Ship: gán/đổi/hủy gán ở đây
   thì Đơn của tôi của ship đổi theo ngay, kể cả đơn Đang đóng hàng.
   Đơn ship tự giữ cũng hiện ở đây với nhãn Đã gán để Vận đơn theo dõi. */
function dispatchSelectedOrders(){
  return dispatchList().filter(function(o){
    return state.dispatchSelected[o.code]&&!o.ship&&o.assignable!==false;
  });
}
function dispatchBulkBarHTML(){
  var sel=dispatchSelectedOrders();
  var cod=sel.reduce(function(a,o){return a+o.cod;},0);
  var selectable=dispatchList().some(function(o){return !o.ship&&o.assignable!==false;});
  return '<div class="dispatch-bulk" data-dispatch-bulk>'
    +'<span class="db-count">Đã chọn '+sel.length+' đơn'
    +'<small>'+(sel.length?"COD cần thu "+esc(fmtMoney(cod)):"Chưa chọn đơn")+'</small></span>'
    +'<button type="button" class="btn gray sm" data-act="dispatch-select-all"'+(selectable?"":" disabled")+'>'+ic("check")+'<span class="btn-label">Chọn tất cả</span></button>'
    +'<button type="button" class="btn gray sm" data-act="dispatch-clear"'+(sel.length?"":" disabled")+'>'+ic("x")+'<span class="btn-label">Bỏ chọn</span></button>'
    +'<button type="button" class="btn primary sm" data-act="dispatch-bulk-assign"'+(sel.length?"":" disabled")+'>'+ic("truck")+'<span class="btn-label">Gán ship hàng loạt'+(sel.length?" ("+sel.length+")":"")+'</span></button>'
    +'</div>';
}
function refreshDispatchBulk(){
  /* Tick chọn ở thẻ dưới trang: thanh chọn loạt dính trên đầu đổi
     chiều cao cũng không được xô thẻ đang tick, focus không kéo cuộn */
  withKeptPosition(function(){
    var bar=content.querySelector("[data-dispatch-bulk]");
    if(bar){
      var activeAct=document.activeElement&&bar.contains(document.activeElement)
        ?document.activeElement.getAttribute("data-act"):null;
      var tmp=document.createElement("div");
      tmp.innerHTML=dispatchBulkBarHTML();
      var newBar=tmp.firstChild;
      bar.replaceWith(newBar);
      if(activeAct){
        var again=newBar.querySelector('[data-act="'+activeAct+'"]');
        if(again&&!again.disabled) focusNoScroll(again);
      }
    }
    content.querySelectorAll("[data-dispatch-check]").forEach(function(cb){
      var code=cb.getAttribute("data-dispatch-check");
      var o=findOrder(code);
      cb.checked=!!state.dispatchSelected[code]&&!!o&&!o.ship&&o.assignable!==false;
      var card=cb.closest(".dispatch-card");
      if(card) card.classList.toggle("selected",cb.checked);
    });
  },document.activeElement&&content.contains(document.activeElement)?document.activeElement:null);
}
CUSTOM.dispatchOrders=function(){
  var list=dispatchList();
  var h=snapSummaryHTML()
    +listSearchHTML("Tìm mã đơn, khách, SĐT, tên tài khoản ship / người gán…")
    +dispatchBulkBarHTML();
  if(!list.length){
    return h+'<div class="empty"><span class="chip grey">'+ic("truck")+'</span><b>Không còn đơn chờ điều phối</b><p>Đơn Đang đóng hàng và Chờ chuyển hàng mới sẽ hiện tại đây.</p></div>';
  }
  h+='<div class="cards" data-paged>';
  list.forEach(function(o){
    var assigned=o.ship;
    var blocked=!assigned&&o.assignable===false;
    var checked=!!state.dispatchSelected[o.code]&&!assigned&&!blocked;
    var reasonTxt={"internal-note":"Ẩn hồ chung: có ghi chú nội bộ",
      "note-unknown":"Ẩn hồ chung: chưa đọc được ghi chú",
      "external-note":"Đã book ship ngoài — không gán Ship nhà",
      "note-owner-unknown":"Ghi chú Ship chưa rõ người — kiểm tra POS",
      outcome:"Đã có kết quả — không gán lại",
      marketplace:"Đơn sàn — không gán Ship nhà",
      "non-6-digit":"Mã không phải 6 số — không gán Ship nhà"}[o.hiddenReason]||"";
    var status=stageLabel(o);
    h+='<article class="card item-card dispatch-card'+(checked?" selected":"")+'" data-cat="all" data-search="'
      +esc(o.code+" "+o.cust+" "+o.phone+" "+o.addr+" "+orderActorText(o)+" "+(o.internalNote||"")+" "+(o.partnerName||"")+" "+status)+'">'
      +'<div class="dispatch-head">'
      +'<label class="dispatch-check"><input type="checkbox" data-dispatch-check="'+esc(o.code)+'"'
      +(checked?" checked":"")+((assigned||blocked)?" disabled":"")
      +' aria-label="Chọn đơn '+esc(o.code)+' ('+esc(status)+') để điều phối ship hàng loạt"></label>'
      +'<h4>'+esc(o.code)+' '+pill(status,o.stage==="dong"?"blue":"amber")+'</h4></div>'
      +'<div class="c-sub" style="margin-bottom:2px">'+(o.stage==="dong"?"Kho đang đóng hàng":"Kho đã đóng xong")
      +(assigned?'<span class="dispatch-assigned">'+pill("Đã gán "+assigned,"green")+'</span>':"")+'</div>'
      +(reasonTxt?'<div class="c-sub">'+esc(reasonTxt)
        +(o.internalNote?' · '+esc(o.internalNote):"")
        +(o.partnerName?' · Đối tác: '+esc(o.partnerName):"")+'</div>':"")
      +orderActorLine(o)
      +'<div class="ship-cust">'+ic("user","xs")+'<b>'+esc(o.cust)+'</b>'
      +'<a class="ship-call" href="tel:'+esc(o.phone.replace(/[^0-9+]/g,""))+'" aria-label="Gọi khách '+esc(o.cust)+' '+esc(o.phone)+'" title="Bấm để gọi khách">'+ic("call")+'<span>'+esc(o.phone)+'</span></a></div>'
      +'<div class="ship-addr">'+ic("pin","xs")+'<span class="addr-text">'+esc(o.addr)+'</span></div>'
      +shipItemsHTML(o)
      +shipNoteHTML(o)
      +'<div class="ship-cod"><span>COD cần thu'+(o.paid?" · đã thanh toán":"")+'</span><b>'+esc(fmtMoney(o.cod))+'</b></div>'
      +'<div class="row-actions">'
      +(assigned
        ?actBtn(["Đổi ship","form:assign",o.code,"tinted","truck"],true)
          +actBtn(["Hủy gán","dispatch-unassign",o.code,"danger-tinted","x"],true)
        :blocked?'<button type="button" class="btn gray" disabled>Không gán Ship nhà</button>'
        :actBtn(["Gán ship","form:assign",o.code,"primary","truck"],true))
      +actBtn(["Chi tiết","dispatch-detail",o.code,"gray","eye"],true)
      +'</div></article>';
  });
  return h+'</div>';
};
function openDispatchBulkAssign(){
  var sel=dispatchSelectedOrders();
  if(!sel.length){ toast("err","Chưa chọn đơn nào để gán ship hàng loạt"); return; }
  /* người gán hàng loạt là tài khoản Vận đơn đang xem */
  var nDong=sel.filter(function(o){return o.stage==="dong";}).length;
  var nCho=sel.length-nDong;
  var cod=sel.reduce(function(a,o){return a+o.cod;},0);
  var parts=[];
  if(nDong) parts.push(nDong+" đơn Đang đóng hàng");
  if(nCho) parts.push(nCho+" đơn Chờ chuyển hàng");
  var body='<div class="bulk-codes" aria-label="Đơn đã chọn">'
    +sel.map(function(o){return '<span>'+esc(o.code)+' · '+esc(stageLabel(o))+'</span>';}).join("")+'</div>'
    +'<div class="d-row"><span>Số đơn gán</span><b>'+sel.length+' đơn ('+esc(parts.join(", "))+')</b></div>'
    +'<div class="d-row"><span>COD cần thu</span><b>'+esc(fmtMoney(cod))+'</b></div>'
    +'<div style="margin-top:10px">'
    +fieldHTML(["bulkShip","Ship nhà nhận cả loạt","select",SHIP5])
    +fieldHTML(["bulkNote","Ghi chú giao cho cả loạt","textarea","","Ví dụ: giao theo thứ tự mã đơn"])
    +'</div>';
  openModal("Gán ship hàng loạt","Chọn ship nhận cả loạt",
    body,"Gán ship cho "+sel.length+" đơn",function(){
      var shipEl=$("f_bulkShip"), ship=shipEl?shipEl.value:"";
      if(!ship){ toast("err","Chưa chọn ship nhận loạt đơn"); return; }
      sel.forEach(function(o){ assignOrder(o,ship); });
      pushNotif("admin","he-thong",MY_VANDON+" gán "+sel.length+" đơn cho "+ship,
        sel.map(function(o){return o.code;}).join(", "));
      pushActivity(MY_VANDON,"Gán hàng loạt "+sel.length+" đơn cho "+ship,
        sel.map(function(o){return o.code;}).join(", "));
      closeModal();
      toast("ok",MY_VANDON+" đã gán "+sel.length+" đơn cho "+ship+" — đơn đã vào Đơn của tôi của ship");
      renderPreservingScroll();
    });
}
function openDispatchDetail(code){
  var o=findOrder(code);
  if(!o) return;
  var detail=orderDetailOf(o,o.ship||"Chưa gán ship");
  openOrderDetails("Đơn "+o.code,
    (o.stage==="dong"?"Kho đang đóng hàng":"Kho đã đóng xong")+" · thông tin khách hàng mua hàng",
    [detail],1,"","Ship");
}

/* Giám sát ship như màn Vận đơn đang dùng: tab kỳ, tìm mã đơn/khách,
   chọn ship, 5 thẻ số, bảng Theo từng ship bấm số mở chi tiết đầy đủ
   thông tin khách hàng mua hàng. */
var SHIP_MON_COLS=[
  ["total","Tổng đơn"],["received","ĐÃ NHẬN"],["cancel","HỦY"],["ret","HOÀN"],
  ["partial","HOÀN 1 PHẦN"],["sent","Đã gửi hàng"],["cancelHold","Hủy giữ"],
  ["holding","Đang giữ"],["cod","COD thành công"],["fee","Phí book thực tế"]
];
