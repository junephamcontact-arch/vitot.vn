"use strict";
/* v2.201226.79 (June 21/12/2026): Kho tìm sản phẩm chạm là chọn
   quá nhạy, cần thanh kéo xuống tìm; có chức năng xóa phiếu nhập
   hoặc xuất và phải có lý do.
   Gốc chạm nhạy: pointerdown chọn ngay (đã sửa ở combo dùng chung
   thành chỉ chọn pointerup khi không kéo) + thanh cuộn bị ẩn toàn
   app (CSS 0077 hiện riêng cho .prod-menu).
   Xóa phiếu nhập/xuất nằm trong modal chi tiết; handler 0426 mở
   hộp bắt lý do, máy chủ xóa mềm giữ vết. */
(function(){
  /* v5.281226.46 June: thẻ danh sách không còn icon/nút xóa;
     xóa phiếu chỉ trong modal chi tiết kèm lý do/quyền hiện hữu. */
  if(typeof openStockDetail==="function"){
    var origOpenStockDetail=openStockDetail;
    openStockDetail=function(kind,id){
      var out=origOpenStockDetail.apply(this,arguments);
      document.querySelectorAll(".modal .d-row b").forEach(function(el){
        if(el.textContent.trim()==="Chỉ Admin xóa kèm lý do")
          el.textContent="Xóa kèm lý do, giữ vết đối soát";
      });
      return out;
    };
  }
})();
