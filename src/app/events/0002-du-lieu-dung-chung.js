"use strict";
(function(){
  var seen={};
  function keyOf(name,type,fn,opts){
    var cap=!!(opts===true||(opts&&opts.capture));
    return name+"|"+type+"|"+cap+"|"+String(fn);
  }
  function guard(target,name){
    var origAdd=target.addEventListener.bind(target);
    var origRemove=target.removeEventListener.bind(target);
    target.addEventListener=function(type,fn,opts){
      if(typeof fn==="function"){
        var k=keyOf(name,type,fn,opts);
        if(seen[k]) return;
        seen[k]=1;
      }
      return origAdd(type,fn,opts);
    };
    target.removeEventListener=function(type,fn,opts){
      if(typeof fn==="function") delete seen[keyOf(name,type,fn,opts)];
      return origRemove(type,fn,opts);
    };
  }
  guard(document,"doc");
  guard(window,"win");
})();
/* ================= Dữ liệu dùng chung ================= */
var SALE9 = ["Vũ Thùy Linh","Giang Ngọc Bích","Nguyễn Thị Thanh Trúc","Hoàng Thị Quỳnh","Lê Thị Tâm","Hà Thị Kim","Nguyễn Thị Mai Phương","Bùi Ngọc Trúc Linh","Mai Thị Viện"];
var SHIP5 = ["Lê Tuấn Sơn","Đỗ Văn Chiến","Nguyễn Bá Dần","Nguyễn Gia Bảo","Nguyễn Xuân Hoàng"];
/* Snapshot dữ liệu thật 15/12/2026 20:34–20:38, bản sao chỉ đọc:
   số dưới đây lấy từ báo cáo/thống kê/hoạt động Sale đã lưu sẵn,
   thao tác trong demo chỉ đổi state trong trang, không ghi ngược
   POS/Sheets/database. Phần snapshot không có (khách/ship/địa chỉ
   từng đơn, phí ĐVVC, tồn kho, lead báo cáo Sale, KPI tháng…)
   giữ nguyên dữ liệu demo hiện tại. */
var SNAP = {
  label:"Dữ liệu thật · 15/12 20:34 · chỉ đọc",
  rev:76137112, revFood:72498112, revStore:3639000, revOrders:160,
  created:179, canceled:11, codToday:36440532, prepaid:39678580,
  profit:18583179, revYday:83169375,
  collectedOrders:78, collected:38688580, cash:2816970,
  transfer:34971610, unchosen:900000,
  codUnpaidToday:39964330, codUnpaidTodayN:89,
  codDeliveredUnpaid:25626782, codDeliveredUnpaidN:47,
  moi:17, moiSum:12391000, xacNhan:10, xacNhanSum:3372900,
  dangDong:0, choChuyen:0, daGui:0, shipMine:0, daGuiSum:21161600 /* v76 số Ship chỉ sync từ state.orders */
};
/* Hiệu suất Sale tính từ báo cáo ngày (state.salePeople). */
function snapSummaryHTML(){
  function card(lbl,val,unit,subs){
    return '<div class="ps"><span class="ps-lbl">'+esc(lbl)+'</span><b>'+esc(val)
      +(unit?' <small>'+esc(unit)+'</small>':"")+'</b>'
      +subs.map(function(x){return '<span class="ps-sub">'+x+'</span>';}).join("")
      +'</div>';
  }
  return '<div class="partner-summary snap-summary">'
    +card("Đơn Mới tồn",SNAP.moi,"đơn",
      ["Giá trị <strong>"+esc(fmtMoney(SNAP.moiSum))+"</strong>","Pipeline FOOD từ 13/12"])
    +card("Đơn đã xác nhận",SNAP.xacNhan,"đơn",
      ["Giá trị <strong>"+esc(fmtMoney(SNAP.xacNhanSum))+"</strong>","Chờ Kho đóng hàng","Cũ nhất 14:00 hôm nay"])
    +card("Đơn đã gửi hàng",SNAP.daGui,"đơn",
      ["Giá trị <strong>"+esc(fmtMoney(SNAP.daGuiSum))+"</strong>","Pipeline FOOD từ 13/12"])
    +card("COD chưa thu",fmtMoney(SNAP.codUnpaidToday),"",
      ["<strong>"+SNAP.codUnpaidTodayN+" đơn</strong> tạo hôm nay"])
    +card("Chưa thu COD",fmtMoney(SNAP.codDeliveredUnpaid),"",
      ["<strong>"+SNAP.codDeliveredUnpaidN+" đơn</strong>","Chốt trước 22:00"])
    +card("Đã thu tiền",fmtMoney(SNAP.collected),"",
      ["<strong>"+SNAP.collectedOrders+" đơn</strong> đã thu"])
    +'</div>';
}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function ic(name,cls){return '<svg class="ic '+(cls||"")+'" aria-hidden="true"><use href="#i-'+name+'"/></svg>';}
function pill(txt,tone){return '<span class="pill '+(tone||"grey")+'">'+esc(txt)+'</span>';}


