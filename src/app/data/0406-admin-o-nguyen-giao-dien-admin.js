"use strict";
/* v66: tài khoản Admin/Giám đốc/Quản trị vai trò Admin thao tác
   mọi việc ở nguyên giao diện Admin. Nút/link Kho/Sale/Ship/
   Vận đơn chỉ thay nội dung trong Admin, giữ sidebar/menu/route
   Admin. Nhân viên thường giữ đúng giao diện bộ phận của mình. */
(function(){
  function user(){return window.VITOT_AUTH_USER||{};}
  function homeDept(){
    var u=user(),d=u.dept||"";
    if(d==="giamdoc"||u.director)return "giamdoc";
    if(d==="admin"||u.admin||(d==="quantri"&&/\badmin\b/i.test(u.role||"")))
      return "admin";
    return "";
  }
  var MAP={
    "sale:chuong-trinh":"chuong-trinh-sale",
    "sale:phieu-can":"phieu-can-admin",
    "kho:phieu-can":"phieu-can-admin",
    "kho:trang-chu":"kho-so","kho:nhap-hang":"nhap-hang-admin",
    "kho:xuat-hang":"xuat-hang-admin","kho:kiem-kho":"kho-so",
    "kho:che-bien":"kho-so","kho:doi-soat":"kho-so",
    "kho:tra-cuu-ton":"kho-so","kho:lich-su":"kho-so",
    "kho:de-xuat-nhap":"de-xuat-nhap",
    "sale:trang-chu":"tong-quan-sale","sale:bao-cao-ngay":"bao-cao-sale",
    "sale:kpi-cua-toi":"tong-quan-sale","sale:lich-lam":"lich-sale",
    "sale:cham-cong":"giam-sat-cham-cong","sale:ot":"lich-sale",
    "ship:don-cua-toi":"don-ship-admin","ship:anh-bill":"anh-bill-admin",
    "ship:tien-cua-toi":"tien-ship-admin","ship:trang-chu":"van-don-giam-sat",
    "vandon:tong-quan-dvvc":"van-don-giam-sat",
    "vandon:giam-sat-ship":"van-don-giam-sat",
    "vandon:dieu-phoi":"van-don-giam-sat",
    "vandon:doi-soat-cod":"doi-soat-dvvc",
    "thungan:doi-soat-cod":"doi-soat-dvvc"
  };
  var SCREEN_MAP={
    "chuong-trinh":"chuong-trinh-sale","phieu-can":"phieu-can-admin",
    "nhap-hang":"nhap-hang-admin","xuat-hang":"xuat-hang-admin",
    "kiem-kho":"kho-so","che-bien":"kho-so","doi-soat":"kho-so",
    "tra-cuu-ton":"kho-so","don-cua-toi":"don-ship-admin",
    "anh-bill":"anh-bill-admin","tien-cua-toi":"tien-ship-admin",
    "bao-cao-ngay":"bao-cao-sale","lich-lam":"lich-sale",
    "cham-cong":"giam-sat-cham-cong","dieu-phoi":"van-don-giam-sat",
    "giam-sat-ship":"van-don-giam-sat","tong-quan-dvvc":"van-don-giam-sat"
  };
  function register(){
    if(typeof def!=="function")return;
    [["phieu-can-admin","Phiếu cân","khoWeigh"],
     ["nhap-hang-admin","Nhập hàng","khoStockIn"],
     ["xuat-hang-admin","Xuất hàng","khoStockOut"],
     ["don-ship-admin","Đơn Ship","shipOrders"],
     ["anh-bill-admin","Ảnh bill","shipBills"],
     ["tien-ship-admin","Tiền Ship","shipMoney"]].forEach(function(x){
      def("admin:"+x[0],{sub:x[1]+" · thao tác trong giao diện Admin",
        src:"real",custom:x[2]});
      TITLES["admin:"+x[0]]=x[1];
    });
  }
  register();
  function target(screen){
    screen=String(screen||"");
    if(MAP[screen])return MAP[screen];
    var p=screen.split(":");
    if(p.length===2){
      if(p[0]==="admin"||p[0]==="giamdoc")return p[1];
      return MAP[screen]||SCREEN_MAP[p[1]]||"tong-quan";
    }
    return SCREEN_MAP[screen]||screen;
  }
  function stay(screen){
    var home=homeDept();if(!home)return null;
    state.dept=home;
    if(typeof syncDeptSeg==="function")syncDeptSeg();
    return target(screen);
  }
  var origGo=go;
  go=function(screen){
    var t=stay(screen);
    return origGo(t||screen);
  };
  window.go=go;
  var origSetDept=setDept;
  setDept=function(dept){
    var home=homeDept();
    if(home){
      var screen=MAP[dept+":"+state.screen]||SCREEN_MAP[state.screen]
        ||DEPTS[home].home;
      state.dept=home;
      if(typeof syncDeptSeg==="function")syncDeptSeg();
      return origGo(screen);
    }
    return origSetDept(dept);
  };
  window.setDept=setDept;
  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    var home=homeDept();
    if(home&&kind==="go"){
      state.dept=home;
      if(typeof syncDeptSeg==="function")syncDeptSeg();
      return origGo(target(arg));
    }
    if(home&&kind==="dept"){
      return setDept(arg);
    }
    return origHandleAct(kind,arg,label,el);
  };
  window.handleAct=handleAct;
  var origRender=renderScreen;
  renderScreen=function(opts){
    var home=homeDept();
    if(home&&state.dept!==home){
      state.screen=MAP[state.dept+":"+state.screen]
        ||SCREEN_MAP[state.screen]||DEPTS[home].home;
      state.dept=home;
      if(typeof syncDeptSeg==="function")syncDeptSeg();
    }
    return origRender(opts);
  };
  window.renderScreen=renderScreen;
  /* Link trực tiếp /kho/... /sale/... /ship/... bằng Admin:
     nội dung tương ứng trong Admin, route tự sửa /admin/... */
  document.addEventListener("click",function(e){
    var home=homeDept();if(!home)return;
    var a=e.target.closest&&e.target.closest("a[href]");
    if(!a)return;
    var href=a.getAttribute("href")||"";
    var m=href.match(/^\/(kho|sale|ship|vandon|thungan)\/([\w-]+)/);
    if(!m)return;
    e.preventDefault();e.stopPropagation();
    state.dept=home;origGo(target(m[1]+":"+m[2]));
  },true);
})();
