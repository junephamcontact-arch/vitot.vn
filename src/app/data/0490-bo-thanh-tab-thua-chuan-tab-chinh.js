"use strict";
/* v6.010127.45 (June 01/01/2027): bỏ thanh tab thừa
   Kết nối/Dữ liệu/Tổng quan hệ thống/Luồng kín/Vấn đề/Cải tiến.
   Các chức năng giữ nguyên lối vào rõ ràng: Kết nối + Dữ liệu ở
   Cài đặt; Tổng quan/Luồng kín/Điểm nghẽn/Vấn đề/Cải tiến ở
   Giám sát vận hành. Chỉ giao diện/điều hướng hiển thị, không đổi
   backend, dữ liệu, quyền hay luồng vận hành. */
(function(){
  if(window.__vtMainTabs490)return;
  window.__vtMainTabs490=true;

  /* Hub liên kết cũ là nguồn sinh thanh khoanh đỏ trên màn
     Kết nối & đồng bộ. Xóa hub này để 0473 không chèn lại;
     route/màn gốc và sidebar không bị động vào. */
  if(typeof TREE_HUBS!=="undefined")
    delete TREE_HUBS["app-ket-noi-links"];
  if(typeof TREE_SCREEN_HUB!=="undefined"){
    ["cai-dat-ket-noi","cai-dat-du-lieu","tong-quan-he-thong",
     "luong-kin-diem-nghen","van-de-he-thong","cai-tien"]
      .forEach(function(screen){delete TREE_SCREEN_HUB[screen];});
  }

  var NO_HUB_BAR={
    "cai-dat":1,"cai-dat-tai-khoan":1,"cai-dat-phan-quyen":1,
    "cai-dat-bao-mat":1,"cai-dat-ket-noi":1,
    "cai-dat-nghiep-vu":1,"cai-dat-du-lieu":1,
    "cai-dat-nhat-ky":1,"cai-dat-giao-dien":1,
    "tong-quan-he-thong":1,"luong-kin-diem-nghen":1,
    "van-de-he-thong":1,"cai-tien":1
  };

  function polish(){
    if(typeof state==="undefined")return;
    var adminLike=state.dept==="admin"||state.dept==="giamdoc";
    document.body.classList.toggle("vt-admin-pro",adminLike);
    var content=document.getElementById("content");
    if(!content)return;
    content.querySelectorAll(
      '[data-vt473-hub="app-ket-noi-links"]')
      .forEach(function(bar){bar.remove();});
    if(NO_HUB_BAR[state.screen]){
      content.querySelectorAll(".vt473-bar")
        .forEach(function(bar){bar.remove();});
    }
    var screen=content.querySelector(".screen");
    if(screen){
      screen.classList.add("vt-main-pro");
      screen.setAttribute("data-main-screen",state.screen||"");
    }
    /* Tab hub còn lại là điều hướng cấp hai thật (Kho, Vận đơn,
       Kế toán...): giữ một thanh segmented duy nhất, chuẩn nút. */
    content.querySelectorAll(".vt473-bar").forEach(function(bar){
      bar.classList.add("vt-main-tabs");
      bar.querySelectorAll(".vt473-tab").forEach(function(tab){
        tab.classList.add("fchip");
        if(tab.classList.contains("on"))
          tab.setAttribute("aria-current","page");
        else tab.removeAttribute("aria-current");
      });
    });
  }

  if(typeof renderScreen==="function"){
    var orig=renderScreen;
    renderScreen=function(opts){
      var out=orig(opts);
      polish();
      return out;
    };
    window.renderScreen=renderScreen;
  }
  polish();
})();