/* ================= Cấu trúc bộ phận & menu =================
   Menu mỗi bộ phận đúng quyền bộ phận đó.
   Sale không có Kho/Giao hàng, không có bảng giám sát.
   Tài khoản đang online chỉ nằm trong Cài đặt mục Bảo mật. */
var DEPTS = {
  admin:{name:"Admin", user:"June", role:"Admin", initial:"J", home:"tong-quan", bell:"thong-bao", acct:"cai-dat",
    tabs:[["tong-quan","Trang chủ","grid"],["van-don-giam-sat","Vận đơn","route"],["thong-bao","Thông báo","bell"],["chuc-nang","Chức năng","list"]],
    groups:[
      ["Sale",[["tong-quan-sale","Tổng quan Sale","chart"],["ke-hoach-kpi","Kế hoạch KPI","target"],["bao-cao-sale","Báo cáo Sale","file"],["lich-sale","Lịch Sale","cal"],["giam-sat-cham-cong","Giám sát chấm công","clock"],["ca-chuan","Hình thức mặc định","cal"],["loi-phat","Lỗi & phạt","alert"],["danh-gia","Đánh giá năng lực","star"],["chuong-trinh-sale","Chương trình Sale","img"]],"chart"],
      ["Kho",[["kho-so","Kho (phiếu & số)","box"],["de-xuat-nhap","Đề xuất nhập","in"]],"box"],
      ["Giao hàng",[["doi-soat-dvvc","Đối soát đối tác","truck"],["van-don-giam-sat","Giám sát đơn","route"]],"truck"],
      ["Nhân sự & Hệ thống",[["nhan-vien-dang-lam","Nhân viên đang làm","users"],["nhac-viec","Nhắc việc","flag"],["nhan-su","Nhân sự","users"],["theo-doi","Theo dõi thao tác","history"],["thong-bao","Thông báo","bell"],["cai-dat","Cài đặt","settings"]],"users"],
      ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["quy-trinh-quy-dinh","Quy trình & Quy định","file"]],"file"]
    ]},
  sale:{name:"Sale", user:"Vũ Thùy Linh", role:"Sale", initial:"L", home:"trang-chu", bell:"thong-bao", acct:"tai-khoan",
    tabs:[["trang-chu","Tổng quan","grid"],["lich-lam","Lịch làm","cal"],["phieu-can","Phiếu cân","scale"],["chuc-nang","Chức năng","list"]],
    groups:[
      ["Hôm nay",[["trang-chu","Tổng quan","grid"],["bao-cao-ngay","Báo cáo ngày","file"],["kpi-cua-toi","KPI của tôi","target"],["loi-cua-toi","Lỗi & phạt của tôi","alert"]]],
      ["Bán hàng",[["chuong-trinh","Chương trình Sale","img"],["phieu-can","Phiếu cân","scale"]]],
      ["Lịch & chấm công",[["lich-lam","Lịch làm","cal"],["cham-cong","Chấm công","clock"],["ot","Đăng ký OT","clock"]]],
      ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["nhac-viec","Nhắc việc của tôi","flag",1],["thong-bao","Thông báo","bell"],["quy-trinh-quy-dinh","Quy trình & Quy định","file"],["tai-khoan","Tài khoản","user"]]]
    ]},
  kho:{name:"Kho", user:"Đoàn Thị Phương Mai", role:"Quản lí Kho", initial:"M", home:"trang-chu", bell:"thong-bao", acct:"tai-khoan",
    tabs:[["trang-chu","Trang chủ","grid"],["phieu-can","Phiếu cân","scale"],["nhap-hang","Nhập hàng","in"],["xuat-hang","Xuất hàng","out"],["chuc-nang","Chức năng","list"]],
    groups:[
      ["Việc hôm nay",[["trang-chu","Trang chủ Kho","grid"],["phieu-can","Phiếu chờ cân","scale",3]]],
      ["Nhập – xuất – kiểm",[["nhap-hang","Nhập hàng","in"],["xuat-hang","Xuất hàng","out"],["kiem-kho","Kiểm kho","list"],["che-bien","Chế biến","refresh"],["doi-soat","Đối soát trừ kho","scan"]]],
      ["Tồn kho",[["tra-cuu-ton","Tra cứu tồn","search"],["de-xuat-nhap","Đề xuất nhập","in"],["lich-su","Lịch sử phiếu","history"]]],
      ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["lich-kho","Lịch kho","cal"],["loi-cua-toi","Lỗi & phạt của tôi","alert"],["nhac-viec","Nhắc việc của tôi","flag",1],["thong-bao","Thông báo","bell"],["quy-trinh-quy-dinh","Quy trình & Quy định","file"],["tai-khoan","Tài khoản","user"]]]
    ]},
  vandon:{name:"Vận đơn", user:"Vận đơn trực ca", role:"Điều phối giao hàng", initial:"V", home:"tong-quan-dvvc", bell:"thong-bao", acct:"tai-khoan",
    tabs:[["tong-quan-dvvc","Trang chủ","grid"],["dieu-phoi","Điều phối","truck"],["doi-soat-cod","COD","wallet"],["chuc-nang","Chức năng","list"]],
    groups:[
      ["Điều phối",[["tong-quan-dvvc","Đối tác giao","truck"],["giam-sat-ship","Giám sát ship","route"],["dieu-phoi","Điều phối đơn","box"]]],
      ["Tiền",[["doi-soat-cod","Đối soát COD","wallet"]]],
      ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["loi-cua-toi","Lỗi & phạt của tôi","alert"],["nhac-viec","Nhắc việc","flag"],["thong-bao","Thông báo","bell"],["quy-trinh-quy-dinh","Quy trình & Quy định","file"],["tai-khoan","Tài khoản","user"]]]
    ]},
  ship:{name:"Ship", user:"Lê Tuấn Sơn", role:"Ship nhà", initial:"S", home:"don-cua-toi", bell:"thong-bao", acct:"tai-khoan", fab:true,
    tabs:[["don-cua-toi","Đơn của tôi","receipt"],["tien-cua-toi","Ví tiền","wallet"],["FAB"],["anh-bill","Ảnh bill","img"],["chuc-nang","Chức năng","list"]],
    groups:[
      ["Giao hàng",[["don-cua-toi","Đơn của tôi","receipt"],["anh-bill","Ảnh bill","img"]]],
      ["Tiền",[["tien-cua-toi","Ví tiền","wallet"]]],
      ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["loi-cua-toi","Lỗi & phạt của tôi","alert"],["thong-bao","Thông báo","bell"],["quy-trinh-quy-dinh","Quy trình & Quy định","file"],["tai-khoan","Tài khoản","user"]]]
    ]}
};
/* Giám đốc: nhìn thấy toàn bộ như Admin (chung menu, tab và mọi màn
   của Admin), chỉ riêng Cài đặt không thấy đầy đủ như Admin —
   Bảo mật, Phân quyền bị khóa; Kết nối chỉ xem tổng quan trạng
   thái; Vận hành chỉ xem; Cá nhân của chính mình dùng bình thường. */
DEPTS.giamdoc={name:"Giám đốc", user:"Giám đốc", role:"Giám đốc", initial:"G",
  home:"tong-quan", bell:"thong-bao", acct:"cai-dat",
  tabs:DEPTS.admin.tabs, groups:DEPTS.admin.groups};
function isDirector(dept){ return (dept||state.dept)==="giamdoc"; }
function isAdminLike(dept){ dept=dept||state.dept; return dept==="admin"||dept==="giamdoc"; }
var TITLES = {};
Object.keys(DEPTS).forEach(function(d){ DEPTS[d].groups.forEach(function(g){ g[1].forEach(function(it){ TITLES[d+":"+it[0]] = it[1]; }); }); });
