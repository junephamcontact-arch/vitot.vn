"use strict";
(function(){
  function shipMobileOrders(){
    return state.dept==="ship"&&state.screen==="don-cua-toi"
      &&(state.mobile||window.innerWidth<=767);
  }
  var vtShipOrigDeptHome=CUSTOM.deptHomeStd;
  CUSTOM.deptHomeStd=function(sc){
    if(shipMobileOrders())
      return (typeof commonOrigShipOrders==="function")
        ?commonOrigShipOrders(sc):CUSTOM.shipOrders(sc);
    return vtShipOrigDeptHome(sc);
  };
  var vtShipOrigRender=renderScreen;
  renderScreen=function(opts){
    var sc=S["ship:don-cua-toi"];
    if(sc) sc.hideHead=shipMobileOrders();
    vtShipOrigRender(opts);
    if(!shipMobileOrders()) return;
    var c=document.getElementById("content");
    if(!c) return;
    var scr=c.querySelector(".screen");
    if(scr) scr.classList.add("ship-mobile-orders");
    /* Dọn mọi khối trang trí quanh danh sách đơn nếu lớp khác
       chèn vào: chỉ còn thanh 3 hồ + thẻ đơn trong nội dung. */
    Array.prototype.forEach.call(
      c.querySelectorAll(".page-head,.vt-src-row,.kpi-grid,"
        +".work-panel,.bento,.panel"),
      function(el){ el.remove(); });
  };
  if(typeof renderScreen==="function")
    renderScreen({preserve:true});
})();





/* ============================================================
   MOBILE FIRST + BÁO CÁO BIỂU ĐỒ (19/12/2026, CHỈ DEMO)
   - Bảng nhiều cột không vừa container tự chuyển thành thẻ
     (nhãn cột data-label) thay vì tràn/cắt số; bảng lịch giữ
     cột và cuộn ngang trong vùng bảng, cột đầu dính.
   - Mọi màn báo cáo / thống kê / tổng quan / phân tích có
     biểu đồ trực quan vẽ từ chính số đang hiển thị trên màn
     (KPI, bảng chi tiết, trạng thái, dòng tổng hợp): cột theo
     thời gian, thanh ngang so sánh, donut tỉ trọng, tiến độ.
     Không tạo số mới, không đổi số gốc; demo/thật giữ nhãn
     nguồn của màn. Có trạng thái tải / không dữ liệu / lỗi.
   - Donut: % giữa nằm trong lớp phủ căn giữa vòng, font theo
     kích thước vòng, chú thích xuống dòng, mobile xuống dưới.
   Không đổi chức năng, logic, dữ liệu, quyền hay tên gọi.
   ============================================================ */
