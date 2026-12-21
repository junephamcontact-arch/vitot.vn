"use strict";
/* v2.201226.79 (June 21/12/2026): Kho tìm sản phẩm chạm là chọn
   quá nhạy, cần thanh kéo xuống tìm; có chức năng xóa phiếu nhập
   hoặc xuất và phải có lý do.
   Gốc chạm nhạy: pointerdown chọn ngay (đã sửa ở combo dùng chung
   thành chỉ chọn pointerup khi không kéo) + thanh cuộn bị ẩn toàn
   app (CSS 0077 hiện riêng cho .prod-menu).
   Gốc thiếu xóa: lớp thẻ phiếu gọn 0408 bỏ mất nút hủy/xóa của
   thẻ cũ. Lớp này khôi phục nút Xóa phiếu cho phiếu nhập/xuất chưa
   hủy; handler 0426 mở hộp bắt lý do, máy chủ xóa mềm giữ vết. */
(function(){
  if(typeof stockCardHTML==="function"){
    var origStockCardHTML=stockCardHTML;
    stockCardHTML=function(kind,s){
      var html=origStockCardHTML(kind,s);
      if((kind!=="in"&&kind!=="out")||!s||s.cancelled
          ||html.indexOf('data-act="slip-cancel"')>=0
          ||typeof actBtn!=="function")
        return html;
      var btn=actBtn(["Xóa phiếu","slip-cancel",
        kind+"|"+s.id,"danger-tinted","trash"],true);
      return html.replace(/<\/div><\/div>$/,btn+"</div></div>");
    };
  }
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
