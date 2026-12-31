"use strict";
(function(){
  /* Lấy đúng mục menu hiện có (giữ icon/huy hiệu gốc), đổi
     nhãn hiển thị khi cấu trúc mới gọi tên ngắn hơn */
  function takeItem(dept,screen,label){
    var found=null;
    (DEPTS[dept].groups||[]).forEach(function(g){
      g[1].forEach(function(it){
        if(it[0]===screen&&!found) found=it.slice();
      });
    });
    if(!found) found=[screen,label||screen,"grid"];
    if(label) found[1]=label;
    return found;
  }
  function buildGroups(dept,spec,dropScreens){
    var used={},groups=spec.map(function(g){
      return [g[0],g[2].map(function(entry){
        var screen=typeof entry==="string"?entry:entry[0];
        var label=typeof entry==="string"?null:entry[1];
        used[screen]=true;
        return takeItem(dept,screen,label);
      }),g[1]];
    });
    /* Mọi chức năng phải ánh xạ rõ ràng vào một nhóm trong
       cấu trúc trên. Mục chưa ánh xạ (trừ mục chủ ý chuyển
       đi) không tự rơi vào nhóm cuối: giữ ngoài menu và báo
       cảnh báo để bổ sung ánh xạ, tránh trùng/lạc vị trí. */
    var leftovers=[];
    (DEPTS[dept].groups||[]).forEach(function(g){
      g[1].forEach(function(it){
        if(!used[it[0]]
            &&(dropScreens||[]).indexOf(it[0])<0
            &&leftovers.indexOf(it[0])<0){
          leftovers.push(it[0]);
        }
      });
    });
    if(leftovers.length&&window.console&&console.warn)
      console.warn("[Vitot demo] Chức năng chưa ánh xạ nhóm menu:",
        dept,leftovers.join(", "));
    DEPTS[dept].groups=groups;
    return groups;
  }
  var CONG_VIEC=["lich-lam-viec","cham-cong-ca-nhan",
    "thong-bao","quy-trinh-quy-dinh","de-xuat","don-tu",
    "nhac-viec","loi-cua-toi","cay-luong-kin"];
  function congViec(dept,extra){
    var items=CONG_VIEC.filter(function(s){
      return (extra||[]).indexOf(s)<0;
    }).filter(function(s){
      return s==="lich-lam-viec"||s==="cham-cong-ca-nhan"
        ||s==="thong-bao"||s==="quy-trinh-quy-dinh"
        ||s==="de-xuat"||s==="don-tu"
        ||DEPTS[dept].groups.some(function(g){
          return g[1].some(function(it){ return it[0]===s; });
        });
    });
    return ["Tiện ích chung","file",items];
  }
  var DROP_PERSONAL=["tai-khoan","cai-dat-ca-nhan"];

  /* ----- Admin + Giám đốc: đúng 8 mục theo thứ tự ----- */
  buildGroups("admin",[
    ["Tổng quan","grid",[
      ["tong-quan","Tổng quan"],
      "doanh-thu-3-luong-tong","doanh-thu-3-luong",
      "kiem-soat-ngoai-le","phe-duyet"]],
    ["Kinh doanh","chart",[
      ["tong-quan-sale","Tổng quan Sale"],
      ["ke-hoach-kpi","Kế hoạch KPI"],
      ["bao-cao-sale","Báo cáo Sale"],
      ["chuong-trinh-sale","Chương trình Sale"],
      ["danh-gia","Đánh giá"],
      "marketing",["san-tmdt","Shopee"]]],
    ["Vận hành","truck",["vh-kho","vh-van-don"]],
    ["HCNS","users",["hcns-nhan-su","luong-thuong-phat"]],
    ["Tài chính","wallet",["ke-toan","thu-ngan"]],
    ["Giám sát vận hành","chart",[
      ["tong-quan-he-thong","Tổng quan"],
      ["cay-luong-kin","Luồng kín"],
      ["luong-kin-diem-nghen","Điểm nghẽn"],
      "van-de-he-thong","cai-tien"]],
    ["Cài đặt","settings",["cai-dat"]],
    ["Tiện ích chung","file",[
      "lich-lam-viec","cham-cong-ca-nhan","thong-bao",
      "quy-trinh-quy-dinh","de-xuat","don-tu"]]
  ],DROP_PERSONAL.concat(["vh-ship","cai-dat-tai-khoan",
    "cai-dat-phan-quyen","cai-dat-bao-mat","cai-dat-ket-noi",
    "cai-dat-nghiep-vu","cai-dat-du-lieu","cai-dat-nhat-ky",
    "cai-dat-giao-dien"]));
  DEPTS.giamdoc.groups=DEPTS.admin.groups;
  DEPTS.giamdoc.tabs=DEPTS.admin.tabs;
  TITLES["admin:tong-quan"]="Tổng quan";
  TITLES["giamdoc:tong-quan"]="Tổng quan";
  TITLES["admin:san-tmdt"]="Shopee";
  TITLES["giamdoc:san-tmdt"]="Shopee";
  [["tong-quan-sale","Tổng quan Sale"],["ke-hoach-kpi","Kế hoạch KPI"],
   ["bao-cao-sale","Báo cáo Sale"],["chuong-trinh-sale","Chương trình Sale"],
   ["danh-gia","Đánh giá"]].forEach(function(x){
     TITLES["admin:"+x[0]]=x[1]; TITLES["giamdoc:"+x[0]]=x[1];
   });
  TITLES["admin:luong-kin-diem-nghen"]="Điểm nghẽn";
  TITLES["giamdoc:luong-kin-diem-nghen"]="Điểm nghẽn";

  /* ----- Các bộ phận: cùng nguyên tắc, giữ nghiệp vụ ----- */
  buildGroups("sale",[
    ["Tổng quan","grid",
      ["trang-chu","bao-cao-ngay","kpi-cua-toi"]],
    ["Kinh doanh","chart",["chuong-trinh","phieu-can"]],
    congViec("sale")
  ],DROP_PERSONAL);
  buildGroups("kho",[
    ["Tổng quan","grid",[["trang-chu","Tổng quan"]]],
    ["Vận hành","box",["nhap-hang","xuat-hang","kiem-kho",
      "che-bien","phieu-can","doi-soat","tra-cuu-ton",
      "de-xuat-nhap","lich-su"]],
    congViec("kho")
  ],DROP_PERSONAL);
  buildGroups("vandon",[
    ["Tổng quan","grid",[["tong-quan-dvvc","Tổng quan"]]],
    ["Vận hành","truck",
      ["giam-sat-ship","dieu-phoi","doi-soat-cod"]],
    congViec("vandon")
  ],DROP_PERSONAL);
  buildGroups("ship",[
    ["Vận hành","truck",["don-cua-toi","anh-bill"]],
    ["Tài chính","wallet",["tien-cua-toi"]],
    congViec("ship")
  ],DROP_PERSONAL);
  buildGroups("hcns",[
    ["HCNS","users",["tong-quan-nhan-su","nhan-su",
      "cham-cong","nghi-phep","hop-dong","luong"]],
    congViec("hcns")
  ],DROP_PERSONAL);
  buildGroups("ketoan",[
    ["Tài chính","shield",["tong-quan-kiem-soat",
      "doi-soat-thu-ngan","tra-phi-ship-nha",
      "doi-soat-tien-hang-ngay","kiem-soat-nhap-xuat-kho"]],
    congViec("ketoan")
  ],DROP_PERSONAL);
  buildGroups("ketoan-th",[
    ["Tài chính","chart",["tong-quan-tong-hop",
      "tong-quan-kiem-soat","doi-soat-thu-ngan",
      "tra-phi-ship-nha","doi-soat-tien-hang-ngay",
      "kiem-soat-nhap-xuat-kho"]],
    congViec("ketoan-th")
  ],DROP_PERSONAL);
  buildGroups("thungan",[
    ["Tài chính","wallet",["tong-quan-thu-tien",
      "cod-ship-nop","tien-mat-chuyen-khoan",
      "doi-soat-cuoi-ngay","phi-ship-quay","bao-cao-ca"]],
    congViec("thungan")
  ],DROP_PERSONAL);
  buildGroups("quantri",[
    ["Giám sát vận hành","chart",[
      ["tong-quan-he-thong","Tổng quan"],
      ["cay-luong-kin","Luồng kín"],
      ["luong-kin-diem-nghen","Điểm nghẽn"],
      "van-de-he-thong",["cai-tien","Cải tiến"],
      "bao-cao-giam-doc","app-du-lieu-ket-noi"]],
    congViec("quantri",["cay-luong-kin"])
  ],DROP_PERSONAL);
  TITLES["quantri:luong-kin-diem-nghen"]="Điểm nghẽn";
  buildGroups("mkt",[
    ["Kinh doanh","megaphone",["tong-quan-ads","chien-dich",
      "lead-ban-giao","chi-phi-quang-cao","bao-cao-ads"]],
    congViec("mkt")
  ],DROP_PERSONAL);
  buildGroups("shopee",[
    ["Kinh doanh","store",["tong-quan-shopee","don-shopee",
      "ban-giao-kho-san","hoan-huy-san","doi-soat-san"]],
    congViec("shopee")
  ],DROP_PERSONAL);

  /* Màn con/hub sáng đúng nhóm mới (Admin/Giám đốc) */
  if(typeof TREE_SCREEN_GROUP!=="undefined"){
    DEPTS.admin.groups.forEach(function(g,gi){
      g[1].forEach(function(it){
        TREE_SCREEN_GROUP[it[0]]=gi;
      });
    });
    if(typeof TREE_HUBS!=="undefined")
      Object.keys(TREE_HUBS).forEach(function(hubId){
        var gi=TREE_SCREEN_GROUP[hubId];
        (TREE_HUBS[hubId].items||[]).forEach(function(it){
          if(gi!=null) TREE_SCREEN_GROUP[it[0]]=gi;
        });
      });
    [["nhac-viec",0],["cay-van-hanh",5],
     ["luong-kin-van-hanh",5],["cham-cong-ca-nhan",7],
     ["cai-dat-ca-nhan",7],["don-tu",7],
     ["giam-sat-cham-cong",3],["ca-chuan",3],
     ["app-ket-noi",6],["phan-quyen",6],["theo-doi",6],
     ["du-lieu-ket-noi",6]].forEach(function(x){
      TREE_SCREEN_GROUP[x[0]]=x[1];
    });
    ["cai-dat","cai-dat-tai-khoan","cai-dat-phan-quyen",
     "cai-dat-bao-mat","cai-dat-ket-noi","cai-dat-nghiep-vu",
     "cai-dat-du-lieu","cai-dat-nhat-ky","cai-dat-giao-dien"]
      .forEach(function(s){ TREE_SCREEN_GROUP[s]=6; });
  }
  if(typeof ADMIN_DETAIL_GROUP!=="undefined"){
    ADMIN_DETAIL_GROUP["bo-phan-sale"]=1;
    ADMIN_DETAIL_GROUP["bo-phan-kho"]=2;
    ADMIN_DETAIL_GROUP["bo-phan-giao-hang"]=2;
    ADMIN_DETAIL_GROUP["bo-phan-nhan-su"]=3;
  }

  /* ----- Accordion: chỉ một nhóm mở ----- */
  var vtOpen={}; /* dept -> gi đang mở, null = đóng hết */
  var SET_SCREENS=["cai-dat","cai-dat-tai-khoan",
    "cai-dat-phan-quyen","cai-dat-bao-mat","cai-dat-ket-noi",
    "cai-dat-nghiep-vu","cai-dat-du-lieu","cai-dat-nhat-ky",
    "cai-dat-giao-dien"];
  function isSettingsGroup(dept,gi){
    return (dept==="admin"||dept==="giamdoc")&&gi===6;
  }
  function containingGroup(dept,screen){
    var groups=DEPTS[dept].groups||[];
    for(var gi=0;gi<groups.length;gi++)
      if(groups[gi][1].some(function(it){
        return it[0]===screen; })) return gi;
    if(dept==="admin"||dept==="giamdoc"){
      if(typeof TREE_SCREEN_GROUP!=="undefined"
          &&TREE_SCREEN_GROUP[screen]!=null)
        return TREE_SCREEN_GROUP[screen];
      if(typeof TREE_SCREEN_HUB!=="undefined"
          &&TREE_SCREEN_HUB[screen])
        return containingGroup(dept,TREE_SCREEN_HUB[screen]);
    }
    return null;
  }
  function desiredOpen(dept){
    if(Object.prototype.hasOwnProperty.call(vtOpen,dept))
      return vtOpen[dept];
    return containingGroup(dept,state.screen);
  }
  /* Bấm đầu nhóm: mở nhóm này, thu nhóm khác; bấm lại đóng.
     Riêng Cài đặt là một mục điều hướng thẳng tới tổng quan
     8 nhóm, không mở danh sách con trong Sidebar. */
  document.addEventListener("click",function(e){
    if(!e.target.closest) return;
    if(e.target.closest("[data-cfg-act],.cfg-ctl")) return;
    var btn=e.target.closest("[data-nav-toggle]");
    if(!btn||!btn.closest("#sideNav,.ds-nav-drawer")) return;
    var gi=Number(btn.getAttribute("data-nav-toggle"));
    if(isSettingsGroup(state.dept,gi)){
      e.preventDefault(); e.stopPropagation();
      var inDrawer=!!btn.closest(".ds-nav-drawer");
      go("cai-dat");
      if(inDrawer){
        var bd=document.querySelector(".ds-nav-backdrop");
        if(bd&&!bd.hidden) bd.click();
      }
      return;
    }
    vtOpen[state.dept]=desiredOpen(state.dept)===gi?null:gi;
  },true);
  /* Điều hướng tới màn nào mở đúng nhóm của màn đó */
  var vtSbOrigGo=go;
  go=function(screen){
    vtSbOrigGo(screen);
    var gi=containingGroup(state.dept,state.screen);
    if(gi!=null)
      vtOpen[state.dept]=isSettingsGroup(state.dept,gi)
        ?null:gi;
    if(typeof renderNav==="function") renderNav();
  };
  var vtSbOrigSetDept=setDept;
  setDept=function(dept){
    vtSbOrigSetDept(dept);
    if(!Object.prototype.hasOwnProperty.call(vtOpen,dept)){
      var gi=containingGroup(dept,state.screen);
      if(gi!=null&&!isSettingsGroup(dept,gi))
        vtOpen[dept]=gi;
    }
    if(typeof renderNav==="function") renderNav();
  };

  /* Vẽ Sidebar: chuẩn hóa trạng thái mở trước khi vẽ, rồi
     gỡ badge trùng ở nhóm đang mở và mục Tổng quan đứng
     riêng cũ (đã gộp vào nhóm Tổng quan) */
  var vtSbOrigRenderNav=renderNav;
  renderNav=function(){
    var dept=state.dept;
    var open=desiredOpen(dept);
    if(isSettingsGroup(dept,open)) open=null;
    (DEPTS[dept].groups||[]).forEach(function(g,gi){
      state.navOpen[dept+":"+gi]=(gi===open);
    });
    vtSbOrigRenderNav();
    var nav=$("sideNav");
    if(!nav) return;
    if(isAdminLike()){
      var standalone=nav.querySelector(
        '.nav-item[data-go="tong-quan"]:not(.in-group)');
      if(standalone) standalone.remove();
    }
    nav.querySelectorAll(
      '.nav-group-btn[aria-expanded="true"] .bdg')
      .forEach(function(b){ b.remove(); });
    if(isAdminLike()){
      var setBtn=nav.querySelector(
        '[data-nav-toggle="6"]');
      if(setBtn){
        setBtn.classList.add("vt-nav-single");
        setBtn.setAttribute("aria-expanded","false");
        var inSettings=SET_SCREENS.indexOf(state.screen)>=0;
        setBtn.classList.toggle("current",inSettings);
        var pending=0;
        try{
          pending=(adminBadge("cai-dat-bao-mat")||0)
            +(adminBadge("cai-dat-ket-noi")||0)
            +(adminBadge("cai-dat-phan-quyen")||0);
        }catch(err){ pending=0; }
        var old=setBtn.querySelector(".bdg");
        if(old) old.remove();
        if(pending){
          var bdg=document.createElement("span");
          bdg.className="bdg";
          bdg.textContent=pending;
          var chev=setBtn.querySelector(".nav-chev");
          if(chev) setBtn.insertBefore(bdg,chev);
          else setBtn.appendChild(bdg);
        }
      }
    }
  };

  /* Drawer Mobile áp dụng đúng chuẩn hóa như Sidebar PC:
     không badge trùng cha/con, Cài đặt là mục điều hướng
     trực tiếp không chevron, không mục Tổng quan đứng riêng.
     Drawer sao chép HTML Sidebar đã chuẩn hóa; lớp này giữ
     đúng chuẩn cả khi Drawer được vẽ lại. */
  var vtDrawerNormBusy=false;
  function vtNormalizeDrawer(){
    if(vtDrawerNormBusy) return;
    var body=document.querySelector(".ds-nav-body");
    if(!body) return;
    vtDrawerNormBusy=true;
    try{
      if(isAdminLike()){
        var standalone=body.querySelector(
          '.nav-item[data-go="tong-quan"]:not(.in-group)');
        if(standalone) standalone.remove();
      }
      body.querySelectorAll(
        '.nav-group-btn[aria-expanded="true"] .bdg')
        .forEach(function(b){ b.remove(); });
      if(isAdminLike()){
        var setBtn=body.querySelector('[data-nav-toggle="6"]');
        if(setBtn){
          if(!setBtn.classList.contains("vt-nav-single"))
            setBtn.classList.add("vt-nav-single");
          if(setBtn.getAttribute("aria-expanded")!=="false")
            setBtn.setAttribute("aria-expanded","false");
          var inSettings=SET_SCREENS.indexOf(state.screen)>=0;
          if(setBtn.classList.contains("current")!==inSettings)
            setBtn.classList.toggle("current",inSettings);
          var pending=0;
          try{
            pending=(adminBadge("cai-dat-bao-mat")||0)
              +(adminBadge("cai-dat-ket-noi")||0)
              +(adminBadge("cai-dat-phan-quyen")||0);
          }catch(err){ pending=0; }
          var old=setBtn.querySelector(".bdg");
          if(pending&&(!old
              ||old.textContent!==String(pending))){
            if(old) old.remove();
            var bdg=document.createElement("span");
            bdg.className="bdg";
            bdg.textContent=pending;
            var chev=setBtn.querySelector(".nav-chev");
            if(chev) setBtn.insertBefore(bdg,chev);
            else setBtn.appendChild(bdg);
          }else if(!pending&&old) old.remove();
        }
      }
    }finally{ vtDrawerNormBusy=false; }
  }
  var vtDrawerEl=document.querySelector(".ds-nav-drawer");
  if(vtDrawerEl&&window.MutationObserver)
    new MutationObserver(vtNormalizeDrawer)
      .observe(vtDrawerEl,{childList:true,subtree:true});

  /* Quy trình Admin ghi rõ cấu trúc Sidebar mới */
  if(typeof RULES!=="undefined"&&RULES.admin
      &&!RULES.admin.rules.some(function(r){
        return r.indexOf("Tiện ích chung")>=0; }))
    RULES.admin.rules.push("Sidebar theo thứ tự: Tổng quan, "
      +"Kinh doanh (Sale, Marketing, Shopee), Vận hành (Kho, "
      +"Vận đơn, Ship), HCNS, Tài chính, Giám sát vận hành "
      +"(Tổng quan, Luồng kín, Điểm nghẽn, Vấn đề hệ thống, "
      +"Cải tiến), Cài đặt mở thẳng trang tổng quan 8 nhóm, "
      +"Tiện ích chung (Lịch làm việc, Chấm công, "
      +"Thông báo, Quy trình & Quy định, Đề xuất, Đơn từ). "
      +"Chỉ mở một nhóm tại một thời điểm; Cài đặt cá nhân "
      +"nằm ở menu tài khoản cuối Sidebar.");
  renderNav();
  if(typeof renderScreen==="function") renderScreen();
})();


/* ============================================================
   OPTIMIZE SHARED WORK SCHEDULE (19/12/2026, chỉ demo)
   Lịch làm việc chỉ còn: banner đăng kí (Admin), lịch đăng kí
   tháng gọn, bảng lịch tuần (nội dung chính, cuộn riêng trong
   vùng bảng, cố định tiêu đề ngày + cột tên nhân viên) và
   đổi lịch chờ duyệt. Bảng chấm công đội không lặp lại dưới
   Lịch làm việc nữa — dữ liệu/chức năng giữ nguyên ở trang
   Chấm công riêng trong Tiện ích chung (CUSTOM.commonAtt
   vẫn gồm attTeamPanel), nút "Chấm công của tôi" trong lịch
   tháng là liên kết điều hướng sang đó. Vùng bảng gắn
   data-scroll-box nên vị trí cuộn ngang/dọc được giữ khi cập
   nhật dữ liệu, không nhảy về đầu trang.
   ============================================================ */
