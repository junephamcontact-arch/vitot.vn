"use strict";
delete ADMIN_FUNC_DESC["lich-sale"];
delete ADMIN_FUNC_DESC["lich-cham-cong"];
ADMIN_FUNC_DESC["lich-lam-viec"]="Lịch mọi bộ phận";
ADMIN_FUNC_DESC["cay-van-hanh"]="Cây vận hành Vitot";
ADMIN_FUNC_DESC["luong-kin-van-hanh"]="Luồng kín vận hành";
/* Tab Mobile: Sale vào thẳng Lịch làm việc ở Chung;
   các bộ phận khác mở qua Chức năng → Chung, thứ tự tab
   tự theo menu PC khi June tùy chỉnh */
DEPTS.sale.tabs=DEPTS.sale.tabs.map(function(tab){
  return tab[0]==="lich-lam"
    ?["lich-lam-viec","Lịch làm việc","cal"]:tab;
});
/* Mọi nút cũ trỏ màn lịch riêng đều về Lịch làm việc Chung */
function wsAliasScreen(dept,screen){
  if(["lich-sale","lich-lam","lich-cham-cong","lich-kho"]
      .indexOf(screen)>=0) return "lich-lam-viec";
  if(dept==="sale"&&(screen==="cham-cong"||screen==="ot"))
    return "lich-lam-viec";
  return screen;
}
var wsOrigGo=go;
go=function(screen){
  wsOrigGo(wsAliasScreen(state.dept,screen));
};
var wsOrigHandleActGo=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="go"&&arg&&arg.indexOf(":")>0){
    var p=arg.split(":");
    arg=p[0]+":"+wsAliasScreen(p[0],p[1]);
  }
  wsOrigHandleActGo(kind,arg,label,el);
};
/* Cài đặt cá nhân mở đúng Lịch làm việc Chung */
var wsOrigAccount=CUSTOM.account;
CUSTOM.account=function(){
  return wsOrigAccount()
    .split("Lịch &amp; chấm công").join("Lịch làm việc")
    .split(":lich-lam\"").join(":lich-lam-viec\"")
    .split(":lich-cham-cong\"").join(":lich-lam-viec\"");
};
/* Quy trình từng bộ phận ghi rõ lịch chung và quyền xem */
Object.keys(RULES).forEach(function(dk){
  var r=RULES[dk];
  r.rules=r.rules.map(function(x){
    return x.split("Lịch & chấm công").join("Lịch làm việc");
  });
  if(!r.rules.some(function(x){
      return x.indexOf("phần Chung")>=0
        &&x.indexOf("Offline")>=0; }))
    r.rules.push("Lịch làm việc ở phần Chung: mọi bộ phận "
      +"thấy Offline / Online / Parttime / Nghỉ của nhau để phối hợp; "
      +"giờ vào/ra, vị trí và lỗi chấm công chỉ Admin, "
      +"Giám đốc, HCNS và quản lí bộ phận xem.");
});
if(FORMS["ot"])
  FORMS["ot"].sub="Quản lí duyệt OT trong Lịch làm việc";
var wsOrigPushNotif=pushNotif;
pushNotif=function(dept,type,t,s){
  wsOrigPushNotif(dept,type,t,
    String(s||"").split("màn Lịch Sale")
      .join("Lịch làm việc"));
};


/* ============================================================
   CÂY CHỨC NĂNG ADMIN + GIÁM ĐỐC (June chốt 10:34–10:35
   18/12/2026). Admin và Giám đốc dùng chung một cây menu,
   khác quyền: Admin ngang Giám đốc và là quyền cao nhất hệ
   thống, cao hơn Giám đốc về quyền hệ thống — toàn quyền
   cấu hình, phân quyền, dữ liệu, kết nối, quy trình, nhật
   ký; giữ luồng kín, xử lí lỗi, chuẩn bị trình phê duyệt.
   Giám đốc xem – chốt – phân xử vận hành; ở Quản trị hệ
   thống chỉ xem trạng thái, không sửa cấu hình/phân quyền.
   Đề xuất nhân viên tạo ở CHUNG, duyệt ở PHÊ DUYỆT, không
   còn Đề xuất trong HCNS. Chức năng chung nhân viên cần
   thấy đều ở CHUNG; chức năng riêng giữ trong từng bộ
   phận. Chỉ demo June kiểm tra, chưa app thật.
   ============================================================ */
/* Thời gian đề xuất hệ thống tự ghi lúc gửi, người đề xuất
   không nhập tay (June chốt 18/12/2026) */
