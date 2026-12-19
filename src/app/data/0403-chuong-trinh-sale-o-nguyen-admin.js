"use strict";
/* v59: June đính chính — Admin bấm Chương trình Sale không
   sang giao diện Sale. Ở nguyên Admin (sidebar/menu Admin),
   tạo/sửa trong tab nội dung của màn Admin; Sale chỉ xem,
   tải ảnh, sao chép, chia sẻ.
   Nguyên nhân cũ: lối tắt trong hub Sale của Admin trỏ màn
   "chuong-trinh" (màn Sale) nên bị viết lại thành
   sale:chuong-trinh và Admin-like bị chuyển bộ phận Sale. */
(function(){
  function user(){return window.VITOT_AUTH_USER||{};}
  function adminLike(){
    return typeof isAdminLike==="function"&&isAdminLike();
  }
  /* Tài khoản gốc là Sale (kể cả giám sát/quản lí Sale):
     giao diện Sale chỉ xem, không tạo/sửa/kết thúc/xóa. */
  function saleViewer(){
    return state.dept==="sale";
  }
  function openAdminPromo(){
    /* Giám đốc giữ menu Giám đốc (cùng menu Admin);
       còn lại về đúng Admin, kể cả Quản trị vai trò Admin
       hay đang lỡ ở giao diện Sale. */
    var dept=state.dept==="giamdoc"?"giamdoc":"admin";
    if(state.dept!==dept){
      state.dept=dept;
      if(typeof syncDeptSeg==="function")syncDeptSeg();
    }
    origGo("chuong-trinh-sale");
  }

  var origGo=go;
  go=function(screen){
    if(adminLike()&&(screen==="chuong-trinh"
        ||screen==="sale:chuong-trinh")){
      openAdminPromo();return;
    }
    return origGo(screen);
  };
  window.go=go;

  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(adminLike()&&kind==="go"
        &&(arg==="chuong-trinh"||arg==="sale:chuong-trinh")){
      openAdminPromo();return;
    }
    /* Sale chỉ xem: chặn mọi đường tạo/sửa/kết thúc/xóa
       ngay tại giao diện Sale, kể cả quản lí Sale. */
    if(saleViewer()&&(kind==="promo-tab-create"
        ||kind==="promo-tab-save"||kind==="form:promo"
        ||kind==="promo-end"||kind==="promo-del")){
      toast("err","Sale chỉ xem chương trình. "
        +"Admin tạo chương trình ở màn Admin.");
      return;
    }
    return origHandleAct(kind,arg,label,el);
  };
  window.handleAct=handleAct;

  /* Màn Sale: bỏ tab Tạo chương trình + nút Tạo chương trình
     (lớp 0398/0399 từng hiện cho quản lí Sale), chỉ còn
     danh sách xem/tải/sao chép/chia sẻ. */
  CUSTOM.promoSale=function(){
    if(window.vitotLoadPromos)window.vitotLoadPromos(false);
    return promoTable(false);
  };

  /* Tải lại thẳng route /sale/chuong-trinh bằng tài khoản
     Admin/Quản trị: kéo về màn Admin, không ở giao diện Sale.
     Tài khoản gốc Sale giữ nguyên màn Sale chỉ xem. */
  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    if(adminLike()&&state.dept==="sale"
        &&state.screen==="chuong-trinh"
        &&user().dept!=="sale"){
      state.dept="admin";
      state.screen="chuong-trinh-sale";
      if(typeof syncDeptSeg==="function")syncDeptSeg();
    }
    return origRenderScreen(opts);
  };
  window.renderScreen=renderScreen;
})();
