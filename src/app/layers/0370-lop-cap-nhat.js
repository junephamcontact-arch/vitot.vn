"use strict";
(function infoDecorateCfgHint(){
  var hint=document.querySelector(".cfg-hint");
  if(!hint||document.getElementById("cfgInfoBulb")) return;
  infoCfgHintText=infoTextOf(hint).replace(
    "Chữ mô tả nhỏ đã bỏ hẳn khỏi mặt chính; bấm vào chính mục/hàng để mở màn hoặc bảng chi tiết riêng.",
    "Công thức, nguồn dữ liệu và hướng dẫn thao tác nằm trong icon bóng đèn cạnh tiêu đề; bấm bóng đèn mới mở.");
  hint.remove();
  var head=document.querySelector(".cfg-bar-head b");
  if(!head) return;
  var btn=document.createElement("button");
  btn.type="button";
  btn.id="cfgInfoBulb";
  btn.className="guide-btn info-bulb-btn";
  btn.innerHTML=ic("bulb");
  btn.setAttribute("aria-label","Hướng dẫn tùy chỉnh giao diện");
  btn.setAttribute("title","Hướng dẫn tùy chỉnh giao diện");
  btn.setAttribute("aria-haspopup","dialog");
  head.insertAdjacentElement("afterend",btn);
})();