function proposalNowLabel(){
  var d=new Date();
  function p(n){ return (n<10?"0":"")+n; }
  return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()
    +" "+p(d.getHours())+":"+p(d.getMinutes());
}
state.proposals=[
  {id:"DXNV-01",title:"Tăng ngân sách quảng cáo cuối tuần",
   by:"Vũ Thùy Linh",dept:"sale",money:5000000,
   detail:"Chạy thêm Facebook Ads thứ 7–Chủ nhật cho cua thịt",
   createdAt:"15/12/2026 08:12",
   status:"Chờ chuẩn bị",preparedBy:"",decidedBy:""},
  {id:"DXNV-02",title:"Mua thêm thùng xốp đóng hàng",
   by:"Đoàn Thị Phương Mai",dept:"kho",money:3200000,
   detail:"Bổ sung 200 thùng xốp cho đơn Online cuối tuần",
   createdAt:"15/12/2026 09:05",
   status:"Chờ chuẩn bị",preparedBy:"",decidedBy:""},
  {id:"DXNV-03",title:"Hỗ trợ phí gửi xe cho ship nhà",
   by:"Lê Tuấn Sơn",dept:"ship",money:600000,
   detail:"Phí gửi xe tháng 12/2026 cho 5 ship nhà",
   createdAt:"14/12/2026 16:40",
   status:"Chờ Giám đốc chốt",preparedBy:"June",decidedBy:""},
  {id:"DXNV-04",title:"In thêm tem dán thùng hàng",
   by:"Bùi Thúy Hằng",dept:"kho",money:450000,
   detail:"Tem dán mã đơn cho Kho đóng hàng",
   createdAt:"12/12/2026 10:20",
   status:"Đã duyệt",preparedBy:"June",decidedBy:"Giám đốc"}
];
state.approvalPrep={};
state.exceptionState={};
function treeDeptName(dk){
  return (DEPTS[dk]&&DEPTS[dk].name)||dk;
}
function proposalWait(){
  return state.proposals.filter(function(p){
    return p.status==="Chờ chuẩn bị"
      ||p.status==="Chờ Giám đốc chốt";
  });
}
function approvalQueue(){
  var out=[];
  proposalWait().forEach(function(p){
    out.push({key:"proposal|"+p.id,kind:"Đề xuất nhân viên",
      title:p.title,by:p.by,dept:p.dept,money:p.money,
      createdAt:p.createdAt||"",status:p.status,
      ready:p.status==="Chờ Giám đốc chốt"});
  });
  (state.khoSuggests||[]).filter(function(g){
    return g.status==="Chờ duyệt";
  }).forEach(function(g){
    out.push({key:"kho|"+g.id,kind:"Đề xuất nhập Kho",
      title:"Nhập "+g.prodLabel+" · "+g.qty,by:g.by,
      dept:"kho",money:0,status:"Chờ duyệt",
      ready:!!state.approvalPrep["kho|"+g.id]});
  });
  (state.ktLeave||[]).filter(function(x){
    return x.st==="Chờ duyệt";
  }).forEach(function(x){
    out.push({key:"leave|"+x.id,kind:"Nghỉ phép",
      title:x.name+" nghỉ "+x.days+" ngày · "
        +x.from+" – "+x.to,by:x.name,dept:x.dept,money:0,
      status:"Chờ duyệt",
      ready:!!state.approvalPrep["leave|"+x.id]});
  });
  (state.schedPending||[]).forEach(function(x,i){
    out.push({key:"sched|"+i,kind:"Đổi lịch làm việc",
      title:x.who+" đổi "+x.day+" · "+x.from+" → "+x.to,
      by:x.who,dept:x.dept||"sale",money:0,
      status:"Chờ duyệt",
      ready:!!state.approvalPrep["sched|"+i]});
  });
  return out;
}
function exceptionList(){
  var out=[];
  out.push({id:"don-moi",title:"Đơn Mới tồn",dept:"sale",
    screen:"kd-sale",value:SNAP.moi+" đơn · "
      +fmtMoney(SNAP.moiSum),tone:"red"});
  out.push({id:"cod",title:"COD đã giao chưa thu",
    dept:"thungan",screen:"thu-ngan",
    value:SNAP.codDeliveredUnpaidN+" đơn · "
      +fmtMoney(SNAP.codDeliveredUnpaid),tone:"red"});
  var weighWait=(state.weighTickets||[]).filter(function(x){
    return String(x.createdAt||"").slice(0,10)===new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"})&&x.lines.some(function(l){return l.st==="cho";});
  }).length;
  if(weighWait) out.push({id:"phieu-can",
    title:"Phiếu cân chờ Kho",dept:"kho",screen:"vh-kho",
    value:weighWait+" phiếu",tone:"amber"});
  var alerts=(typeof invAlerts==="function")?invAlerts():[];
  if(alerts.length) out.push({id:"ton-kho",
    title:"Tồn kho cần xử lí",dept:"kho",screen:"vh-kho",
    value:alerts.length+" mặt hàng",tone:"amber"});
  var chuaNop=(state.salePeople||[]).filter(function(x){
    return !x.today.reported;
  });
  if(chuaNop.length) out.push({id:"bao-cao-sale",
    title:"Sale chưa nộp báo cáo",dept:"sale",
    screen:"kd-sale",value:chuaNop.length+" Sale",
    tone:"amber"});
  var connErr=(state.connections||[]).filter(function(c){
    return c.status==="error";
  });
  connErr.forEach(function(c){
    out.push({id:"ket-noi-"+c.id,title:"Lỗi kết nối "
      +c.name,dept:"quantri",screen:"app-ket-noi",
      value:"Lỗi kết nối",tone:"red"});
  });
  var sugg=(state.khoSuggests||[]).filter(function(g){
    return g.status==="Chờ duyệt";
  }).length;
  if(sugg) out.push({id:"de-xuat-nhap",
    title:"Đề xuất nhập chờ phê duyệt",dept:"kho",
    screen:"phe-duyet",value:sugg+" đề xuất",tone:"amber"});
  var leave=(state.ktLeave||[]).filter(function(x){
    return x.st==="Chờ duyệt";
  }).length;
  if(leave) out.push({id:"nghi-phep",
    title:"Nghỉ phép chờ phê duyệt",dept:"hcns",
    screen:"phe-duyet",value:leave+" đơn",tone:"amber"});
  return out;
}
function exceptionOpen(){
  return exceptionList().filter(function(x){
    var st=state.exceptionState[x.id];
    return !st||st.st!=="Đã xử lí xong";
  });
}

