"use strict";
[["tong-quan-he-thong","Tổng quan hệ thống"],
 ["luong-kin-diem-nghen","Luồng kín · Điểm nghẽn"],
 ["van-de-he-thong","Vấn đề hệ thống"],
 ["app-du-lieu-ket-noi","App & dữ liệu kết nối"],
 ["cai-tien","Cải tiến"]
].forEach(function(x){ aliasAdmin("quantri",x[0],x[0],x[1]); });

/* ===== Màn gom chức năng theo cây ===== */
var TREE_HUBS={
  "san-tmdt":{title:"Sàn TMĐT",icon:"store",tone:"orange",
    items:[["tong-quan-shopee","Tổng quan Shopee","store"],
      ["don-shopee","Đơn Shopee","receipt"],
      ["ban-giao-kho-san","Bàn giao đối tác","box"],
      ["hoan-huy-san","Hoàn / hủy","refresh"],
      ["doi-soat-san","Đối soát tiền sàn","money"]]},
  "marketing":{title:"Marketing",icon:"megaphone",
    tone:"purple",
    items:[["tong-quan-ads","Tổng quan quảng cáo","megaphone"],
      ["chien-dich","Chiến dịch","target"],
      ["lead-ban-giao","Lead bàn giao","users"],
      ["chi-phi-quang-cao","Chi phí quảng cáo","money"],
      ["bao-cao-ads","Báo cáo quảng cáo","chart"]]},
  "kd-sale":{title:"Sale",icon:"chart",tone:"green",
    items:[["tong-quan-sale","Tổng quan Sale","chart"],
      ["ke-hoach-kpi","Kế hoạch KPI","target"],
      ["bao-cao-sale","Báo cáo Sale","file"],
      ["chuong-trinh-sale","Chương trình Sale","img"],
      ["danh-gia","Đánh giá năng lực","star"]]},
  "vh-kho":{title:"Kho",icon:"box",tone:"teal",
    items:[["kho-so","Kho","box"],
      ["de-xuat-nhap","Đề xuất nhập","in"]]},
  /* Vận đơn + Ship gộp một mục trong Admin (June chốt
     24/12/2026): tổng quan Ship, đơn Vận đơn gán/tên người
     gán, chi tiết trạng thái, vị trí Nhận→Giao và Admin hủy
     giữ đều trong màn van-don-giam-sat. vh-ship chỉ còn là
     alias đường dẫn cũ, không hiện ở sidebar Admin. */
  "vh-van-don":{title:"Vận đơn",icon:"route",tone:"blue",
    items:[["van-don-giam-sat","Tổng quan Ship · Giám sát đơn","route"],
      ["doi-soat-dvvc","Đối soát đối tác · COD · Phí ship","wallet"]]},
  "vh-ship":{title:"Vận đơn",icon:"route",tone:"blue",
    items:[["van-don-giam-sat","Tổng quan Ship · Giám sát đơn","route"],
      ["doi-soat-dvvc","Đối soát đối tác · COD · Phí ship","wallet"]]},
  "hcns-nhan-su":{title:"Nhân sự",icon:"users",tone:"purple",
    items:[["nhan-su","Nhân sự","users"],
      ["nhan-vien-dang-lam","Nhân viên đang làm","users"],
      ["nghi-phep","Nghỉ phép","flag"],
      ["hop-dong","Hợp đồng & hồ sơ","file"]]},
  "hcns-cham-cong":{title:"Chấm công",icon:"clock",
    tone:"teal",
    items:[["giam-sat-cham-cong","Giám sát chấm công","clock"],
      ["cham-cong-hcns","Chấm công","clock"],
      ["ca-chuan","Hình thức mặc định","cal"]]},
  "luong-thuong-phat":{title:"Lương · Thưởng · Phạt",
    icon:"wallet",tone:"green",
    items:[["luong","Lương · Thưởng · Phạt","wallet"],
      ["loi-phat","Lỗi & phạt","alert"]]},
  "ke-toan":{title:"Kế toán",icon:"shield",tone:"teal",
    items:[["doi-soat-thu-ngan","Đối soát thu ngân","receipt"],
      ["tra-phi-ship-nha","Trả phí ship nhà","truck"],
      ["doi-soat-tien-hang-ngay","Đối soát tiền hằng ngày",
        "money"],
      ["kiem-soat-nhap-xuat-kho","Kiểm soát nhập xuất kho",
        "box"]]},
  "thu-ngan":{title:"Thu ngân",icon:"wallet",tone:"orange",
    items:[["tong-quan-thu-tien","Tổng quan thu tiền","wallet"],
      ["cod-ship-nop","COD ship nộp","receipt"],
      ["tien-mat-chuyen-khoan","Tiền mặt · Chuyển khoản",
        "money"],
      ["doi-soat-cuoi-ngay","Đối soát cuối ngày","check"],
      ["phi-ship-quay","Phí ship tại quầy","truck"],
      ["bao-cao-ca","Báo cáo ca","chart"]]}
};
function treeRolePill(){
  return isDirector()
    ?pill("Chỉ xem trạng thái","amber")
    :pill("Toàn quyền hệ thống","green");
}
function treeHubHTML(id){
  var hub=TREE_HUBS[id];
  if(!hub) return "";
  var h='<div class="panel"><div class="panel-head">'
    +'<span class="chip '+hub.tone+'">'+ic(hub.icon)
    +'</span><h3>'+esc(hub.title)+'</h3></div><div>';
  hub.items.forEach(function(it){
    var badge=(typeof adminBadge==="function")
      ?adminBadge(it[0]):0;
    h+='<button type="button" class="func-row" data-go="'
      +esc(it[0])+'" data-rename="item" data-rename-key="'
      +esc(it[0])+'" data-rename-label="'
      +esc(navLabel(it[0],it[1]))+'">'
      +'<span class="chip '+hub.tone+'">'+ic(it[2])+'</span>'
      +'<span class="fr-main"><b>'
      +esc(navLabel(it[0],it[1]))+'</b></span>'
      +(badge?'<span class="bdg">'+badge+'</span>':"")
      +'<span class="fr-chev">'+ic("chev","sm")
      +'</span></button>';
  });
  return h+'</div></div>';
}
CUSTOM.treeHub=function(sc){ return treeHubHTML(sc.hub); };
Object.keys(TREE_HUBS).forEach(function(id){
  def("admin:"+id,{sub:"",src:"demo",custom:"treeHub",
    hub:id});
  TITLES["admin:"+id]=TREE_HUBS[id].title;
  TITLES["giamdoc:"+id]=TREE_HUBS[id].title;
});

