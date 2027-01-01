"use strict";
/* App Shell Đợt 2 (June duyệt 20:43 01/01/2027):
   registry toàn bộ Admin/Giám đốc/HCNS/Kế toán tổng hợp/
   nội bộ/Marketing Ads/Shopee/Quản trị/Cài đặt. Mỗi màn
   khai báo tab/nút/tìm kiếm/lịch hoặc bar:null; khung hiện
   đồng bộ ngay khi chuyển màn, trước dữ liệu, dữ liệu chỉ
   thay vào nội dung bên dưới. Nút chức năng lấy từ chính
   headActs của định nghĩa màn (một nguồn, không bịa nút);
   thanh thật của renderer thay khung khi dữ liệu về.
   Ship/Vận đơn/Thu ngân khóa không chạm. */
(function(){
  if(window.__vtAppShell496)return;
  window.__vtAppShell496=true;
  var REG=window.__vtAppShellRegistry||{};
  window.__vtAppShellRegistry=REG;
  var TARGET={admin:1,giamdoc:1,hcns:1,ketoan:1,"ketoan-th":1,
    mkt:1,shopee:1,quantri:1};
  var LOCKED={ship:1,vandon:1,thungan:1};
  /* Màn có lọc lịch/ngày cấp màn: khung lịch sát phải hiện
     ngay, nút lịch thật của 0484/Marketing thay vào. */
  var DATE={};
  ["tong-quan","tong-quan-sale","ke-hoach-kpi","danh-gia",
   "lich-sale","lich-lam-viec","giam-sat-cham-cong","kho-so",
   "van-don-giam-sat","doi-soat-dvvc","doanh-thu-3-luong",
   "doanh-thu-3-luong-tong","cham-cong","luong","nghi-phep",
   "phe-duyet","don-tu","tong-quan-kiem-soat",
   "tong-quan-tong-hop","doi-soat-thu-ngan","tra-phi-ship-nha",
   "doi-soat-tien-hang-ngay","kiem-soat-nhap-xuat-kho",
   "tong-quan-ads","bao-cao-hang-ngay","so-sanh-tuan",
   "so-sanh-quy","chien-dich","lead-ban-giao",
   "chi-phi-quang-cao","bao-cao-ads","tong-quan-shopee",
   "don-shopee","ban-giao-kho-san","hoan-huy-san",
   "doi-soat-san","bao-cao-giam-doc","tong-quan-nhan-su"
  ].forEach(function(s){DATE[s]=1;});
  var SEARCH={
    "nhan-su":"Tìm họ tên, SĐT, Gmail, bộ phận không dấu…",
    "nhan-vien-dang-lam":"Tìm nhân viên…",
    "hop-dong":"Tìm nhân viên, hợp đồng…",
    "nghi-phep":"Tìm nhân viên, đơn nghỉ…",
    "don-shopee":"Tìm mã đơn, khách, sản phẩm…",
    "hoan-huy-san":"Tìm mã đơn, sản phẩm…",
    "van-de-he-thong":"Tìm vấn đề…",
    "cai-tien":"Tìm cải tiến…",
    "chien-dich":"Tìm chiến dịch…",
    "lead-ban-giao":"Tìm lead, Sale…",
    "cai-dat":"Tìm trong mục này…",
    "cai-dat-tai-khoan":"Tìm trong mục này…",
    "cai-dat-phan-quyen":"Tìm trong mục này…",
    "cai-dat-bao-mat":"Tìm trong mục này…",
    "cai-dat-ket-noi":"Tìm trong mục này…",
    "cai-dat-nghiep-vu":"Tìm trong mục này…",
    "cai-dat-du-lieu":"Tìm trong mục này…",
    "cai-dat-giao-dien":"Tìm trong mục này…"
    /* cai-dat-nhat-ky: June bỏ hẳn tìm kiếm/lọc 15:53
       01/01/2027 nên không khai báo tìm kiếm. */
  };
  function tabsAttr(items,attr,active){
    return {active:active,tabs:items.map(function(x){
      return {label:x[1],attr:attr,value:x[0]};})};
  }
  var EXPLICIT={
    "cai-dat-ket-noi":tabsAttr(
      [["overview","Tổng quan"],["neon","Neon & đường truyền"],
       ["platform","POS · Drive · Máy chủ"],
       ["key","Key POS nhân viên"],
       ["alerts","Cảnh báo & xử lí"]],
      "data-vt-conn-tab","overview"),
    "don-tu":Object.assign(tabsAttr(
      [["phep","Đơn xin nghỉ phép"],["purchase","Đề xuất mua hàng"],
       ["ot","Đăng kí OT"],["resign","Đơn xin nghỉ việc"],
       ["explain","Giải trình chấm công"]],
      "data-vt471-tab","phep"),
      {actions:[["+ Tạo đơn của tôi","","data-vt471-create"]]}),
    "bao-cao-hang-ngay":{date:"Hôm nay",
      actions:[["Điền báo cáo hằng ngày","","","", "bao-cao-hang-ngay"]]},
    "tong-quan-ads":{date:"Hôm nay",
      actions:[["Điền báo cáo hằng ngày","","","", "bao-cao-hang-ngay"]]},
    "so-sanh-tuan":{date:"Tuần này"},
    "so-sanh-quy":{date:"Quý này"}
  };
  function screenDef(dept,screen){
    if(typeof S==="undefined")return null;
    return S[dept+":"+screen]
      ||(dept==="giamdoc"?S["admin:"+screen]:null)
      ||(dept==="ketoan-th"?S["ketoan:"+screen]:null)
      ||null;
  }
  function headActions(dept,screen){
    /* Giám đốc chỉ xem: không dựng nút thao tác từ định
       nghĩa Admin, tránh hiện nút ngoài quyền. */
    if(dept==="giamdoc")return [];
    var def=screenDef(dept,screen);
    return ((def&&def.headActs)||[]).filter(function(a){
      /* June đã bỏ nút Thêm phí ship 30/12/2026. */
      return a&&a[0]&&a[1]!=="kt-ship-pay-new";
    }).map(function(a){
      /* headActs: [nhãn, act, arg, tone, icon] */
      return [a[0],a[1]||"","",a[2]||""];
    });
  }
  function hubTabs(dept,screen){
    if(dept!=="admin"&&dept!=="giamdoc")return null;
    if(typeof TREE_HUBS==="undefined")return null;
    var prefer={"giam-sat-cham-cong":"luong-thuong-phat",
      "luong":"luong-thuong-phat","loi-phat":"luong-thuong-phat",
      "cay-van-hanh":"cay-luong-kin",
      "luong-kin-van-hanh":"cay-luong-kin"};
    var hubs=Object.assign({},TREE_HUBS,{
      "cay-luong-kin":{items:[["cay-van-hanh","Cây vận hành"],
        ["luong-kin-van-hanh","Luồng kín"]]}});
    var found=null,foundId="";
    if(prefer[screen]&&hubs[prefer[screen]]){
      found=hubs[prefer[screen]];foundId=prefer[screen];
    }else{
      Object.keys(hubs).some(function(id){
        return (hubs[id].items||[]).some(function(it){
          if(it[0]===screen){found=hubs[id];foundId=id;return true;}
          return false;
        });
      });
    }
    if(!found)return null;
    /* Cùng luật 0473: hub Nhân sự/Sale và màn đã là tab
       chính sidebar không hiện thanh hub trùng. */
    if(foundId==="hcns-nhan-su"||foundId==="kd-sale")return null;
    if(foundId!=="luong-thuong-phat"&&screen!=="cay-van-hanh"
        &&screen!=="luong-kin-van-hanh"){
      var d=(typeof DEPTS!=="undefined")?DEPTS[dept]:null;
      var sidebarMain=screen==="nhan-su"||(!!d&&(d.groups||[])
        .some(function(g){return (g[1]||[]).some(
          function(it){return it[0]===screen;});}));
      if(sidebarMain)return null;
    }
    return {active:screen,tabs:(found.items||[])
      .filter(function(it){return it[0]!=="bao-cao-sale";})
      .map(function(it){return {label:it[1],go:it[0]};})};
  }
  function declare(dept,screen){
    if(!TARGET[dept]||LOCKED[dept]||!screen)return;
    var key=dept+":"+screen;
    if(REG[key])return;
    var def=Object.assign({},EXPLICIT[screen]||{});
    var hub=hubTabs(dept,screen);
    if(hub&&!def.tabs){def.tabs=hub.tabs;def.active=hub.active;}
    if(SEARCH[screen]&&!def.search)def.search=SEARCH[screen];
    if(DATE[screen]&&!def.date)def.date="Hôm nay";
    var acts=headActions(dept,screen);
    if(acts.length&&!def.actions)def.actions=acts;
    REG[key]=(def.tabs||def.actions||def.search||def.date)
      ?def:{bar:null};
  }
  /* Phủ toàn bộ route hiện có: menu bộ phận + định nghĩa
     màn S + tiêu đề TITLES. Màn mới thêm sau vẫn được
     khai báo bar:null đồng bộ khi chuyển màn (dưới). */
  Object.keys(TARGET).forEach(function(dept){
    var d=(typeof DEPTS!=="undefined")?DEPTS[dept]:null;
    if(d){
      (d.tabs||[]).forEach(function(it){declare(dept,it[0]);});
      (d.groups||[]).forEach(function(g){
        (g[1]||[]).forEach(function(it){declare(dept,it[0]);});
      });
      if(d.home)declare(dept,d.home);
      if(d.bell)declare(dept,d.bell);
      if(d.acct)declare(dept,d.acct);
    }
    declare(dept,"chuc-nang");
    declare(dept,"thong-bao");
    declare(dept,"quy-trinh-quy-dinh");
    declare(dept,"tai-khoan");
    declare(dept,"don-tu");
    declare(dept,"phe-duyet");
    declare(dept,"lich-lam-viec");
    declare(dept,"cham-cong-ca-nhan");
  });
  ["cai-dat","cai-dat-tai-khoan","cai-dat-phan-quyen",
   "cai-dat-bao-mat","cai-dat-ket-noi","cai-dat-nghiep-vu",
   "cai-dat-du-lieu","cai-dat-nhat-ky","cai-dat-giao-dien",
   "cai-dat-ca-nhan"].forEach(function(screen){
    declare("admin",screen);declare("giamdoc",screen);
  });
  if(typeof S!=="undefined")Object.keys(S).forEach(function(key){
    var p=key.split(":");
    if(p.length>=2)declare(p[0],p.slice(1).join(":"));
  });
  if(typeof TITLES!=="undefined")
    Object.keys(TITLES).forEach(function(key){
      var p=key.split(":");
      if(p.length>=2)declare(p[0],p.slice(1).join(":"));
    });
  window.__vtAppShellRegistry496Count=Object.keys(REG).length;
  /* Route đích chưa từng khai báo (màn mới/alias): khai báo
     ngay trước khi 0495 gắn khung, vẫn đồng bộ trước data. */
  if(typeof go==="function"){
    var origGo=go;
    go=function(screen){
      if(typeof state!=="undefined"){
        var target=String(screen||"");
        if(target.indexOf(":")>=0)target=target.split(":").slice(1).join(":");
        declare(String(state.dept||""),target);
      }
      return origGo(screen);
    };
    window.go=go;
  }
  if(typeof state!=="undefined"){
    declare(String(state.dept||""),String(state.screen||""));
    if(typeof window.__vtAppShellMount==="function")
      window.__vtAppShellMount(String(state.dept||""),
        String(state.screen||""));
  }
})();