/* Màn của bộ phận khác mở trong cây Admin/Giám đốc:
   cùng nội dung, cùng số, tiêu đề ngắn IN HOA */
function aliasAdmin(fromDept,screen,asId,title){
  var src=S[fromDept+":"+screen];
  if(!src) return;
  def("admin:"+asId,Object.assign({},src,{sub:""}));
  TITLES["admin:"+asId]=title;
  TITLES["giamdoc:"+asId]=title;
}
[["tong-quan-shopee","Tổng quan Shopee"],
 ["don-shopee","Đơn Shopee"],
 ["ban-giao-kho-san","Bàn giao đối tác"],
 ["hoan-huy-san","Hoàn / hủy"],
 ["doi-soat-san","Đối soát tiền sàn"]
].forEach(function(x){ aliasAdmin("shopee",x[0],x[0],x[1]); });
[["tong-quan-ads","Tổng quan quảng cáo"],
 ["chien-dich","Chiến dịch"],
 ["lead-ban-giao","Lead bàn giao"],
 ["chi-phi-quang-cao","Chi phí quảng cáo"],
 ["bao-cao-ads","Báo cáo quảng cáo"]
].forEach(function(x){ aliasAdmin("mkt",x[0],x[0],x[1]); });
[["doi-soat-thu-ngan","Đối soát thu ngân"],
 ["tra-phi-ship-nha","Trả phí ship nhà"],
 ["doi-soat-tien-hang-ngay","Đối soát tiền hằng ngày"],
 ["kiem-soat-nhap-xuat-kho","Kiểm soát nhập xuất kho"]
].forEach(function(x){ aliasAdmin("ketoan",x[0],x[0],x[1]); });
[["tong-quan-thu-tien","Tổng quan thu tiền"],
 ["cod-ship-nop","COD ship nộp"],
 ["tien-mat-chuyen-khoan","Tiền mặt · Chuyển khoản"],
 ["doi-soat-cuoi-ngay","Đối soát cuối ngày"],
 ["phi-ship-quay","Phí ship tại quầy"],
 ["bao-cao-ca","Báo cáo ca"]
].forEach(function(x){ aliasAdmin("thungan",x[0],x[0],x[1]); });
aliasAdmin("hcns","cham-cong","cham-cong-hcns","Chấm công");
aliasAdmin("hcns","nghi-phep","nghi-phep","Nghỉ phép");
aliasAdmin("hcns","hop-dong","hop-dong","Hợp đồng & hồ sơ");
aliasAdmin("hcns","luong","luong","Lương · Thưởng · Phạt");
