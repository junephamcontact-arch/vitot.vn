/* v1.191226.22 — Production chuẩn demo.
   Cơ chế: code demo là nền duy nhất (layout/màu/font/padding/bo
   góc/hover/responsive giữ nguyên). Lớp dữ liệu/logic phía sau
   (0384-0392) chỉ điền số vào phần tử demo sẵn có, không dựng
   lại cấu trúc thẻ/bảng/CSS demo. File này chỉ bảo đảm mọi bảng
   demo nằm trong khung cuộn ngang sẵn có của demo (.dt-wrap) để
   dữ liệu dài cuộn trong khung, không bóp cột thành chữ dọc và
   không tràn ngang toàn màn. Không chèn panel, không đổi nội dung. */
(function(){
  "use strict";
  function wrapTables(root){
    (root||document).querySelectorAll(
      "table.dt-table,table.sm-table,table.week-table,table.kpi-param-table"
    ).forEach(function(tb){
      var p=tb.parentElement;
      if(!p||p.classList.contains("dt-wrap")||p.classList.contains("table-wrap")
        ||p.classList.contains("sm-table-wrap")||p.classList.contains("vt-table-scroll")
        ||p.classList.contains("salary-table")||p.classList.contains("vt-hr-table")
        ||p.classList.contains("kt-week-wrap"))return;
      var w=document.createElement("div");
      w.className="dt-wrap";
      p.insertBefore(w,tb);w.appendChild(tb);
    });
  }
  var mo=new MutationObserver(function(){wrapTables(document);});
  function start(){
    wrapTables(document);
    if(document.body)mo.observe(document.body,{childList:true,subtree:true});
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",start);
  else start();
  window.VITOT_WRAP_TABLES=wrapTables;
})();