/* DOANH THU 4 LUỒNG: tổng quan 4 luồng;
   BÁO CÁO DOANH THU: màn chi tiết ngày/tuần/tháng sẵn có */
CUSTOM.rev3Overview=function(){
  var h="";
  if(typeof rev3HomeHTML==="function") h+=rev3HomeHTML();
  var agg=(typeof rev3Agg==="function")
    ?rev3Agg("2026-12-15","2026-12-15"):null;
  if(agg){
    var flows=[["Shopee",agg.shopee,"shopee"],
      ["Online",agg.online,"online"],
      ["Cửa hàng",agg.store,"store"],
      ["Sỉ",agg.wholesale,"wholesale"]];
    var total=flows.reduce(function(t,f){
      return t+f[1].rev; },0);
    var rows=flows.map(function(f){
      var calc=rev3FlowCalc(f[2],f[1]);
      return '<tr>'+dtNameCell("Luồng",f[0],"")
        +dtCell("Đơn",calc.orders+" đơn","dt-num")
        +dtCell("Doanh thu",esc(fmtMoney(f[1].rev)),
          "dt-num")
        +dtCell("Tỉ trọng",esc(pctTxt(f[1].rev,total)),
          "dt-num")
        +dtCell("COD cần thu",esc(fmtMoney(calc.cod)),
          "dt-num")+'</tr>';
    }).join("");
    h+=dtPanel("money","green","Doanh thu 4 luồng",
      pill("15/12/2026","grey"),
      dtTable("Bảng doanh thu 4 luồng",
        [["Luồng","dt-left"],["Đơn"],["Doanh thu"],
         ["Tỉ trọng"],["COD cần thu"]],rows,
        '<tr>'+dtTotalName("luồng",4,"")
        +dtCell("Đơn",flows.reduce(function(t,f){
            return t+f[1].orders.reduce(function(a,n){
              return a+n; },0); },0)+" đơn","dt-num")
        +dtCell("Doanh thu",esc(fmtMoney(total)),"dt-num")
        +dtCell("Tỉ trọng","100%","dt-num")
        +dtCell("COD cần thu",esc(fmtMoney(flows.reduce(
            function(t,f){
              return t+rev3FlowCalc(f[2],f[1]).cod; },0))),
          "dt-num")+'</tr>'));
  }
  h+='<div class="row-actions tree-actions">'
    +'<button type="button" class="btn primary sm" '
    +'data-go="doanh-thu-3-luong"><span class="btn-label">'
    +'Báo cáo doanh thu</span>'+ic("chev","sm")+'</button>'
    +'<button type="button" class="btn tinted sm" '
    +'data-go="san-tmdt"><span class="btn-label">'
    +'Sàn TMĐT</span></button>'
    +'<button type="button" class="btn tinted sm" '
    +'data-go="kd-sale"><span class="btn-label">Sale</span>'
    +'</button></div>';
  return h;
};
